import cv2
import numpy as np

# Inspecionar as molduras reais das webcams:

# 1. MaxMRM: corte_01
img1 = cv2.imread('temp/raw_audit/corte_01_10s_1920x1080.jpg')
# A face está em x=1671, y=256, w=83, h=119
# A janela inteira da webcam do MaxMRM é tipicamente 360x270 ou similar no canto superior direito
# Vamos salvar crops de teste ao redor de (1671, 256)
cv2.imwrite('temp/detected_faces/maxmrm_box_test1.jpg', img1[100:520, 1480:1900])

# 2. Flow Games: corte_07
img7 = cv2.imread('temp/raw_audit/corte_07_10s_1920x1080.jpg')
# Face 1: x=1708, y=238
# Face 2: x=1728, y=587
# Salvar as duas webcams
cv2.imwrite('temp/detected_faces/flow_cam1.jpg', img7[140:480, 1550:1910])
cv2.imwrite('temp/detected_faces/flow_cam2.jpg', img7[490:830, 1550:1910])

# 3. Combo Infinito: corte_10
img10 = cv2.imread('temp/raw_audit/corte_10_10s_1920x1080.jpg')
# Face: x=102, y=297
cv2.imwrite('temp/detected_faces/combo_cam.jpg', img10[180:580, 20:440])

print("Crops das janelas de webcam reais salvos!")
