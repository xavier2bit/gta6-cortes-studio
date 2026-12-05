import cv2
import numpy as np
import os

images = []
for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    p = f"temp/raw_audit/{corte_id}_10s_1920x1080.jpg"
    if os.path.exists(p):
        img = cv2.imread(p)
        small = cv2.resize(img, (480, 270))
        cv2.putText(small, corte_id, (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 255), 2)
        images.append(small)
    else:
        blank = np.zeros((270, 480, 3), dtype=np.uint8)
        images.append(blank)

# Montar grade 5 linhas x 2 colunas (960 x 1350)
row1 = np.hstack(images[0:2])
row2 = np.hstack(images[2:4])
row3 = np.hstack(images[4:6])
row4 = np.hstack(images[6:8])
row5 = np.hstack(images[8:10])

mosaic = np.vstack([row1, row2, row3, row4, row5])
cv2.imwrite('temp/raw_audit/mosaic_10_clips.jpg', mosaic)
print("Mosaico salvo em temp/raw_audit/mosaic_10_clips.jpg")
