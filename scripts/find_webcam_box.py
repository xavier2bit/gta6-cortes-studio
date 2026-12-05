import cv2
import numpy as np

img = cv2.imread(r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\measure_frame01.jpg")

# In measure_frame01.jpg, ElRubius webcam is on the left side.
# Let's crop test regions and save them to find the exact webcam boundary:
# Let's test x from 0 to 450, y from 350 to 800
webcam_candidate_1 = img[380:740, 0:420]
cv2.imwrite(r"F:\GTA 6 CORTES\GTA6_HIGHLIGHTS\02_ANALISE\webcam_candidate_1.jpg", webcam_candidate_1)

# Let's refine coordinates
print("Webcam candidate 1 saved!")
