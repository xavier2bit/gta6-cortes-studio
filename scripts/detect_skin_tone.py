import cv2
import numpy as np
import os

crops = [
    'tonhao_bottom_right_zoom.jpg',
    'tonhao_top_left_zoom.jpg',
    'maxmrm_crop.jpg',
    'combo_crop.jpg',
    'flow_left_half.jpg',
    'flow_right_half.jpg'
]

for c in crops:
    p = os.path.join('temp/inspect_webcams/crop_tests', c)
    if os.path.exists(p):
        img = cv2.imdecode(np.fromfile(p, dtype=np.uint8), cv2.IMREAD_COLOR)
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        # Faixa tipica de pele humana no HSV
        mask = cv2.inRange(hsv, np.array([0, 30, 60]), np.array([25, 180, 255]))
        skin_pct = (np.count_nonzero(mask) / (img.shape[0] * img.shape[1])) * 100
        print(f"{c:30s}: % pele detectada = {skin_pct:.2f}%")
