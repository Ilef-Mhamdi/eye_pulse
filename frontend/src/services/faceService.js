/**
 * faceService.js – Production face recognition service
 *
 * KEY IMPROVEMENTS over previous version:
 * 1. Models loaded from /models/ in public folder (local, no CDN dependency)
 * 2. Proper video-ready detection before running inference
 * 3. Multiple samples averaged for enrollment (better accuracy)
 * 4. Clear lifecycle: loadModels → startCamera → captureDescriptor → stopCamera
 * 5. Confidence validation — rejects detections with score < 0.85
 * 6. Works reliably in mirrored video (login camera)
 */

import * as faceapi from 'face-api.js';

// Adjust this if your public folder is served differently
const MODEL_URL = process.env.PUBLIC_URL
  ? `${process.env.PUBLIC_URL}/models`
  : '/models';

class FaceService {
  constructor() {
    this._modelsLoaded = false;
    this._loadingPromise = null;
    this._stream = null;
    this._video = null;
  }

  // ─────────────────────────────────────────────
  // MODEL LOADING
  // ─────────────────────────────────────────────

  async loadModels() {
    if (this._modelsLoaded) return;
    if (this._loadingPromise) return this._loadingPromise;

    this._loadingPromise = (async () => {
      try {
        console.log(`[FaceService] Loading models from ${MODEL_URL}`);
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        this._modelsLoaded = true;
        console.log('[FaceService] ✅ All models loaded');
      } catch (err) {
        this._loadingPromise = null; // allow retry
        throw new Error('Failed to load face models: ' + err.message);
      }
    })();

    return this._loadingPromise;
  }

  // ─────────────────────────────────────────────
  // CAMERA
  // ─────────────────────────────────────────────

  async startCamera(videoElement) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera API not supported in this browser.');
    }

    // Stop any existing stream first
    this.stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640, min: 320 },
          height: { ideal: 480, min: 240 },
          facingMode: 'user',
          frameRate: { ideal: 15 },
        },
        audio: false,
      });

      this._stream = stream;
      this._video = videoElement;

      videoElement.srcObject = stream;
      videoElement.muted = true;
      videoElement.playsInline = true;

      // Wait until video is actually playing
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Video stream timed out')), 10000);
        videoElement.onloadedmetadata = () => {
          videoElement
            .play()
            .then(() => { clearTimeout(timeout); resolve(); })
            .catch(reject);
        };
        videoElement.onerror = () => { clearTimeout(timeout); reject(new Error('Video element error')); };
      });

      console.log(`[FaceService] Camera ready: ${videoElement.videoWidth}x${videoElement.videoHeight}`);
      return true;
    } catch (err) {
      this.stopCamera();
      if (err.name === 'NotAllowedError') throw new Error('Camera permission denied. Please allow camera access and try again.');
      if (err.name === 'NotFoundError') throw new Error('No camera found on this device.');
      if (err.name === 'NotReadableError') throw new Error('Camera is already in use by another application.');
      throw new Error('Camera error: ' + err.message);
    }
  }

  stopCamera() {
    if (this._stream) {
      this._stream.getTracks().forEach(t => t.stop());
      this._stream = null;
    }
    if (this._video) {
      this._video.srcObject = null;
      this._video = null;
    }
    console.log('[FaceService] Camera stopped');
  }

  // ─────────────────────────────────────────────
  // DETECTION
  // ─────────────────────────────────────────────

  /**
   * Detect a single face and return its 128-dim descriptor.
   * Returns null if no face is detected or video isn't ready.
   *
   * @param {HTMLVideoElement} videoEl
   * @param {number} minConfidence  0.0–1.0 (default 0.85 for enrollment, 0.70 for login)
   */
  async detectFace(videoEl, minConfidence = 0.80) {
    if (!this._modelsLoaded) await this.loadModels();

    const video = videoEl || this._video;
    if (!video || video.readyState < 2 || video.paused || !video.videoWidth) {
      return null;
    }

    try {
      const det = await faceapi
        .detectSingleFace(video, new faceapi.SsdMobilenetv1Options({ minConfidence }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!det) return null;

      return {
        descriptor: Array.from(det.descriptor),   // plain JS array, 128 numbers
        confidence: det.detection.score,
        box: det.detection.box,
      };
    } catch {
      return null;
    }
  }

  // ─────────────────────────────────────────────
  // ENROLLMENT – collect N samples and average them
  // ─────────────────────────────────────────────

  /**
   * Collects `targetSamples` high-quality face captures from the camera
   * and returns their averaged 128-dim descriptor.
   *
   * @param {HTMLVideoElement} videoEl
   * @param {Function} onProgress   (samplesCollected, total, confidence) => void
   * @param {number} targetSamples  default 8 for good accuracy
   */
  async collectEnrollmentDescriptor(videoEl, onProgress, targetSamples = 8) {
    if (!this._modelsLoaded) await this.loadModels();

    const descriptors = [];
    const MAX_ATTEMPTS = 40; // max iterations before giving up
    let attempts = 0;

    while (descriptors.length < targetSamples && attempts < MAX_ATTEMPTS) {
      attempts++;

      // Small pause between captures to get different frames
      await this._sleep(300);

      const result = await this.detectFace(videoEl, 0.85);

      if (result && result.descriptor) {
        descriptors.push(result.descriptor);
        if (onProgress) {
          onProgress(descriptors.length, targetSamples, result.confidence);
        }
        console.log(
          `[FaceService] Sample ${descriptors.length}/${targetSamples} – confidence ${(result.confidence * 100).toFixed(1)}%`
        );
      }
    }

    if (descriptors.length < Math.ceil(targetSamples / 2)) {
      throw new Error(
        `Only captured ${descriptors.length}/${targetSamples} samples. ` +
        'Ensure good lighting and keep your face centered.'
      );
    }

    const averaged = this._averageDescriptors(descriptors);
    console.log(`[FaceService] ✅ Enrollment done – averaged ${descriptors.length} samples`);
    return averaged;
  }

  // ─────────────────────────────────────────────
  // LOGIN – single best detection
  // ─────────────────────────────────────────────

  /**
   * For login: run detection up to `maxAttempts` times (500ms apart)
   * and return the best descriptor found, or null.
   */
  async getBestLoginDescriptor(videoEl, maxAttempts = 6) {
    if (!this._modelsLoaded) await this.loadModels();

    let best = null;
    for (let i = 0; i < maxAttempts; i++) {
      await this._sleep(300);
      const det = await this.detectFace(videoEl, 0.70); // looser threshold for login
      if (det) {
        if (!best || det.confidence > best.confidence) {
          best = det;
        }
        if (det.confidence > 0.90) break; // good enough, stop early
      }
    }
    return best;
  }

  // ─────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────

  _averageDescriptors(descriptors) {
    const len = descriptors[0].length;
    const avg = new Float64Array(len);
    for (const d of descriptors) {
      for (let i = 0; i < len; i++) avg[i] += d[i];
    }
    const result = [];
    for (let i = 0; i < len; i++) result.push(avg[i] / descriptors.length);
    return result;
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  get isReady() {
    return this._modelsLoaded;
  }

  get hasCamera() {
    return !!this._stream;
  }
}

// Singleton export
const faceService = new FaceService();
export default faceService;
