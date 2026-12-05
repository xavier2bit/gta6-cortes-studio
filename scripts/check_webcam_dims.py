import cv2
import numpy as np
import os

dirpath = 'temp/inspect_webcams'
for f in os.listdir(dirpath):
    if f.endswith('.jpg'):
        full_path = os.path.join(dirpath, f)
        data = np.fromfile(full_path, dtype=np.uint8)
        img = cv2.imdecode(data, cv2.IMREAD_COLOR)
        if img is not None:
            h, w = img.shape[:2]
            print(f"{f}: {w}x{h}")
