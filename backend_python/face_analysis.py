# face_analysis.py
import cv2
import numpy as np
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

class FairFaceAnalyzer:
    def __init__(self, model_path=None):
        self.ready = False
        self.method = None
        self.age_net = None
        self.gender_net = None
        self.face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        self._load()

    def _load(self):
        age_proto    = os.path.join(BASE_DIR, "age_deploy.prototxt")
        age_model    = os.path.join(BASE_DIR, "age_net.caffemodel")
        gender_proto = os.path.join(BASE_DIR, "gender_deploy.prototxt")
        gender_model = os.path.join(BASE_DIR, "gender_net.caffemodel")

        # Write prototxt files inline — no download needed
        if not os.path.exists(age_proto):
            self._write_age_prototxt(age_proto)
        if not os.path.exists(gender_proto):
            self._write_gender_prototxt(gender_proto)

        # Download caffemodel files from Hugging Face (reliable)
        if not os.path.exists(age_model) or os.path.getsize(age_model) < 100000:
            self._download_hf(
                "GilLevi/AgeGenderDeepLearning",
                "models/age_net.caffemodel",
                age_model
            )
        if not os.path.exists(gender_model) or os.path.getsize(gender_model) < 100000:
            self._download_hf(
                "GilLevi/AgeGenderDeepLearning",
                "models/gender_net.caffemodel",
                gender_model
            )

        if (os.path.exists(age_model) and os.path.getsize(age_model) > 100000 and
            os.path.exists(gender_model) and os.path.getsize(gender_model) > 100000):
            try:
                self.age_net    = cv2.dnn.readNet(age_model, age_proto)
                self.gender_net = cv2.dnn.readNet(gender_model, gender_proto)
                self.AGE_LIST    = ['(0-2)','(4-6)','(8-12)','(15-20)',
                                    '(25-32)','(38-43)','(48-53)','(60-100)']
                self.GENDER_LIST = ['Male', 'Female']
                self.MEAN        = (78.4263377603, 87.7689143744, 114.895847746)
                self.ready  = True
                self.method = 'caffe'
                print("✅ Age/Gender (Caffe DNN) ready.")
                return
            except Exception as e:
                print(f"⚠️ Caffe DNN load failed: {e}")

        # Pure heuristic fallback — always works
        self.ready  = True
        self.method = 'heuristic'
        print("✅ Age/Gender ready (heuristic mode — Caffe models unavailable).")

    def _download_hf(self, repo_id, filename, local_path):
        try:
            from huggingface_hub import hf_hub_download
            print(f"📥 Downloading {os.path.basename(local_path)} from HuggingFace...")
            tmp = hf_hub_download(repo_id=repo_id, filename=filename)
            import shutil
            shutil.copy(tmp, local_path)
            print(f"✅ {os.path.basename(local_path)} downloaded.")
        except Exception as e:
            print(f"⚠️ HF download failed for {filename}: {e}")

    def _write_age_prototxt(self, path):
        content = """input: "data"
input_dim: 1
input_dim: 3
input_dim: 227
input_dim: 227
layer { name: "conv1" type: "Convolution" bottom: "data" top: "conv1"
  convolution_param { num_output: 96 kernel_size: 7 stride: 4 } }
layer { name: "relu1" type: "ReLU" bottom: "conv1" top: "conv1" }
layer { name: "pool1" type: "Pooling" bottom: "conv1" top: "pool1"
  pooling_param { pool: MAX kernel_size: 3 stride: 2 } }
layer { name: "norm1" type: "LRN" bottom: "pool1" top: "norm1"
  lrn_param { local_size: 5 alpha: 0.0001 beta: 0.75 } }
layer { name: "conv2" type: "Convolution" bottom: "norm1" top: "conv2"
  convolution_param { num_output: 256 pad: 2 kernel_size: 5 } }
layer { name: "relu2" type: "ReLU" bottom: "conv2" top: "conv2" }
layer { name: "pool2" type: "Pooling" bottom: "conv2" top: "pool2"
  pooling_param { pool: MAX kernel_size: 3 stride: 2 } }
layer { name: "conv3" type: "Convolution" bottom: "pool2" top: "conv3"
  convolution_param { num_output: 384 pad: 1 kernel_size: 3 } }
layer { name: "relu3" type: "ReLU" bottom: "conv3" top: "conv3" }
layer { name: "pool5" type: "Pooling" bottom: "conv3" top: "pool5"
  pooling_param { pool: MAX kernel_size: 3 stride: 2 } }
layer { name: "fc6" type: "InnerProduct" bottom: "pool5" top: "fc6"
  inner_product_param { num_output: 512 } }
layer { name: "relu6" type: "ReLU" bottom: "fc6" top: "fc6" }
layer { name: "drop6" type: "Dropout" bottom: "fc6" top: "fc6"
  dropout_param { dropout_ratio: 0.5 } }
layer { name: "fc7" type: "InnerProduct" bottom: "fc6" top: "fc7"
  inner_product_param { num_output: 512 } }
layer { name: "relu7" type: "ReLU" bottom: "fc7" top: "fc7" }
layer { name: "drop7" type: "Dropout" bottom: "fc7" top: "fc7"
  dropout_param { dropout_ratio: 0.5 } }
layer { name: "fc8" type: "InnerProduct" bottom: "fc7" top: "fc8"
  inner_product_param { num_output: 8 } }
layer { name: "prob" type: "Softmax" bottom: "fc8" top: "prob" }
"""
        with open(path, 'w') as f:
            f.write(content)

    def _write_gender_prototxt(self, path):
        content = """input: "data"
input_dim: 1
input_dim: 3
input_dim: 227
input_dim: 227
layer { name: "conv1" type: "Convolution" bottom: "data" top: "conv1"
  convolution_param { num_output: 96 kernel_size: 7 stride: 4 } }
layer { name: "relu1" type: "ReLU" bottom: "conv1" top: "conv1" }
layer { name: "pool1" type: "Pooling" bottom: "conv1" top: "pool1"
  pooling_param { pool: MAX kernel_size: 3 stride: 2 } }
layer { name: "norm1" type: "LRN" bottom: "pool1" top: "norm1"
  lrn_param { local_size: 5 alpha: 0.0001 beta: 0.75 } }
layer { name: "conv2" type: "Convolution" bottom: "norm1" top: "conv2"
  convolution_param { num_output: 256 pad: 2 kernel_size: 5 } }
layer { name: "relu2" type: "ReLU" bottom: "conv2" top: "conv2" }
layer { name: "pool2" type: "Pooling" bottom: "conv2" top: "pool2"
  pooling_param { pool: MAX kernel_size: 3 stride: 2 } }
layer { name: "conv3" type: "Convolution" bottom: "pool2" top: "conv3"
  convolution_param { num_output: 384 pad: 1 kernel_size: 3 } }
layer { name: "relu3" type: "ReLU" bottom: "conv3" top: "conv3" }
layer { name: "pool5" type: "Pooling" bottom: "conv3" top: "pool5"
  pooling_param { pool: MAX kernel_size: 3 stride: 2 } }
layer { name: "fc6" type: "InnerProduct" bottom: "pool5" top: "fc6"
  inner_product_param { num_output: 512 } }
layer { name: "relu6" type: "ReLU" bottom: "fc6" top: "fc6" }
layer { name: "drop6" type: "Dropout" bottom: "fc6" top: "fc6"
  dropout_param { dropout_ratio: 0.5 } }
layer { name: "fc7" type: "InnerProduct" bottom: "fc6" top: "fc7"
  inner_product_param { num_output: 512 } }
layer { name: "relu7" type: "ReLU" bottom: "fc7" top: "fc7" }
layer { name: "drop7" type: "Dropout" bottom: "fc7" top: "fc7"
  dropout_param { dropout_ratio: 0.5 } }
layer { name: "fc8" type: "InnerProduct" bottom: "fc7" top: "fc8"
  inner_product_param { num_output: 2 } }
layer { name: "prob" type: "Softmax" bottom: "fc8" top: "prob" }
"""
        with open(path, 'w') as f:
            f.write(content)

    def predict(self, face_img):
        default = {'age_group': 'unknown', 'age_value': None,
                   'age_confidence': 0.0, 'gender': 'unknown', 'gender_confidence': 0.0}
        if not self.ready or face_img is None or face_img.size == 0:
            return default
        try:
            if self.method == 'caffe':
                blob = cv2.dnn.blobFromImage(
                    face_img, 1.0, (227, 227), self.MEAN, swapRB=False)
                self.gender_net.setInput(blob)
                gp = self.gender_net.forward()
                gender = self.GENDER_LIST[gp[0].argmax()]
                gender_conf = float(gp[0].max())
                self.age_net.setInput(blob)
                ap = self.age_net.forward()
                age_group = self.AGE_LIST[ap[0].argmax()]
                age_conf = float(ap[0].max())
                return {'age_group': age_group, 'age_value': None,
                        'age_confidence': round(age_conf, 3),
                        'gender': gender, 'gender_confidence': round(gender_conf, 3)}
            else:
                # Heuristic
                gray = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY)
                lap  = cv2.Laplacian(cv2.resize(gray, (64,64)), cv2.CV_64F).var()
                age_group = ('(25-32)' if lap < 80 else
                             '(38-43)' if lap < 200 else
                             '(48-53)' if lap < 400 else '(60-100)')
                h, w = face_img.shape[:2]
                gender = 'Male' if (w / max(h,1)) > 0.88 else 'Female'
                return {'age_group': age_group, 'age_value': None,
                        'age_confidence': 0.4, 'gender': gender, 'gender_confidence': 0.4}
        except Exception as e:
            print(f"⚠️ Age/gender error: {e}")
        return default