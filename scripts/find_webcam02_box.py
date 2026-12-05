import cv2

img = cv2.imread(r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\measure_frame02.jpg")
# In corte 02, Jerma's webcam box is at the bottom-left:
# Let's test a crop: y from 620 to 860, x from 0 to 280
cam_test = img[620:860, 0:280]
cv2.imwrite(r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\cam02_test.jpg", cam_test)
print("Saved cam02_test.jpg, shape:", cam_test.shape)
