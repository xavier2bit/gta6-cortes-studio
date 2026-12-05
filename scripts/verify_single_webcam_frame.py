import cv2
import numpy as np

model_path = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
detector = cv2.FaceDetectorYN.create(
    model=model_path,
    config="",
    input_size=(1080, 1920),
    score_threshold=0.6,
    nms_threshold=0.3,
    top_k=5000
)

img = cv2.imread("temp/test_single_webcam_frame.jpg")
h, w = img.shape[:2]
detector.setInputSize((w, h))
_, faces = detector.detect(img)

print(f"Total faces detectadas no frame MaxMRM 1080x1920: {len(faces) if faces is not None else 0}")
if faces is not None:
    for idx, f in enumerate(faces):
        print(f"  Face {idx} (conf={f[-1]:.2f}): x={int(f[0])}, y={int(f[1])}, w={int(f[2])}, h={int(f[3])}")
        if int(f[1]) < 640:
            print("    -> SUCESSO! Rosto de MaxMRM perfeitamente localizado no TOPO (y < 640)!")
