const { execSync } = require('child_process');
execSync(`ffmpeg -y -i "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS\\08_caseoh_tubarao_clean.mp4" -vf "select='not(mod(n\\,50))',scale=360:640,tile=2x2" -frames:v 1 -q:v 2 "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\auditoria_final_masters\\08_caseoh_tubarao_clean_conferir.jpg"`, { stdio: 'ignore' });
execSync(`ffmpeg -y -i "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\05_EXPORTADOS\\10_speed_fogo_clean.mp4" -vf "select='not(mod(n\\,120))',scale=360:640,tile=2x2" -frames:v 1 -q:v 2 "F:\\GTA 6 CORTES\\GTA6_HIGHLIGHTS\\02_ANALISE\\auditoria_final_masters\\10_speed_fogo_clean_conferir.jpg"`, { stdio: 'ignore' });
console.log('Audits 08 e 10 geradas!');
