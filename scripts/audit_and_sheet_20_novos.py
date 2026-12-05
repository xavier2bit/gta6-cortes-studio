import os
import cv2
import numpy as np
import json

VIDEOS_DIR = "cortes 20 novos/VIDEOS"
CONFERIR_DIR = "cortes 20 novos/CONFERIR"
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"

os.makedirs(CONFERIR_DIR, exist_ok=True)

detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH,
    config="",
    input_size=(1080, 1920),
    score_threshold=0.55,
    nms_threshold=0.3,
    top_k=5000
)

results = {}

for i in range(1, 21):
    corte_id = f"corte_{i:02d}"
    video_path = os.path.join(VIDEOS_DIR, f"{corte_id}.mp4")
    sheet_path = os.path.join(CONFERIR_DIR, f"{corte_id}-conferir.jpg")
    
    if not os.path.exists(video_path):
        print(f"[{corte_id}] Video nao encontrado!")
        continue
        
    cap = cv2.VideoCapture(video_path)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 60.0
    duration = total_frames / fps
    
    sample_indices = [int(total_frames * (j + 0.5) / 9) for j in range(9)]
    sheet_frames = []
    
    for s_idx in sample_indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, s_idx)
        ret, frame = cap.read()
        if ret:
            thumb = cv2.resize(frame, (360, 640))
            sheet_frames.append(thumb)
            
    # Avaliar faces no frame da amostra 2 (cerca de 5 segundos)
    cap.set(cv2.CAP_PROP_POS_FRAMES, sample_indices[1])
    ret, frame_eval = cap.read()
    faces_in_top = []
    if ret:
        h, w = frame_eval.shape[:2]
        detector.setInputSize((w, h))
        _, faces = detector.detect(frame_eval)
        if faces is not None:
            for f in faces:
                fx, fy, fw, fh = int(f[0]), int(f[1]), int(f[2]), int(f[3])
                score = float(f[14])
                if fy < 640:  # Topo
                    faces_in_top.append({"x": fx, "y": fy, "w": fw, "h": fh, "score": score})
                    
    cap.release()
    
    # Salvar folha 3x3
    if len(sheet_frames) == 9:
        row1 = np.hstack(sheet_frames[0:3])
        row2 = np.hstack(sheet_frames[3:6])
        row3 = np.hstack(sheet_frames[6:9])
        grid = np.vstack([row1, row2, row3])
        cv2.imwrite(sheet_path, grid, [cv2.IMWRITE_JPEG_QUALITY, 85])
        
    sz_mb = os.path.getsize(video_path) / (1024 * 1024)
    results[corte_id] = {
        "file_size_mb": round(sz_mb, 2),
        "duration_sec": round(duration, 2),
        "faces_detected_top": faces_in_top,
        "face_count_top": len(faces_in_top),
        "contact_sheet": sheet_path
    }
    print(f"[{corte_id}] Dur: {duration:.1f}s | Tam: {sz_mb:.2f} MB | Faces no Topo: {len(faces_in_top)}")
    for fi, f in enumerate(faces_in_top):
        print(f"   -> Face {fi+1}: x={f['x']}, y={f['y']}, w={f['w']}, h={f['h']}, score={f['score']:.2f}")

with open("cortes 20 novos/auditoria_neural_pos_render.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)

print("Auditoria neural e folhas 3x3 geradas com sucesso!")
