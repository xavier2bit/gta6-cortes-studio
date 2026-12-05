import cv2
import numpy as np
from PIL import Image, ImageDraw

# Create 1080x80 transparent banner for the middle divider
w, h = 1080, 80
divider = Image.new("RGBA", (w, h), (0, 0, 0, 0))
draw = ImageDraw.Draw(divider)

# Draw neon lines
# Upper gradient line at y=38, 4px thick
for x in range(w):
    # gradient from #FF2A85 (255, 42, 133) to #00F0FF (0, 240, 255)
    ratio = x / w
    r = int(255 * (1 - ratio) + 0 * ratio)
    g = int(42 * (1 - ratio) + 240 * ratio)
    b = int(133 * (1 - ratio) + 255 * ratio)
    draw.line([(x, 38), (x, 42)], fill=(r, g, b, 240))
    draw.line([(x, 39), (x, 41)], fill=(255, 255, 255, 255))

# Open GG NO CHAT circle logo
logo_path = r"F:\GTA 6 CORTES\assets\brand\processed\avatar_gg_circle_128.png"
logo = Image.open(logo_path).convert("RGBA")
# Resize logo to 84x84
logo_resized = logo.resize((84, 84), Image.Resampling.LANCZOS)

# Create a dark circle backdrop with neon glow behind logo
backdrop = Image.new("RGBA", (92, 92), (0, 0, 0, 0))
b_draw = ImageDraw.Draw(backdrop)
b_draw.ellipse([(0, 0), (91, 91)], fill=(15, 8, 26, 255), outline=(255, 42, 133, 255), width=3)

# Paste backdrop and logo in center
center_x = (w - 92) // 2
center_y = (h - 92) // 2
divider.paste(backdrop, (center_x, center_y), backdrop)

logo_x = (w - 84) // 2
logo_y = (h - 84) // 2
divider.paste(logo_resized, (logo_x, logo_y), logo_resized)

out_path = r"F:\GTA 6 CORTES\assets\brand\processed\divider_ggnochat_center.png"
divider.save(out_path)
print("Saved custom divider with GG NO CHAT logo to:", out_path)
