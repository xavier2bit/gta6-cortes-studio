import cv2
import numpy as np

model_path = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
detector = cv2.FaceDetectorYN.create(
    model=model_path,
    config="",
    input_size=(1920, 1080),
    score_threshold=0.6,
    nms_threshold=0.3,
    top_k=5000
)

for c in ["corte_05", "corte_06", "corte_07"]:
    for sec in [3, 10, 20]:
        p = f"temp/raw_audit/{c}_{sec}s_1920x1080.jpg"
        img = cv2.imread(p)
        if img is not None:
            _, faces = detector.detect(img)
            print(f"[{c} @ {sec}s] Faces detectadas: {len(faces) if faces is not None else 0}")
            if faces is not None:
                for f in faces:
                    if f[2] > 40:
                        print(f"   conf={f[-1]:.2f}: box=({int(f[0])}, {int(f[1])}, {int(f[2])}, {int(f[3])})")
