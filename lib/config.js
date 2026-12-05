const path = require('path');
const fs = require('fs');

// Carrega variáveis do arquivo .env nativamente se existir
const envPath = path.resolve(__dirname, '..', '.env');
function loadEnv() {
  if (fs.existsSync(envPath)) {
    try {
      const envContent = fs.readFileSync(envPath, 'utf8');
      for (const line of envContent.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim();
          process.env[key] = val;
        }
      }
    } catch (err) {
      console.warn('[Config] Erro ao carregar .env:', err.message);
    }
  }
}
loadEnv();

const linksDir = path.join(process.env.LOCALAPPDATA || 'C:\\Users\\Admin\\AppData\\Local', 'Microsoft', 'WinGet', 'Links');
const ffmpegPkgDir = path.join(
  process.env.LOCALAPPDATA || 'C:\\Users\\Admin\\AppData\\Local',
  'Microsoft', 'WinGet', 'Packages',
  'yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe',
  'ffmpeg-N-127043-g5a54fcf75e-win64-gpl',
  'bin'
);

const currentPath = process.env.PATH || '';
if (!currentPath.includes(ffmpegPkgDir)) {
  process.env.PATH = `${linksDir};${ffmpegPkgDir};${currentPath}`;
}

function getYouTubeCookiesArgs() {
  const rootDir = path.resolve(__dirname, '..');
  
  if (process.env.YOUTUBE_COOKIES_FILE) {
    const customPath = path.isAbsolute(process.env.YOUTUBE_COOKIES_FILE)
      ? process.env.YOUTUBE_COOKIES_FILE
      : path.join(rootDir, process.env.YOUTUBE_COOKIES_FILE);
    if (fs.existsSync(customPath)) {
      return ['--cookies', customPath];
    }
  }

  const standardCookieFiles = ['youtube_cookies.txt', 'cookies.txt'];
  for (const f of standardCookieFiles) {
    const candidatePath = path.join(rootDir, f);
    if (fs.existsSync(candidatePath)) {
      return ['--cookies', candidatePath];
    }
  }

  return [];
}

module.exports = {
  loadEnv,
  getYouTubeCookiesArgs,
  paths: {
    root: path.resolve(__dirname, '..'),
    output: path.resolve(__dirname, '..', 'output'),
    temp: path.resolve(__dirname, '..', 'temp'),
    assets: path.resolve(__dirname, '..', 'assets'),
    fonts: path.resolve(__dirname, '..', 'assets', 'fonts'),
    overlays: path.resolve(__dirname, '..', 'assets', 'overlays'),
    audio: path.resolve(__dirname, '..', 'assets', 'audio'),
    lofi: path.resolve(__dirname, '..', 'assets', 'audio', 'lofi'),
    brand: path.resolve(__dirname, '..', 'assets', 'brand'),
    brandProcessed: path.resolve(__dirname, '..', 'assets', 'brand', 'processed'),
  },
  brand: require('../brand.json'),
  bin: {
    ytdlp: path.join(linksDir, 'yt-dlp.exe'),
    ffmpeg: path.join(ffmpegPkgDir, 'ffmpeg.exe'),
    ffprobe: path.join(ffmpegPkgDir, 'ffprobe.exe'),
  },
  video: {
    width: 1080,
    height: 1920,
    fps: 60,
    crf: 17, // Crystal-clear quality
    preset: 'fast',
    swsFlags: 'lanczos+accurate_rnd',
  },
  audio: {
    targetLufs: -16.0, // EBU R128 / Broadcast vertical standard
    targetTruePeak: -1.0,
    targetLra: 11.0,
    lofiDefaultVolume: 0.08, // Subtle background volume
    lofiTrack: path.resolve(__dirname, '..', 'assets', 'audio', 'lofi', 'lofi_beat.mp3')
  },
  colors: {
    neonPink: '#FF007F',
    neonCyan: '#00F0FF',
    neonPurple: '#A000FF',
    neonYellow: '#FFE600',
    darkBg: '#0D0818',
  }
};
