import cv2
import numpy as np
import os

def load_img(path):
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)

def save_img(path, img):
    _, buf = cv2.imencode('.jpg', img)
    buf.tofile(path)

# Salvar cantos de Tonhao
img_t = load_img('temp/inspect_webcams/4NXIxo3n6E8_Tonhão_da_Silva.jpg')
h, w = img_t.shape[:2]
save_img('temp/inspect_webcams/crop_tests/tonhao_top_left.jpg', img_t[0:400, 0:500])
save_img('temp/inspect_webcams/crop_tests/tonhao_top_right.jpg', img_t[0:400, w-500:w])
save_img('temp/inspect_webcams/crop_tests/tonhao_bottom_left.jpg', img_t[h-400:h, 0:500])
save_img('temp/inspect_webcams/crop_tests/tonhao_bottom_right.jpg', img_t[h-400:h, w-500:w])

# Salvar cantos de Flow Games
img_f = load_img('temp/inspect_webcams/11v3efiywJ0_Flow_Games.jpg')
save_img('temp/inspect_webcams/crop_tests/flow_top_left.jpg', img_f[0:400, 0:500])
save_img('temp/inspect_webcams/crop_tests/flow_top_right.jpg', img_f[0:400, w-500:w])
save_img('temp/inspect_webcams/crop_tests/flow_bottom_left.jpg', img_f[h-400:h, 0:500])
save_img('temp/inspect_webcams/crop_tests/flow_bottom_right.jpg', img_f[h-400:h, w-500:w])
save_img('temp/inspect_webcams/crop_tests/flow_center.jpg', img_f[200:800, 400:1500])

print("Cantos salvos!")
