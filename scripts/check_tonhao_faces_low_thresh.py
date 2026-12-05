import cv2
import numpy as np

model_path = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
detector = cv2.FaceDetectorYN.create(
    model=model_path,
    config="",
    input_size=(1920, 1080),
    score_threshold=0.3, # threshold bem baixo
    nms_threshold=0.3,
    top_k=5000
)

for c in ["corte_08", "corte_09"]:
    for t_s in [2, 8, 15, 25]:
        p = f"temp/raw_audit/{c}_at_{t_s}s.jpg"
        img = cv2.imread(p)
        if img is not None:
            _, faces = detector.detect(img)
            n_faces = len(faces) if faces is not None else 0
            print(f"[{c} @ {t_s}s] Faces: {n_faces}")
            if faces is not None:
                for f in faces:
                    print(f"   conf={f[-1]:.2f}, box: {int(f[0])},{int(f[1])},{int(f[2])},{int(f[3])}")
