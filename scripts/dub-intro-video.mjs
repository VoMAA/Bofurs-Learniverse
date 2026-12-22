#!/usr/bin/env node
/**
 * Bofur's Learniverse — Dub Intro Video with Voice E (`gemini-3.8-flash-tts`)
 *
 * Replaces the old intro voice inside `public/assets/video/intro-bofur-rocket.mp4`
 * without re-encoding video (`-c:v copy`):
 *   - Synthesizes "Welcome to my Learniverse!" + "Woof!" using Voice E
 *   - 100% mutes original audio window 0.50s..3.95s (zero old-voice bleed)
 *   - Keeps sparkle chime intro (0.00..0.48s) and outro (4.05..6.87s)
 *   - Loops a soft sparkle chime bed under 0.40s..4.10s for seamless magic
 *   - Copies dubbed MP4 to the conversation artifact directory too
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STATE_PATH = path.join(__dirname, '.bofur-voice-auditions.json');
const VIDEO_PATH = path.join(ROOT, 'public', 'assets', 'video', 'intro-bofur-rocket.mp4');
const ARTIFACT_VIDEO =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5f5bd2d2-73c6-4d88-b9c0-8f9b06fc1b90/intro-bofur-rocket.mp4';
const TMP_DIR = '/tmp/bofur-intro-dub';

const MODEL = 'gemini-3.8-flash-tts';
const API_KEY = (process.env.GEMINI_TTS_API_KEY || '').trim();
if (!API_KEY) {
  console.error('Missing GEMINI_TTS_API_KEY in environment.');
  process.exit(1);
}

function extractAudio(data) {
  const walk = (node) => {
    if (!node) return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        const hit = walk(item);
        if (hit) return hit;
      }
      return null;
    }
    if (typeof node === 'object') {
      if (node.type === 'audio' && typeof node.data === 'string' && node.data.length > 100) {
        return node.data;
      }
      for (const k of ['steps', 'outputs', 'output', 'content', 'parts', 'candidates', 'message', 'audio', 'result', 'response']) {
        if (node[k]) {
          const hit = walk(node[k]);
          if (hit) return hit;
        }
      }
      for (const v of Object.values(node)) {
        if (v && typeof v === 'object') {
          const hit = walk(v);
          if (hit) return hit;
        }
      }
    }
    return null;
  };
  return walk(data);
}

function wrapPcmToWav(pcmBuf, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

async function synthesize(voiceId, text, style) {
  const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      input: [
        {
          type: 'user_input',
          content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: voiceId }] },
    }),
  });
  const body = await resp.text();
  if (!resp.ok) throw new Error(`TTS HTTP ${resp.status}: ${body.slice(0, 300)}`);
  const b64 = extractAudio(JSON.parse(body));
  if (!b64) throw new Error(`No audio returned for "${text}"`);
  return Buffer.from(b64, 'base64');
}

async function probeDuration(fp) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    fp,
  ]);
  return parseFloat(stdout.trim());
}

async function prepVoiceWav(rawBuf, rawPath, cleanPath, maxTargetSec) {
  const isRiff = rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
  await fs.writeFile(rawPath, isRiff ? rawBuf : wrapPcmToWav(rawBuf));
  const trimAf = [
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB',
    'areverse',
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB',
    'areverse',
    'adelay=30|30',
    'apad=pad_dur=0.05',
    'loudnorm=I=-15:TP=-1.5:LRA=11',
  ].join(',');
  await execFileAsync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', rawPath,
    '-af', trimAf, '-ar', '48000', '-ac', '2', cleanPath,
  ], { timeout: 25000 });
  let dur = await probeDuration(cleanPath);
  if (dur > maxTargetSec) {
    const tempo = Math.min(1.12, Math.max(1.0, dur / maxTargetSec));
    const tempoPath = `${cleanPath}.tempo.wav`;
    await execFileAsync('ffmpeg', [
      '-y', '-loglevel', 'error', '-i', cleanPath,
      '-af', `atempo=${tempo.toFixed(4)}`, '-ar', '48000', '-ac', '2', tempoPath,
    ]);
    await fs.rename(tempoPath, cleanPath);
    dur = await probeDuration(cleanPath);
    console.log(`  Applied gentle atempo=${tempo.toFixed(3)} -> ${dur.toFixed(3)}s`);
  }
  return dur;
}

async function main() {
  await fs.mkdir(TMP_DIR, { recursive: true });
  let voiceId = 'voice_eeazq2ac1vy4';
  try {
    const saved = JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
    if (saved?.E?.id) voiceId = saved.E.id;
  } catch {
    // fallback
  }

  console.log(`Synthesizing intro dub clips with Voice E (${voiceId}) on ${MODEL}...`);
  const welcomeRaw = await synthesize(
    voiceId,
    'Welcome to my Learniverse!',
    'excited, joyful, warm, playful animated male space pup welcoming a 4-year-old child to his space adventure',
  );
  const woofRaw = await synthesize(
    voiceId,
    'Woof!',
    'playful, cheerful, cute short cartoon puppy bark, happy and bright',
  );

  const welcomeWav = path.join(TMP_DIR, 'welcome.wav');
  const woofWav = path.join(TMP_DIR, 'woof.wav');
  const origBackup = path.join(TMP_DIR, 'orig-intro.mp4');
  await fs.copyFile(VIDEO_PATH, origBackup);

  const welcomeDur = await prepVoiceWav(welcomeRaw, path.join(TMP_DIR, 'welcome-raw.wav'), welcomeWav, 2.52);
  const woofDur = await prepVoiceWav(woofRaw, path.join(TMP_DIR, 'woof-raw.wav'), woofWav, 0.85);
  const videoDur = await probeDuration(origBackup);
  console.log(`  welcome.wav: ${welcomeDur.toFixed(3)}s | woof.wav: ${woofDur.toFixed(3)}s | video: ${videoDur.toFixed(3)}s`);

  const woofStartMs = Math.max(3150, Math.round((0.55 + welcomeDur + 0.1) * 1000));
  console.log(`  Placement: welcome @ 550ms..${Math.round(550 + welcomeDur * 1000)}ms | woof @ ${woofStartMs}ms..${Math.round(woofStartMs + woofDur * 1000)}ms`);

  const outMp4 = path.join(TMP_DIR, 'dubbed-intro.mp4');
  // 1) Original audio: keep intro chime (0..0.48s) and outro chime (4.05s..end), 100% mute 0.50s..3.95s
  // 2) Soft sparkle chime bed from 4.25s..6.65s looped/trimmed to 3.7s at -14dB across 0.40s..4.10s
  // 3) Voice E "Welcome to my Learniverse!" at 550ms and "Woof!" at woofStartMs
  const filterComplex = [
    `[0:a]volume='if(between(t,0.50,3.95),0,if(between(t,0.38,0.50),(0.50-t)/0.12,if(between(t,3.95,4.25),(t-3.95)/0.30,1)))':eval=frame,aresample=48000[orig_muted]`,
    `[0:a]atrim=start=4.25:end=6.65,asetpts=PTS-STARTPTS,aloop=loop=2:size=240000,atrim=0:3.70,afade=t=in:st=0:d=0.20,afade=t=out:st=3.35:d=0.35,volume=-14dB,adelay=400|400,aresample=48000[chime_bed]`,
    `[1:a]aresample=48000,adelay=550|550[v_welcome]`,
    `[2:a]aresample=48000,adelay=${woofStartMs}|${woofStartMs}[v_woof]`,
    `[orig_muted][chime_bed][v_welcome][v_woof]amix=inputs=4:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`,
  ].join(';');

  await execFileAsync('ffmpeg', [
    '-y',
    '-loglevel', 'error',
    '-i', origBackup,
    '-i', welcomeWav,
    '-i', woofWav,
    '-filter_complex', filterComplex,
    '-map', '0:v:0',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '48000',
    '-ac', '2',
    '-movflags', '+faststart',
    outMp4,
  ]);

  const outDur = await probeDuration(outMp4);
  const st = await fs.stat(outMp4);
  await fs.copyFile(outMp4, VIDEO_PATH);
  await fs.copyFile(outMp4, ARTIFACT_VIDEO);
  console.log(`Dubbed intro video ready: ${VIDEO_PATH} (${outDur.toFixed(3)}s, ${(st.size / 1024).toFixed(0)} KB)`);
}

main().catch((err) => {
  console.error('FATAL:', err.message || err);
  process.exit(1);
});
