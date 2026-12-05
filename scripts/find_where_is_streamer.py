import cv2
import numpy as np

# Vamos verificar a imagem bruta de corte_01 (MaxMRM)
# onde esta o rosto do MaxMRM?
img_raw_01 = cv2.imread('temp/raw_audit/corte_01_10s_1920x1080.jpg')
print("Shape raw 01:", img_raw_01.shape)

# Salvar várias fatias para achar a facecam do MaxMRM
cv2.imwrite('temp/raw_audit/slice_top_left.jpg', img_raw_01[0:400, 0:500])
cv2.imwrite('temp/raw_audit/slice_top_right.jpg', img_raw_01[0:400, 1420:1920])
cv2.imwrite('temp/raw_audit/slice_bottom_left.jpg', img_raw_01[680:1080, 0:500])
cv2.imwrite('temp/raw_audit/slice_bottom_right.jpg', img_raw_01[680:1080, 1420:1920])
cv2.imwrite('temp/raw_audit/slice_center.jpg', img_raw_01[200:880, 400:1520])

print("Fatias salvas!")
