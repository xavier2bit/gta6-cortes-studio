import cv2
import numpy as np

img_f = cv2.imdecode(np.fromfile('temp/inspect_webcams/11v3efiywJ0_Flow_Games.jpg', dtype=np.uint8), cv2.IMREAD_COLOR)
img_t = cv2.imdecode(np.fromfile('temp/inspect_webcams/4NXIxo3n6E8_Tonhão_da_Silva.jpg', dtype=np.uint8), cv2.IMREAD_COLOR)

# Tonhao: verificar canto inferior direito
# Salvar crop de Tonhao em x=1400..1920, y=600..1080
cv2.imwrite('temp/inspect_webcams/crop_tests/tonhao_bottom_right_zoom.jpg', img_t[650:1050, 1450:1880])
# Salvar crop de Tonhao em x=0..500, y=0..400
cv2.imwrite('temp/inspect_webcams/crop_tests/tonhao_top_left_zoom.jpg', img_t[20:380, 20:450])

# Flow: verificar apresentadores na bancada
# No Flow Games o estudio costuma ficar na lateral ou no topo
cv2.imwrite('temp/inspect_webcams/crop_tests/flow_left_half.jpg', img_f[0:1080, 0:960])
cv2.imwrite('temp/inspect_webcams/crop_tests/flow_right_half.jpg', img_f[0:1080, 960:1920])

print("Crops de analise salvos!")
