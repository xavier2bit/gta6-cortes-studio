const fs = require('fs');
const { execSync } = require('child_process');

const assContent = `[Script Info]
Title: Test ASS
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Bebas Neue,76,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,2,0,1,8,4,8,40,40,140,1
Style: Subtitle,Anton,60,&H0000FFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,6,3,2,40,40,240,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:04.00,Title,,0,0,0,,{\\c&H002AFF00&}SUBIU NO GUINDASTE{\\c&H00FFFFFF&} E DEU RUIM! 💀
Dialogue: 0,0:00:01.00,0:00:05.00,Subtitle,,0,0,0,,QUEDA LIVRE DE 500 METROS EM VICE CITY!
`;

fs.writeFileSync('F:\\GTA 6 CORTES\\temp\\test.ass', assContent, 'utf8');

// Render a test frame using FFmpeg with ass filter and fontsdir
const cmd = `ffmpeg -y -f lavfi -i color=c=#0A0612:s=1080x1920:d=5 -vf "ass=F\\\\:/GTA 6 CORTES/temp/test.ass:fontsdir=F\\\\:/GTA 6 CORTES/assets/fonts" -vframes 1 -ss 2 "F:\\GTA 6 CORTES\\temp\\test_ass_out.jpg"`;

try {
  execSync(cmd, { stdio: 'inherit' });
  console.log('FFMPEG ASS RENDER DONE');
} catch (e) {
  console.error('FFMPEG error:', e.message);
}
