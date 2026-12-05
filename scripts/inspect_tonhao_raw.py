import cv2
import numpy as np
import os

print("Arquivos em temp/detected_faces/:")
for f in os.listdir("temp/detected_faces"):
    if f.endswith(".jpg"):
        img = cv2.imread(f"temp/detected_faces/{f}")
        print(f"  {f} - Shape: {img.shape}")

# Inspecionar corte_08 e corte_09: há webcam em algum momento?
for c in ["corte_08", "corte_09"]:
    cap = cv2.VideoCapture(f"cortes quinta dia 26/RAW/{c}.mp4")
    # Checar aos 2s, 8s, 15s, 25s
    has_cam = False
    for t_s in [2, 8, 15, 25]:
        cap.set(cv2.CAP_PROP_POS_MSEC, t_s * 1000)
        ret, frame = cap.read()
        if ret:
            cv2.imwrite(f"temp/raw_audit/{c}_at_{t_s}s.jpg", frame)
    cap.release()
    print(f"Frames de teste extraidos para {c}!")
