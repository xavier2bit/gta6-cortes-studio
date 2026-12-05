import cv2

img5 = cv2.imread('temp/raw_audit/corte_05_10s_1920x1080.jpg')
cv2.imwrite('temp/detected_faces/corte05_face_large.jpg', img5[150:600, 850:1300])
cv2.imwrite('temp/detected_faces/corte05_face_left.jpg', img5[400:850, 380:600])

print("Crops de corte 05 salvos para inspecao.")
