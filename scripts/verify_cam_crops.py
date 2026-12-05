import cv2
import numpy as np

model_path = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
detector = cv2.FaceDetectorYN.create(
    model=model_path,
    config="",
    input_size=(400, 400),
    score_threshold=0.6,
    nms_threshold=0.3,
    top_k=5000
)

for name in ["maxmrm_box_test1.jpg", "flow_cam1.jpg", "flow_cam2.jpg", "combo_cam.jpg"]:
    p = f"temp/detected_faces/{name}"
    img = cv2.imread(p)
    if img is not None:
        h, w = img.shape[:2]
        detector.setInputSize((w, h))
        _, faces = detector.detect(img)
        print(f"[{name}] {w}x{h} -> Faces: {len(faces) if faces is not None else 0}")
        if faces is not None:
            for f in faces:
                print(f"   Face conf={f[-1]:.2f}: x={int(f[0])}, y={int(f[1])}, w={int(f[2])}, h={int(f[3])}")
