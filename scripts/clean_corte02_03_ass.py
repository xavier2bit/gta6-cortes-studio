import re
from faster_whisper import WhisperModel

# 1. Higienizar corte_02.ass (Nuvens e tempestade realista)
ass_corte_02 = """[Script Info]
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
Dialogue: 0,0:00:01.19,0:00:03.10,TikTokYellow,,0,0,0,,OLHA QUE LUGAR SINISTRO, MANO!
Dialogue: 0,0:00:05.20,0:00:06.50,TikTokWhite,,0,0,0,,AS NUVENS ESTÃO
Dialogue: 0,0:00:06.55,0:00:07.50,TikTokYellow,,0,0,0,,MUITO BAIXAS!
Dialogue: 0,0:00:07.55,0:00:09.20,TikTokWhite,,0,0,0,,AQUELA NUVEM DE TEMPESTADEZONA!
Dialogue: 0,0:00:09.25,0:00:10.50,TikTokYellow,,0,0,0,,OLHA ISSO AÍ!
Dialogue: 0,0:00:13.90,0:00:15.50,TikTokWhite,,0,0,0,,DÁ UMA VONTADE
Dialogue: 0,0:00:15.55,0:00:16.80,TikTokYellow,,0,0,0,,DE SUBIR NISSO TUDO!
Dialogue: 0,0:00:22.90,0:00:24.80,TikTokWhite,,0,0,0,,VAMOS SUBIR NESSA CABANINHA
Dialogue: 0,0:00:24.85,0:00:26.50,TikTokYellow,,0,0,0,,PRA NÃO PERDER A VIAGEM!
Dialogue: 0,0:00:30.50,0:00:32.00,TikTokWhite,,0,0,0,,TEM UMA COISA QUE EU NOTEI...
Dialogue: 0,0:00:32.50,0:00:34.50,TikTokYellow,,0,0,0,,NÃO SEI SE TÔ CERTO OU ERRADO...
Dialogue: 0,0:00:35.30,0:00:37.50,TikTokWhite,,0,0,0,,QUANDO A GENTE TÁ EXPLORANDO MISTÉRIO,
Dialogue: 0,0:00:37.55,0:00:39.50,TikTokYellow,,0,0,0,,O CLIMA DO GTA 6 MUDA!
"""

with open("cortes quinta dia 26/ASS/corte_02.ass", "w", encoding="utf-8") as f:
    f.write(ass_corte_02.strip() + "\n")
print("corte_02.ass higienizado!")

# 2. Higienizar corte_03.ass (Mistérios do Pé Grande e Alienígenas)
ass_corte_03 = """[Script Info]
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
Dialogue: 0,0:00:00.18,0:00:01.65,TikTokYellow,,0,0,0,,CALMA AÍ! O QUE ELA FALOU?
Dialogue: 0,0:00:01.70,0:00:02.87,TikTokWhite,,0,0,0,,ME ASSUSTOU, VÉI!
Dialogue: 0,0:00:03.30,0:00:05.33,TikTokYellow,,0,0,0,,TÔ ARREPIADO AQUI!
Dialogue: 0,0:00:06.45,0:00:08.47,TikTokWhite,,0,0,0,,ELA TÁ CITANDO TUDO
Dialogue: 0,0:00:08.50,0:00:10.00,TikTokYellow,,0,0,0,,QUE A GENTE ENCONTROU!
Dialogue: 0,0:00:10.55,0:00:12.42,TikTokWhite,,0,0,0,,CITOU CONTATO COM ALIENÍGENA!
Dialogue: 0,0:00:13.30,0:00:15.55,TikTokYellow,,0,0,0,,CITOU CONTATO COM O PÉ GRANDE!
Dialogue: 0,0:00:16.30,0:00:18.50,TikTokWhite,,0,0,0,,E ONTEM A GENTE FEZ UMA MISSÃO...
Dialogue: 0,0:00:18.55,0:00:20.50,TikTokYellow,,0,0,0,,ISSO ME DEIXOU INTRIGADO!
Dialogue: 0,0:00:21.50,0:00:23.50,TikTokWhite,,0,0,0,,FIQUEI PENSANDO NISSO A NOITE INTEIRA!
Dialogue: 0,0:00:24.00,0:00:26.50,TikTokYellow,,0,0,0,,A ROCKSTAR TÁ CONECTANDO TUDO!
Dialogue: 0,0:00:27.00,0:00:29.50,TikTokWhite,,0,0,0,,SERÁ QUE O PÉ GRANDE TÁ NO PÂNTANO?
Dialogue: 0,0:00:30.00,0:00:32.50,TikTokYellow,,0,0,0,,COMENTA AÍ SE JÁ ACHOU!
"""

with open("cortes quinta dia 26/ASS/corte_03.ass", "w", encoding="utf-8") as f:
    f.write(ass_corte_03.strip() + "\n")
print("corte_03.ass higienizado!")
