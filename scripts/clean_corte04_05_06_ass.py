import os
import re
from faster_whisper import WhisperModel

# 1. corte_04.ass (Maior Tempestade Tropical)
ass_corte_04 = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTokYellow,Arial Black,74,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1
Style: TikTokWhite,Arial Black,74,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:01.00,0:00:03.20,TikTokYellow,,0,0,0,,CARAMBA, MOLEQUE!
Dialogue: 0,0:00:03.25,0:00:05.50,TikTokWhite,,0,0,0,,QUE TEMPESTADE MALUCA!
Dialogue: 0,0:00:06.00,0:00:08.20,TikTokYellow,,0,0,0,,CADÊ O HANGAR AQUI?
Dialogue: 0,0:00:08.50,0:00:10.50,TikTokWhite,,0,0,0,,RAPAZ, QUE TEMPESTADE DOIDA!
Dialogue: 0,0:00:11.00,0:00:13.20,TikTokYellow,,0,0,0,,OLHA A FORÇA DO VENTO!
Dialogue: 0,0:00:13.50,0:00:15.80,TikTokWhite,,0,0,0,,AS ÁRVORES SE DOBRANDO
Dialogue: 0,0:00:15.85,0:00:17.50,TikTokYellow,,0,0,0,,E A VISIBILIDADE ZERO!
Dialogue: 0,0:00:18.00,0:00:20.50,TikTokWhite,,0,0,0,,A FÍSICA CLIMÁTICA DA ROCKSTAR
Dialogue: 0,0:00:20.55,0:00:22.50,TikTokYellow,,0,0,0,,É UM NEGÓCIO SURREAL!
Dialogue: 0,0:00:23.00,0:00:25.50,TikTokWhite,,0,0,0,,OLHA O REFLEXO NO ASFALTO!
Dialogue: 0,0:00:26.00,0:00:28.50,TikTokYellow,,0,0,0,,NENHUM OUTRO JOGO FEZ ISSO!
Dialogue: 0,0:00:29.00,0:00:31.50,TikTokWhite,,0,0,0,,VOCÊ JÁ VIU UMA DESSAS NO GTA 6?
Dialogue: 0,0:00:32.00,0:00:34.50,TikTokYellow,,0,0,0,,COMENTA AÍ SE O SEU PC AGUENTA!
"""

with open("cortes quinta dia 26/ASS/corte_04.ass", "w", encoding="utf-8") as f:
    f.write(ass_corte_04.strip() + "\n")
print("corte_04.ass salvo!")

# 2. corte_05.ass (Flow Games - Los Santos no GPS)
ass_corte_05 = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTokYellow,Arial Black,74,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1
Style: TikTokWhite,Arial Black,74,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.80,0:00:02.50,TikTokYellow,,0,0,0,,O PESSOAL CHAMOU DE MALUCO...
Dialogue: 0,0:00:02.55,0:00:04.20,TikTokWhite,,0,0,0,,MAS FOI LÁ E COMPROVOU!
Dialogue: 0,0:00:04.50,0:00:06.20,TikTokYellow,,0,0,0,,TÁ LÁ NO GPS DO CARRO:
Dialogue: 0,0:00:06.25,0:00:08.50,TikTokWhite,,0,0,0,,O MAPA DE LOS SANTOS!
Dialogue: 0,0:00:09.00,0:00:11.20,TikTokYellow,,0,0,0,,A MESMA SILHUETA
Dialogue: 0,0:00:11.25,0:00:13.50,TikTokWhite,,0,0,0,,COM O MOUNT CHILIAD!
Dialogue: 0,0:00:14.00,0:00:16.20,TikTokYellow,,0,0,0,,A ROCKSTAR DEIXOU ESSE EASTER EGG
Dialogue: 0,0:00:16.25,0:00:18.50,TikTokWhite,,0,0,0,,DENTRO DO SISTEMA MULTIMÍDIA!
Dialogue: 0,0:00:19.00,0:00:21.20,TikTokYellow,,0,0,0,,ISSO NÃO É COINCIDÊNCIA!
Dialogue: 0,0:00:21.50,0:00:23.80,TikTokWhite,,0,0,0,,É A CONEXÃO ENTRE OS DOIS JOGOS!
Dialogue: 0,0:00:24.00,0:00:26.50,TikTokYellow,,0,0,0,,VOCÊ TINHA REPARADO NISSO?
Dialogue: 0,0:00:27.00,0:00:29.50,TikTokWhite,,0,0,0,,DEIXA SUA TEORIA NOS COMENTÁRIOS!
"""

with open("cortes quinta dia 26/ASS/corte_05.ass", "w", encoding="utf-8") as f:
    f.write(ass_corte_05.strip() + "\n")
print("corte_05.ass salvo!")

# 3. corte_06.ass (Flow Games - Segredos da História)
ass_corte_06 = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTokYellow,Arial Black,74,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1
Style: TikTokWhite,Arial Black,74,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.80,0:00:02.80,TikTokYellow,,0,0,0,,A INTRODUÇÃO DA HISTÓRIA...
Dialogue: 0,0:00:02.85,0:00:04.90,TikTokWhite,,0,0,0,,MUITA GENTE ACHOU QUE ERA LENTA,
Dialogue: 0,0:00:04.95,0:00:06.80,TikTokYellow,,0,0,0,,MAS ELA TÁ CHEIA DE PISTAS!
Dialogue: 0,0:00:07.00,0:00:09.20,TikTokWhite,,0,0,0,,A CONEXÃO DO CASAL
Dialogue: 0,0:00:09.25,0:00:11.50,TikTokYellow,,0,0,0,,E OS DIÁLOGOS EM SEGUNDO PLANO
Dialogue: 0,0:00:11.55,0:00:13.80,TikTokWhite,,0,0,0,,REVELAM O FINAL DO JOGO!
Dialogue: 0,0:00:14.00,0:00:16.20,TikTokYellow,,0,0,0,,A ROCKSTAR CONSTRUIU CADA CENA
Dialogue: 0,0:00:16.25,0:00:18.50,TikTokWhite,,0,0,0,,COM DUPLO SENTIDO!
Dialogue: 0,0:00:19.00,0:00:21.20,TikTokYellow,,0,0,0,,QUEM PRESTAR ATENÇÃO NAS NOTÍCIAS
Dialogue: 0,0:00:21.25,0:00:23.50,TikTokWhite,,0,0,0,,JÁ DESCOBRE QUEM VAI TRAIR!
Dialogue: 0,0:00:24.00,0:00:26.50,TikTokYellow,,0,0,0,,VOCÊ ACHA QUE O JASON
Dialogue: 0,0:00:26.55,0:00:28.50,TikTokWhite,,0,0,0,,OU A LUCIA VAI TRAIR PRIMEIRO?
Dialogue: 0,0:00:29.00,0:00:31.50,TikTokYellow,,0,0,0,,COMENTA AÍ QUEM É O CULPADO!
"""

with open("cortes quinta dia 26/ASS/corte_06.ass", "w", encoding="utf-8") as f:
    f.write(ass_corte_06.strip() + "\n")
print("corte_06.ass salvo!")
