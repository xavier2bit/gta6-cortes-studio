import os
import cv2
import json

MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH,
    config="",
    input_size=(1920, 1080),
    score_threshold=0.55,
    nms_threshold=0.3,
    top_k=5000
)

calib_dir = "cortes 20 novos/CALIBRACAO"
files = [f for f in os.listdir(calib_dir) if f.endswith(".webm") or f.endswith(".mp4")]

results = {}

for f in files:
    name = f.split("_")[0]
    path = os.path.join(calib_dir, f)
    cap = cv2.VideoCapture(path)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f"[{name}] {f} - Total frames: {total_frames}")
    
    # Amostrar 3 frames
    found_faces = []
    for step in [int(total_frames * 0.2), int(total_frames * 0.5), int(total_frames * 0.8)]:
        cap.set(cv2.CAP_PROP_POS_FRAMES, step)
        ret, frame = cap.read()
        if ret:
            h, w = frame.shape[:2]
            detector.setInputSize((w, h))
            _, faces = detector.detect(frame)
            if faces is not None:
                for fc in faces:
                    fx, fy, fw, fh = int(fc[0]), int(fc[1]), int(fc[2]), int(fc[3])
                    score = float(fc[14])
                    found_faces.append({"x": fx, "y": fy, "w": fw, "h": fh, "score": score, "res": [w, h]})
    cap.release()
    
    results[name] = found_faces
    print(f"[{name}] Total de faces detectadas: {len(found_faces)}")
    for fc in found_faces[:4]:
        print(f"   -> x={fc['x']}, y={fc['y']}, w={fc['w']}, h={fc['h']}, score={fc['score']:.2f}")

with open(os.path.join(calib_dir, "calibracao_webcam.json"), "w", encoding="utf-8") as out:
    json.dump(results, out, indent=2)
print("Calibracao concluida!")
