import cv2
import numpy as np
import os

os.makedirs('temp/inspect_webcams/crop_tests', exist_ok=True)

def load_img(path):
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)

def save_img(path, img):
    _, buf = cv2.imencode('.jpg', img)
    buf.tofile(path)

# MaxMRM: webcam no canto superior direito
img_max = load_img('temp/inspect_webcams/brXgNItnqkM_MaxMRM_GAMEPLAY.jpg')
# Testar crop em x=1500..1900, y=200..700
crop_max = img_max[200:700, 1500:1900]
save_img('temp/inspect_webcams/crop_tests/maxmrm_crop.jpg', crop_max)

# Flow Games: estudio com apresentadores
img_flow = load_img('temp/inspect_webcams/11v3efiywJ0_Flow_Games.jpg')
# Testar regiao dos apresentadores (estudio costuma ser central ou split)
crop_flow = img_flow[0:1080, 0:1920]
save_img('temp/inspect_webcams/crop_tests/flow_full.jpg', crop_flow)

# Tonhao: webcam
img_tonhao = load_img('temp/inspect_webcams/4NXIxo3n6E8_Tonhão_da_Silva.jpg')
# Testar cantos
save_img('temp/inspect_webcams/crop_tests/tonhao_full.jpg', img_tonhao)

# Combo Infinito: Ariel
img_combo = load_img('temp/inspect_webcams/Fy8dYhFU0Ss_Combo_Infinito.jpg')
crop_combo = img_combo[150:650, 0:500]
save_img('temp/inspect_webcams/crop_tests/combo_crop.jpg', crop_combo)

print("Crops de teste salvos!")
