import cv2
import numpy as np
import os

def load_img(path):
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)

crops = [
    'tonhao_top_left.jpg', 'tonhao_top_right.jpg', 'tonhao_bottom_left.jpg', 'tonhao_bottom_right.jpg',
    'flow_top_left.jpg', 'flow_top_right.jpg', 'flow_bottom_left.jpg', 'flow_bottom_right.jpg', 'flow_center.jpg',
    'maxmrm_crop.jpg', 'combo_crop.jpg'
]

for c in crops:
    p = os.path.join('temp/inspect_webcams/crop_tests', c)
    if os.path.exists(p):
        img = load_img(p)
        mean_val = img.mean()
        std_val = img.std()
        print(f"{c:25s}: mean={mean_val:.1f}, std={std_val:.1f}, shape={img.shape}")
