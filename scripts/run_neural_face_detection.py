import cv2
import numpy as np
import os

model_path = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
os.makedirs("temp/detected_faces", exist_ok=True)

detector = cv2.FaceDetectorYN.create(
    model=model_path,
    config="",
    input_size=(1920, 1080),
    score_threshold=0.6,
    nms_threshold=0.3,
    top_k=5000
)

results = {}

for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    frame_path = f"temp/raw_audit/{corte_id}_10s_1920x1080.jpg"
    if not os.path.exists(frame_path):
        continue
        
    img = cv2.imread(frame_path)
    h, w = img.shape[:2]
    detector.setInputSize((w, h))
    
    _, faces = detector.detect(img)
    
    face_list = []
    if faces is not None:
        for idx, f in enumerate(faces):
            fx, fy, fw, fh = int(f[0]), int(f[1]), int(f[2]), int(f[3])
            conf = float(f[-1])
            # Descartar faces muito pequenas (ex: npcs minusculos no fundo < 30px)
            if fw > 40 and fh > 40 and conf > 0.65:
                face_list.append({
                    "x": fx, "y": fy, "w": fw, "h": fh, "conf": round(conf, 2)
                })
                # Salvar crop da face para inspecao
                face_crop = img[max(0, fy-20):min(h, fy+fh+20), max(0, fx-20):min(w, fx+fw+20)]
                cv2.imwrite(f"temp/detected_faces/{corte_id}_face{idx}_{fx}_{fy}.jpg", face_crop)
                
    results[corte_id] = face_list
    print(f"\n[{corte_id}] Total de faces de streamer detectadas: {len(face_list)}")
    for f in face_list:
        print(f"  Face (conf={f['conf']}): x={f['x']}, y={f['y']}, w={f['w']}, h={f['h']} (Centro: x={f['x']+f['w']//2}, y={f['y']+f['h']//2})")

import json
with open("temp/detected_faces/face_detections_summary.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2)

print("\nRelatório de detecção de faces salvo!")
