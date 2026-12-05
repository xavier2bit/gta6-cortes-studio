import cv2
import numpy as np
import os

# Verificar onde estao as webcams em cada video analisando a variacao temporal ou tons de pele
# Numa webcam, o rosto e fundo do streamer mudam de expressao, mas ficam num box delimitado

def find_webcams_in_frame(img_path):
    img = cv2.imread(img_path)
    if img is None:
        return []
    h, w = img.shape[:2]
    
    # Detecção de tons de pele no espaço HSV
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    skin_mask = cv2.inRange(hsv, np.array([0, 35, 60]), np.array([25, 180, 255]))
    
    # Dividir em uma grade 8x8 e ver quais células têm alta densidade de pele
    grid_h = h // 8
    grid_w = w // 8
    high_skin_regions = []
    
    for r in range(8):
        for c in range(8):
            cell = skin_mask[r*grid_h:(r+1)*grid_h, c*grid_w:(c+1)*grid_w]
            density = np.count_nonzero(cell) / (grid_h * grid_w)
            if density > 0.08: # mais de 8% de pele
                high_skin_regions.append((c*grid_w, r*grid_h, grid_w, grid_h, round(density*100, 1)))
                
    return high_skin_regions

for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    frame_path = f"temp/raw_audit/{corte_id}_10s_1920x1080.jpg"
    if os.path.exists(frame_path):
        regions = find_webcams_in_frame(frame_path)
        print(f"\n[{corte_id}] Deteccao de pele em 10s ({len(regions)} blocos):")
        for r in regions:
            print(f"  x={r[0]}..{r[0]+r[2]}, y={r[1]}..{r[1]+r[3]} (pele: {r[4]}%)")
