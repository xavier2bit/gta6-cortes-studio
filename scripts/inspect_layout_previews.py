import cv2
import numpy as np

def load_img(path):
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)

img_f = load_img('temp/inspect_webcams/11v3efiywJ0_Flow_Games.jpg')
img_t = load_img('temp/inspect_webcams/4NXIxo3n6E8_Tonhão_da_Silva.jpg')

print("Flow Games shape:", img_f.shape)
print("Tonhao shape:", img_t.shape)

# Salvar visualizacoes em escala menor para checagem rapida
cv2.imwrite('temp/inspect_webcams/crop_tests/flow_preview_small.jpg', cv2.resize(img_f, (480, 270)))
cv2.imwrite('temp/inspect_webcams/crop_tests/tonhao_preview_small.jpg', cv2.resize(img_t, (480, 270)))

print("Previews pequenos salvos!")
