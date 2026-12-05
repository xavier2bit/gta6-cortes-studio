const { execSync } = require('child_process');

const queries = [
  "gta 6 shorts",
  "paulinho o loko gta 6 shorts",
  "loud coringa gta 6 shorts",
  "alanzoka gta 6 shorts",
  "ishowspeed gta 6 shorts"
];

for (const q of queries) {
  console.log(`\n=== BUSCA: "${q}" ===`);
  try {
    const cmd = `yt-dlp "ytsearch6:${q}" --print "%(id)s | %(duration)s | %(title)s"`;
    const out = execSync(cmd, { encoding: 'utf8' });
    console.log(out.trim());
  } catch (err) {
    console.error(`Erro na busca: ${err.message}`);
  }
}
