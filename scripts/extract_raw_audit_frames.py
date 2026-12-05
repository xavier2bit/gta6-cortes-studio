import cv2
import numpy as np
import os

os.makedirs('temp/raw_audit', exist_ok=True)

for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    raw_path = f"cortes quinta dia 26/RAW/{corte_id}.mp4"
    if os.path.exists(raw_path):
        cap = cv2.VideoCapture(raw_path)
        fps = cap.get(cv2.CAP_PROP_FPS) or 30
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        # Extrair frames aos 3s, 10s e 20s
        for sec in [3, 10, 20]:
            f_idx = min(int(sec * fps), total_frames - 1)
            cap.set(cv2.CAP_PROP_POS_FRAMES, f_idx)
            ret, frame = cap.read()
            if ret:
                out_name = f"temp/raw_audit/{corte_id}_{sec}s_{w}x{h}.jpg"
                cv2.imwrite(out_name, frame)
                print(f"[{corte_id}] Frame {sec}s salvo: {w}x{h}")
        cap.release()
    else:
        print(f"[{corte_id}] Nao encontrado: {raw_path}")

print("Frames brutos extraidos com sucesso!")
