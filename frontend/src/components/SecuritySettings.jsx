/**
 * SecuritySettings.jsx
 * Manages PIN setup/disable and Facial ID enrollment/disable.
 * Designed to be embedded in ProfilePage.jsx
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import styled, { keyframes, css } from 'styled-components';
import {
  FiLock, FiCamera, FiShield, FiCheck, FiX,
  FiAlertCircle, FiUserCheck, FiRefreshCw, FiKey,
  FiSave, FiTrash2, FiInfo, FiEye, FiEyeOff,
} from 'react-icons/fi';
import useAuthAxios from '../utils/axiostoken';
import faceService from '../services/faceService';

// ─────────────────────────────────────────────
// ANIMATIONS
// ─────────────────────────────────────────────
const spin = keyframes`to { transform: rotate(360deg); }`;
const pulse = keyframes`
  0%, 100% { box-shadow: 0 0 0 0 rgba(199,168,123,0.5); }
  50%       { box-shadow: 0 0 0 10px rgba(199,168,123,0); }
`;
const fadeIn = keyframes`from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); }`;

// ─────────────────────────────────────────────
// STYLED COMPONENTS (ALL keyframes wrapped with css``)
// ─────────────────────────────────────────────
const Wrap = styled.div`
  ${css`animation: ${fadeIn} 0.3s ease;`}
`;

const Section = styled.div`
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid ${p => p.theme.divider};
  &:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
`;

const SectionTitle = styled.h3`
  font-size: 0.9rem;
  font-weight: 600;
  color: ${p => p.theme.text};
  margin: 0 0 1rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  svg { color: ${p => p.theme.accent}; }
`;

const StatusRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  background: ${p => p.theme.accentLight}25;
  border-radius: 0.875rem;
  border: 1px solid ${p => p.theme.border};
  margin-bottom: 1rem;
  flex-wrap: wrap;
  gap: 0.75rem;
`;

const StatusInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  svg { color: ${p => p.theme.accent}; flex-shrink: 0; }
  .label { font-weight: 600; font-size: 0.9rem; color: ${p => p.theme.text}; }
  .sub   { font-size: 0.72rem; color: ${p => p.theme.textMuted}; margin-top: 2px; }
`;

const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.25rem 0.75rem;
  border-radius: 2rem;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  background: ${p => p.$on ? `${p.theme.success}15` : `${p.theme.textMuted}15`};
  color: ${p => p.$on ? p.theme.success : p.theme.textMuted};
  border: 1px solid ${p => p.$on ? `${p.theme.success}30` : `${p.theme.border}`};
`;

const Btn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: ${p => p.$sm ? '0.4rem 0.9rem' : '0.55rem 1.25rem'};
  border-radius: 0.75rem;
  border: none;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  background: ${p =>
    p.$danger ? `${p.theme.error}15` :
    p.$primary ? p.theme.accent :
    p.theme.accentLight};
  color: ${p =>
    p.$danger ? p.theme.error :
    p.$primary ? '#1C160E' :
    p.theme.text};
  border: 1px solid ${p =>
    p.$danger ? `${p.theme.error}30` : p.theme.border};
  &:hover:not(:disabled) { opacity: 0.85; transform: translateY(-1px); }
  &:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
`;

const PinRow = styled.div`
  display: flex;
  gap: 0.6rem;
  margin: 1rem 0;
  flex-wrap: wrap;
`;

const PinBox = styled.input`
  width: 56px;
  height: 66px;
  text-align: center;
  font-size: 1.4rem;
  font-weight: 700;
  font-family: 'SF Mono', 'Fira Code', monospace;
  border: 2px solid ${p => p.$err ? p.theme.error : p.theme.border};
  border-radius: 0.875rem;
  background: ${p => p.theme.inputBg};
  color: ${p => p.theme.text};
  transition: all 0.2s;
  &:focus {
    outline: none;
    border-color: ${p => p.theme.accent};
    box-shadow: 0 0 0 3px ${p => p.theme.accent}25;
  }
  @media (max-width: 480px) { width: 44px; height: 54px; font-size: 1.1rem; }
`;

const ErrText = styled.p`
  color: ${p => p.theme.error};
  font-size: 0.75rem;
  margin: 0.25rem 0 0;
  display: flex;
  align-items: center;
  gap: 0.3rem;
`;

const Msg = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  font-size: 0.8rem;
  font-weight: 500;
  margin: 0.75rem 0;
  background: ${p => p.$type === 'success' ? `${p.theme.success}12` : p.$type === 'error' ? `${p.theme.error}12` : `${p.theme.accent}12`};
  color: ${p => p.$type === 'success' ? p.theme.success : p.$type === 'error' ? p.theme.error : p.theme.accent};
  border-left: 3px solid ${p => p.$type === 'success' ? p.theme.success : p.$type === 'error' ? p.theme.error : p.theme.accent};
  ${css`animation: ${fadeIn} 0.25s ease;`}
`;

// Camera styles
const CamWrap = styled.div`
  position: relative;
  width: 100%;
  max-width: 260px;
  aspect-ratio: 4/3;
  border-radius: 1rem;
  overflow: hidden;
  background: #111;
  margin: 1rem 0;
  border: 2px solid ${p => p.$active ? p.theme.accent : p.theme.border};
  transition: border-color 0.3s;
`;

const CamVideo = styled.video`
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1); /* mirror for selfie */
  display: block;
`;

const CamOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  background: rgba(0,0,0,0.6);
`;

const FaceGuide = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -52%);
  width: 140px;
  height: 175px;
  border-radius: 50% 50% 45% 45%;
  border: 2px dashed ${p => p.$active ? p.theme.accent : 'rgba(255,255,255,0.4)'};
  ${p => p.$active && css`animation: ${pulse} 2s ease-in-out infinite;`}
  pointer-events: none;
`;

const ProgressBar = styled.div`
  width: 100%;
  height: 6px;
  background: ${p => p.theme.border};
  border-radius: 3px;
  overflow: hidden;
  margin-top: 0.5rem;
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${p => p.$pct}%;
  background: linear-gradient(90deg, ${p => p.theme.accent}, ${p => p.theme.accentDark || p.theme.accent});
  border-radius: 3px;
  transition: width 0.3s ease;
`;

const InfoBox = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  background: ${p => p.theme.accentLight}20;
  border-radius: 0.75rem;
  border: 1px solid ${p => p.theme.border};
  font-size: 0.75rem;
  color: ${p => p.theme.textSecondary};
  line-height: 1.5;
  margin-top: 1rem;
  svg { color: ${p => p.theme.accent}; flex-shrink: 0; margin-top: 1px; }
`;

const BtnRow = styled.div`
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-top: 1rem;
`;

// Fix for spinning icons: Create wrapper components for animated icons
const SpinningIcon = styled.span`
  display: inline-flex;
  ${css`animation: ${spin} 0.8s linear infinite;`}
`;

// New component for the PIN setup panel (replaces inline animation)
const PinSetupPanel = styled.div`
  margin-top: 1.25rem;
  ${css`animation: ${fadeIn} 0.25s ease;`}
`;

// New component for the facial setup panel
const FacialSetupPanel = styled.div`
  margin-top: 1.25rem;
`;

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const SecuritySettings = ({ theme, onSettingsChange }) => {
  const axios = useAuthAxios();
  const videoRef = useRef(null);

  // Status
  const [pinEnabled, setPinEnabled] = useState(false);
  const [facialEnabled, setFacialEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null); // { type: 'success'|'error'|'info', text }

  // PIN state
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [confirm, setConfirm] = useState(['', '', '', '', '', '']);
  const [pinVisible, setPinVisible] = useState(false);
  const [pinErr, setPinErr] = useState('');

  // Facial state
  const [showFacial, setShowFacial] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [enrollProgress, setEnrollProgress] = useState(0); // 0–100
  const [enrollStatus, setEnrollStatus] = useState('');
  const [capturing, setCapturing] = useState(false);

  // ── Load settings ──
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get('/api/security/preferences');
        setPinEnabled(!!res.data.pinEnabled);
        setFacialEnabled(!!res.data.facialEnabled);
      } catch { /* silent */ }
    })();
  }, []);

  // ── Message helper ──
  const showMsg = useCallback((type, text, ms = 4000) => {
    setMsg({ type, text });
    if (ms > 0) setTimeout(() => setMsg(null), ms);
  }, []);

  // ─────────────────────────────────────────────
  // PIN HANDLERS
  // ─────────────────────────────────────────────
  const handlePinDigit = (idx, val, isConfirm) => {
    if (!/^\d*$/.test(val)) return;
    const v = val.slice(-1);
    const arr = isConfirm ? [...confirm] : [...pin];
    arr[idx] = v;
    isConfirm ? setConfirm(arr) : setPin(arr);
    setPinErr('');
    if (v && idx < 5) {
      const next = document.getElementById(isConfirm ? `cp-${idx + 1}` : `pp-${idx + 1}`);
      next?.focus();
    }
  };

  const handlePinBackspace = (e, idx, isConfirm) => {
    if (e.key === 'Backspace') {
      const arr = isConfirm ? [...confirm] : [...pin];
      if (!arr[idx] && idx > 0) {
        arr[idx - 1] = '';
        isConfirm ? setConfirm(arr) : setPin(arr);
        const prev = document.getElementById(isConfirm ? `cp-${idx - 1}` : `pp-${idx - 1}`);
        prev?.focus();
      }
    }
  };

  const savePin = async () => {
    const p = pin.join('');
    const c = confirm.join('');
    if (p.length !== 6) { setPinErr('Enter all 6 digits'); return; }
    if (p !== c) { setPinErr('PINs do not match'); return; }

    setLoading(true);
    try {
      await axios.post('/api/security/pin/setup', { pin: p });
      setPinEnabled(true);
      setShowPin(false);
      setPin(['', '', '', '', '', '']);
      setConfirm(['', '', '', '', '', '']);
      localStorage.setItem('userHasPin', 'true');
      showMsg('success', 'PIN saved successfully');
      onSettingsChange?.();
    } catch (err) {
      showMsg('error', err.response?.data?.error || 'Failed to save PIN');
    } finally {
      setLoading(false);
    }
  };

  const disablePin = async () => {
    if (!window.confirm('Disable PIN authentication?')) return;
    setLoading(true);
    try {
      await axios.post('/api/security/pin/disable');
      setPinEnabled(false);
      localStorage.setItem('userHasPin', 'false');
      showMsg('success', 'PIN disabled');
      onSettingsChange?.();
    } catch {
      showMsg('error', 'Failed to disable PIN');
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // FACIAL HANDLERS
  // ─────────────────────────────────────────────
  const startCamera = async () => {
    setEnrollStatus('Loading face detection models…');
    setEnrollProgress(0);
    try {
      await faceService.loadModels();
      setEnrollStatus('Starting camera…');
      await faceService.startCamera(videoRef.current);
      setCameraOn(true);
      setEnrollStatus('Camera ready. Click "Capture Face" when you are ready.');
    } catch (err) {
      setEnrollStatus('');
      showMsg('error', err.message);
    }
  };

  const stopCamera = useCallback(() => {
    faceService.stopCamera();
    setCameraOn(false);
    setCapturing(false);
    setEnrollProgress(0);
    setEnrollStatus('');
  }, []);

  const captureFace = async () => {
    if (!videoRef.current) return;
    setCapturing(true);
    setEnrollProgress(0);
    setEnrollStatus('Capturing samples… hold still and look at the camera.');

    try {
      const descriptor = await faceService.collectEnrollmentDescriptor(
        videoRef.current,
        (done, total, conf) => {
          setEnrollProgress(Math.round((done / total) * 100));
          setEnrollStatus(
            `Collecting sample ${done}/${total} — confidence ${(conf * 100).toFixed(0)}%`
          );
        },
        8 // 8 samples for good accuracy
      );

      setEnrollStatus('Saving face data…');
      await axios.post('/api/security/facial/enroll', { facialDescriptor: descriptor });

      setFacialEnabled(true);
      stopCamera();
      setShowFacial(false);
      localStorage.setItem('userHasFacial', 'true');
      showMsg('success', 'Face enrolled successfully! You can now sign in with Face ID.');
      onSettingsChange?.();
    } catch (err) {
      setEnrollStatus('');
      showMsg('error', err.message || 'Enrollment failed. Try again with better lighting.');
    } finally {
      setCapturing(false);
    }
  };

  const disableFacial = async () => {
    if (!window.confirm('Disable Facial ID?')) return;
    setLoading(true);
    try {
      await axios.post('/api/security/facial/disable');
      setFacialEnabled(false);
      localStorage.setItem('userHasFacial', 'false');
      showMsg('success', 'Facial ID disabled');
      onSettingsChange?.();
    } catch {
      showMsg('error', 'Failed to disable Facial ID');
    } finally {
      setLoading(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => () => { if (cameraOn) faceService.stopCamera(); }, [cameraOn]);

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────
  return (
    <Wrap theme={theme}>
      {msg && (
        <Msg $type={msg.type} theme={theme}>
          {msg.type === 'success' ? <FiCheck size={14} /> : msg.type === 'error' ? <FiAlertCircle size={14} /> : <FiInfo size={14} />}
          {msg.text}
        </Msg>
      )}

      {/* ── PIN SECTION ── */}
      <Section theme={theme}>
        <SectionTitle theme={theme}><FiKey /> PIN Authentication</SectionTitle>

        <StatusRow theme={theme}>
          <StatusInfo theme={theme}>
            <FiLock size={18} />
            <div>
              <div className="label">6-Digit PIN</div>
              <div className="sub">Quick, passwordless sign-in</div>
            </div>
          </StatusInfo>
          <Badge $on={pinEnabled} theme={theme}>
            {pinEnabled ? <><FiCheck size={10} /> Active</> : <><FiX size={10} /> Off</>}
          </Badge>
        </StatusRow>

        <BtnRow>
          {!pinEnabled && !showPin && (
            <Btn theme={theme} onClick={() => { setShowPin(true); setPinErr(''); setPin(['','','','','','']); setConfirm(['','','','','','']); }}>
              <FiKey size={14} /> Set Up PIN
            </Btn>
          )}
          {pinEnabled && (
            <>
              <Btn theme={theme} onClick={() => { setShowPin(true); setPinErr(''); setPin(['','','','','','']); setConfirm(['','','','','','']); }}>
                <FiRefreshCw size={14} /> Change PIN
              </Btn>
              <Btn $danger theme={theme} onClick={disablePin} disabled={loading}>
                <FiTrash2 size={14} /> Disable PIN
              </Btn>
            </>
          )}
        </BtnRow>

        {showPin && (
          <PinSetupPanel>
            <p style={{ fontSize: '0.82rem', color: theme.textSecondary, margin: '0 0 0.75rem' }}>
              Enter a new 6-digit PIN
            </p>

            <PinRow>
              {pin.map((d, i) => (
                <PinBox
                  key={i} id={`pp-${i}`} type={pinVisible ? 'text' : 'password'}
                  inputMode="numeric" maxLength="1" value={d}
                  onChange={e => handlePinDigit(i, e.target.value, false)}
                  onKeyDown={e => handlePinBackspace(e, i, false)}
                  $err={!!pinErr} theme={theme} autoFocus={i === 0}
                />
              ))}
              <button
                onClick={() => setPinVisible(v => !v)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: theme.textMuted, padding: '0 0.25rem' }}
                title={pinVisible ? 'Hide' : 'Show'}
              >
                {pinVisible ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </PinRow>

            <p style={{ fontSize: '0.82rem', color: theme.textSecondary, margin: '1rem 0 0.5rem' }}>
              Confirm PIN
            </p>
            <PinRow>
              {confirm.map((d, i) => (
                <PinBox
                  key={i} id={`cp-${i}`} type={pinVisible ? 'text' : 'password'}
                  inputMode="numeric" maxLength="1" value={d}
                  onChange={e => handlePinDigit(i, e.target.value, true)}
                  onKeyDown={e => handlePinBackspace(e, i, true)}
                  $err={!!pinErr} theme={theme}
                />
              ))}
            </PinRow>

            {pinErr && <ErrText theme={theme}><FiAlertCircle size={12} />{pinErr}</ErrText>}

            <BtnRow>
              <Btn $primary theme={theme} onClick={savePin} disabled={loading}>
                {loading ? 
                  <SpinningIcon><FiRefreshCw size={13} /></SpinningIcon> : 
                  <FiSave size={13} />
                }
                {loading ? 'Saving…' : 'Save PIN'}
              </Btn>
              <Btn theme={theme} onClick={() => { setShowPin(false); setPinErr(''); }}>Cancel</Btn>
            </BtnRow>
          </PinSetupPanel>
        )}
      </Section>

      {/* ── FACIAL SECTION ── */}
      <Section theme={theme}>
        <SectionTitle theme={theme}><FiCamera /> Facial ID</SectionTitle>

        <StatusRow theme={theme}>
          <StatusInfo theme={theme}>
            <FiUserCheck size={18} />
            <div>
              <div className="label">Face Recognition</div>
              <div className="sub">Sign in by looking at your camera</div>
            </div>
          </StatusInfo>
          <Badge $on={facialEnabled} theme={theme}>
            {facialEnabled ? <><FiCheck size={10} /> Active</> : <><FiX size={10} /> Off</>}
          </Badge>
        </StatusRow>

        <BtnRow>
          {!facialEnabled && !showFacial && (
            <Btn theme={theme} onClick={() => setShowFacial(true)}>
              <FiCamera size={14} /> Set Up Face ID
            </Btn>
          )}
          {facialEnabled && (
            <>
              <Btn theme={theme} onClick={() => setShowFacial(true)}>
                <FiRefreshCw size={14} /> Re-enroll Face
              </Btn>
              <Btn $danger theme={theme} onClick={disableFacial} disabled={loading}>
                <FiTrash2 size={14} /> Disable Face ID
              </Btn>
            </>
          )}
        </BtnRow>

        {showFacial && (
          <FacialSetupPanel>
            <CamWrap $active={cameraOn} theme={theme}>
              <CamVideo ref={videoRef} autoPlay playsInline muted />
              {!cameraOn && (
                <CamOverlay>
                  <Btn theme={theme} $primary onClick={startCamera}>
                    <FiCamera size={14} /> Start Camera
                  </Btn>
                </CamOverlay>
              )}
              {cameraOn && <FaceGuide $active={!capturing} theme={theme} />}
            </CamWrap>

            {enrollStatus && (
              <p style={{ fontSize: '0.8rem', color: theme.textSecondary, margin: '0.5rem 0 0' }}>
                {enrollStatus}
              </p>
            )}

            {capturing && (
              <ProgressBar theme={theme}>
                <ProgressFill $pct={enrollProgress} theme={theme} />
              </ProgressBar>
            )}

            {cameraOn && (
              <BtnRow>
                <Btn $primary theme={theme} onClick={captureFace} disabled={capturing}>
                  {capturing ? 
                    <SpinningIcon><FiRefreshCw size={13} /></SpinningIcon> : 
                    <FiShield size={13} />
                  }
                  {capturing ? `Capturing… ${enrollProgress}%` : 'Capture Face'}
                </Btn>
                <Btn theme={theme} onClick={() => { stopCamera(); setShowFacial(false); }}>
                  <FiX size={13} /> Cancel
                </Btn>
              </BtnRow>
            )}

            <InfoBox theme={theme}>
              <FiInfo size={14} />
              <span>
                <strong>Tips for best results:</strong> Sit in a well-lit area, face the camera directly,
                remove glasses/hat if possible, and hold still during capture (takes ~4 seconds).
              </span>
            </InfoBox>
          </FacialSetupPanel>
        )}
      </Section>
    </Wrap>
  );
};

export default SecuritySettings;