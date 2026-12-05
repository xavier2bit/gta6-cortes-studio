import cv2
import numpy as np

for t_s in [2, 8, 15, 25]:
    for c in ["corte_08", "corte_09"]:
        p = f"temp/raw_audit/{c}_at_{t_s}s.jpg"
        img = cv2.imread(p)
        if img is not None:
            # salvar miniatura para saber o que é
            cv2.imwrite(f"temp/raw_audit/mini_{c}_{t_s}s.jpg", cv2.resize(img, (320, 180)))

print("Miniaturas salvas. Verificando diferencas temporais do corte_08:")
img2 = cv2.imread("temp/raw_audit/corte_08_at_2s.jpg")
img15 = cv2.imread("temp/raw_audit/corte_08_at_15s.jpg")
diff = cv2.absdiff(img2, img15)
# se tiver webcam, ela tem uma caixa delimitada de pixels
print("Diff media global:", diff.mean())
