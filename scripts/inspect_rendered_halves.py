import cv2
import numpy as np

for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    video_p = f"cortes quinta dia 26/VIDEOS/{corte_id}.mp4"
    cap = cv2.VideoCapture(video_p)
    cap.set(cv2.CAP_PROP_POS_MSEC, 5000) # 5 segundos
    ret, frame = cap.read()
    cap.release()
    
    if ret:
        # frame é 1080x1920
        top_half = frame[0:640, 0:1080]
        bot_half = frame[640:1920, 0:1080]
        
        cv2.imwrite(f"temp/raw_audit/top_{corte_id}.jpg", top_half)
        cv2.imwrite(f"temp/raw_audit/bot_{corte_id}.jpg", bot_half)
        print(f"[{corte_id}] Top e Bot salvos para inspecao.")
