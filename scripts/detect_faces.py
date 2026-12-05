import cv2
import numpy as np
import os

def load_img(path):
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)

# Usar Haar Cascade para detectar face rapidamente nos frames
cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
face_cascade = cv2.CascadeClassifier(cascade_path)

files = {
    'MaxMRM': 'temp/inspect_webcams/brXgNItnqkM_MaxMRM_GAMEPLAY.jpg',
    'Flow_Games': 'temp/inspect_webcams/11v3efiywJ0_Flow_Games.jpg',
    'Tonhao': 'temp/inspect_webcams/4NXIxo3n6E8_Tonhão_da_Silva.jpg',
    'Combo_Infinito': 'temp/inspect_webcams/Fy8dYhFU0Ss_Combo_Infinito.jpg'
}

for name, path in files.items():
    img = load_img(path)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.1, 4)
    print(f"\n[{name}] Faces detectadas: {len(faces)}")
    for i, (x, y, w, h) in enumerate(faces):
        print(f"  Face {i}: x={x}, y={y}, w={w}, h={h} (centro: x={x+w//2}, y={y+h//2})")
