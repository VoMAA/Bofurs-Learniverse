#!/usr/bin/env node
/**
 * Bofur's Learniverse — Gemini 3.8 Voice Design Audition Generator
 *
 * Creates 3 persistent custom Voice Design personas via POST /v1beta/voices
 * and synthesizes 4 full-sentence audition lines for each using ONLY
 * `gemini-3.8-flash-tts`, outputting normalized 48kbps mono MP3s plus a
 * self-contained HTML audition artifact.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TMP_DIR = '/tmp/bofur-voice-auditions';
const STATE_PATH = path.join(__dirname, '.bofur-voice-auditions.json');
const ARTIFACT_PATH =
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5f5bd2d2-73c6-4d88-b9c0-8f9b06fc1b90/bofur_voice_audition.html';

const API_KEY = (process.env.GEMINI_TTS_API_KEY || process.env.GEMINI_API_KEY || '').trim();
if (!API_KEY) {
  console.error('Missing GEMINI_TTS_API_KEY (or GEMINI_API_KEY) in environment.');
  process.exit(1);
}

const VOICES = [
  {
    key: 'A',
    displayName: 'Bofur Sunny Pup',
    tagline: 'Bright, bouncy, warm preschool puppy mascot',
    prompt:
      'A warm, bright, cheerful young cartoon puppy mascot voice with a clear North American accent, gentle bouncy energy, friendly smile in the voice, and crisp enunciation for preschoolers.',
  },
  {
    key: 'B',
    displayName: 'Bofur Cozy Buddy',
    tagline: 'Soft, endearing, playful Canadian storybook pal',
    prompt:
      'A cozy, endearing, playful young storybook companion voice with a clear Canadian North American accent, soft warm timbre, sparkling curiosity, and super clear gentle pacing for 4-year-olds.',
  },
  {
    key: 'C',
    displayName: 'Bofur Peppy Explorer',
    tagline: 'Upbeat, expressive, crisp animated space explorer',
    prompt:
      'An upbeat, expressive, friendly animated young explorer voice with a crisp North American accent, joyful warmth, clear consonants, and inviting cartoon storybook charm.',
  },
  {
    key: 'D',
    displayName: 'Bofur Peppy Explorer (Bright Young Male)',
    tagline: 'Upbeat young adult male cartoon companion, bright and expressive',
    prompt:
      "A friendly, upbeat young adult male voice in his early twenties with expressive, enthusiastic animated cartoon hero energy, crisp North American accent, warm bright tenor-baritone timbre, clear consonants, playful smile in his voice, and inviting children's storybook charm.",
  },
  {
    key: 'E',
    displayName: 'Bofur Peppy Explorer (Lively Male Pup)',
    tagline: 'Energetic, boyish animated male space-pup explorer',
    prompt:
      'An energetic, cheerful boyish male cartoon mascot voice with a bright lively tenor timbre, clear Canadian North American accent, upbeat curious space-explorer vibe, super crisp enunciation, and warm playful enthusiasm for preschoolers.',
  },
  {
    key: 'F',
    displayName: 'Bofur Peppy Explorer (Warm Male Adventure Host)',
    tagline: "Rich, warm, upbeat children's TV male space-adventure host",
    prompt:
      "A warm, upbeat, expressive adult male voice in his late twenties like a beloved children's TV space-adventure host, rich approachable baritone-tenor timbre, crisp North American accent, joyful animated energy, clear consonants, and encouraging warmth for 4-year-olds.",
  },
];

const LINES = [
  {
    id: 'greet',
    label: 'Greeting ("Boh-fur" + "Tap")',
    display: "Hi! I’m Bofur the space corgi! Tap any planet to play!",
    spoken: "Hi! I'm Boh-fur the space corgi! Tap any planet to play!",
    style: 'warm and cheerful',
  },
  {
    id: 'trace',
    label: 'Phonics & Tracing',
    display: 'Awesome big A! Now trace little a beside it!',
    spoken: 'Awesome big A! Now trace little a beside it!',
    style: 'encouraging and cheerful',
  },
  {
    id: 'blend',
    label: 'Reading Celebration',
    display: 'Yay! You read it: cat! The cat says meow.',
    spoken: 'Yay! You read it: cat! The cat says meow.',
    style: 'joyful and proud',
  },
  {
    id: 'intro',
    label: 'Intro Video Line',
    display: "Welcome to Bofur’s Learniverse! Blast off into space with me!",
    spoken: "Welcome to Boh-fur's Learniverse! Blast off into space with me!",
    style: 'excited and welcoming',
  },
];

function extractAudioFromInteraction(data) {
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
        return { data: node.data, mime: node.mime_type || node.mimeType || '' };
      }
      if (node.inline_data?.data && String(node.inline_data.mime_type || '').includes('audio')) {
        return { data: node.inline_data.data, mime: node.inline_data.mime_type };
      }
      if (node.inlineData?.data && String(node.inlineData.mimeType || '').includes('audio')) {
        return { data: node.inlineData.data, mime: node.inlineData.mimeType };
      }
      if (typeof node.audio === 'string' && node.audio.length > 100) {
        return { data: node.audio, mime: node.mime_type || 'audio/wav' };
      }
      for (const k of ['steps', 'outputs', 'output', 'content', 'parts', 'candidates', 'message', 'audio', 'result', 'response']) {
        if (node[k]) {
          const hit = walk(node[k]);
          if (hit) return hit;
        }
      }
      // Generic fallback across any nested object/array value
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

async function createVoice(spec) {
  const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/voices', {
    method: 'POST',
    headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      voice: {
        type: 'prompted',
        display_name: spec.displayName,
        prompted: { input: spec.prompt },
      },
      store: true,
    }),
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`CREATE_VOICE_FAILED(${spec.key}, HTTP ${resp.status}): ${text.slice(0, 500)}`);
  }
  const obj = JSON.parse(text);
  const voiceId = obj.id || obj.voice?.id || obj.name;
  if (!voiceId) {
    throw new Error(`CREATE_VOICE_NO_ID(${spec.key}): keys=${Object.keys(obj).join(',')}`);
  }
  return { key: spec.key, displayName: spec.displayName, tagline: spec.tagline, prompt: spec.prompt, id: voiceId, createdAt: new Date().toISOString() };
}

async function synthesizeLine(voiceId, line) {
  const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gemini-3.8-flash-tts',
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text: line.spoken,
              annotations: [{ type: 'speech_metadata', style: line.style }],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: voiceId }] },
    }),
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`TTS_FAILED(${voiceId}, ${line.id}, HTTP ${resp.status}): ${text.slice(0, 500)}`);
  }
  const data = JSON.parse(text);
  const audioObj = extractAudioFromInteraction(data);
  if (!audioObj) {
    throw new Error(`TTS_NO_AUDIO(${voiceId}, ${line.id}): keys=${Object.keys(data).join(',')}`);
  }
  return Buffer.from(audioObj.data, 'base64');
}

async function wavToCleanMp3(rawBuf, wavPath, mp3Path) {
  const isRiff = rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
  const wavBuf = isRiff ? rawBuf : wrapPcmToWav(rawBuf, 24000, 1, 16);
  await fs.writeFile(wavPath, wavBuf);

  // Light start/end silence trim with safe headroom (35ms lead, 60ms tail) + EBU R128 loudness normalization
  const af = [
    'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB:start_silence=0.035',
    'areverse',
    'silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB:start_silence=0.06',
    'areverse',
    'loudnorm=I=-16:TP=-1.5:LRA=11',
  ].join(',');

  await execFileAsync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    wavPath,
    '-af',
    af,
    '-ar',
    '24000',
    '-ac',
    '1',
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '48k',
    mp3Path,
  ]);
  const st = await fs.stat(mp3Path);
  if (st.size < 800) {
    throw new Error(`MP3 too small (${st.size} bytes): ${mp3Path}`);
  }
  return (await fs.readFile(mp3Path)).toString('base64');
}

function buildHtml(results) {
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ACCENTS = { A: '#FFC93C', B: '#4ECDC4', C: '#FF6B6B', D: '#FF6B6B', E: '#4EA8FF', F: '#4ECDC4' };
  const keys = results.map((v) => v.key);
  const voiceListHtml =
    keys.length <= 1
      ? `<strong>Voice ${esc(keys[0] ?? '')}</strong>`
      : keys.length === 2
        ? `<strong>Voice ${esc(keys[0])}</strong> or <strong>Voice ${esc(keys[1])}</strong>`
        : `${keys.slice(0, -1).map((k) => `<strong>Voice ${esc(k)}</strong>`).join(', ')}, or <strong>Voice ${esc(keys[keys.length - 1])}</strong>`;
  const shortListHtml =
    keys.length <= 1
      ? `<strong>${esc(keys[0] ?? '')}</strong>`
      : keys.length === 2
        ? `<strong>${esc(keys[0])}</strong> or <strong>${esc(keys[1])}</strong>`
        : `${keys.slice(0, -1).map((k) => `<strong>${esc(k)}</strong>`).join(', ')}, or <strong>${esc(keys[keys.length - 1])}</strong>`;

  const cards = results
    .map((v) => {
      const accent = ACCENTS[v.key] || '#FFC93C';
      const rows = v.clips
        .map(
          (c, i) => `
        <div class="clip-row">
          <div class="clip-meta">
            <span class="clip-badge">${i + 1}. ${esc(c.label)}</span>
            <p class="clip-text">“${esc(c.display)}”</p>
          </div>
          <audio controls preload="none" data-voice="${v.key}" src="data:audio/mpeg;base64,${c.mp3B64}"></audio>
        </div>`,
        )
        .join('');
      return `
      <section class="voice-card" style="--accent: ${accent}">
        <header class="card-head">
          <div>
            <h2>Voice ${esc(v.key)} — ${esc(v.displayName)}</h2>
            <p class="tagline">${esc(v.tagline)}</p>
          </div>
          <button type="button" class="play-all" data-play-voice="${v.key}">▶ Play All 4</button>
        </header>
        <p class="prompt-note"><strong>Prompt:</strong> ${esc(v.prompt)}</p>
        <div class="clips">${rows}</div>
      </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Bofur Voice Design Auditions (Gemini 3.8 Flash TTS)</title>
<style>
  :root {
    --space: #141B3D;
    --space-2: #1F2A5C;
    --starlight: #FFF6E5;
    --coral: #FF6B6B;
    --sunny: #FFC93C;
    --mint: #4ECDC4;
    --sky: #4EA8FF;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 28px 20px 44px;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    background: radial-gradient(circle at 20% 10%, rgba(78, 168, 255, 0.2), transparent 40%),
                radial-gradient(circle at 80% 90%, rgba(155, 93, 229, 0.22), transparent 45%),
                var(--space);
    color: var(--starlight);
  }
  .wrap { max-width: 980px; margin: 0 auto; }
  h1 {
    margin: 0 0 8px;
    font-size: 32px;
    color: var(--sunny);
    letter-spacing: 0.01em;
  }
  .subtitle {
    margin: 0 0 22px;
    font-size: 16px;
    line-height: 1.5;
    color: #DCE5FF;
  }
  .checks {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 24px;
  }
  .chip {
    background: var(--space-2);
    border: 3px solid var(--sky);
    border-radius: 999px;
    padding: 6px 14px;
    font-weight: 700;
    font-size: 14px;
  }
  .voice-card {
    background: var(--space-2);
    border: 4px solid var(--accent);
    border-radius: 26px;
    padding: 20px 22px;
    margin-bottom: 22px;
    box-shadow: 0 10px 0 rgba(0,0,0,0.28);
  }
  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }
  h2 { margin: 0; font-size: 24px; color: var(--accent); }
  .tagline { margin: 4px 0 0; font-size: 15px; color: #E8EEFF; }
  .prompt-note {
    margin: 12px 0 16px;
    font-size: 13px;
    line-height: 1.45;
    color: #C5D2F8;
    background: rgba(20, 27, 61, 0.55);
    padding: 10px 14px;
    border-radius: 14px;
  }
  .play-all {
    background: var(--accent);
    color: var(--space);
    border: 4px solid var(--space);
    border-radius: 999px;
    padding: 10px 20px;
    font-weight: 800;
    font-size: 15px;
    cursor: pointer;
    box-shadow: 0 5px 0 rgba(0,0,0,0.28);
  }
  .play-all:active { transform: translateY(3px); box-shadow: 0 2px 0 rgba(0,0,0,0.28); }
  .clips { display: grid; gap: 12px; }
  .clip-row {
    background: rgba(20, 27, 61, 0.72);
    border: 2px solid rgba(255, 246, 229, 0.16);
    border-radius: 18px;
    padding: 12px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }
  .clip-meta { flex: 1 1 280px; }
  .clip-badge { font-size: 13px; font-weight: 800; color: var(--accent); text-transform: uppercase; letter-spacing: 0.04em; }
  .clip-text { margin: 4px 0 0; font-size: 16px; font-weight: 600; color: var(--starlight); }
  audio { flex: 0 0 270px; max-width: 100%; height: 40px; }
  .foot {
    margin-top: 20px;
    font-size: 15px;
    color: #DCE5FF;
    text-align: center;
  }
</style>
</head>
<body>
  <div class="wrap">
    <h1>Bofur Voice Design Auditions</h1>
    <p class="subtitle">All ${results.length} voices are locked to <strong>one single flagship model</strong> (<code>gemini-3.8-flash-tts</code>), rendered as complete natural sentences with zero mid-sentence stitching. Listen to each set and tell me ${voiceListHtml}!</p>
    <div class="checks">
      <span class="chip">Pronunciation: “Boh-fur” (archery bow)</span>
      <span class="chip">Check word: “Tap” (not “top”)</span>
      <span class="chip">No “Woof-hoo!”</span>
      <span class="chip">One consistent voice for App + Intro Video</span>
    </div>
    ${cards}
    <p class="foot">Reply in chat with ${shortListHtml} (or ask for tweaks like “a little warmer/deeper/peppier”) and I’ll synthesize the whole app + dub the intro video!</p>
  </div>
<script>
  let activeQueue = null;
  function stopAll() {
    document.querySelectorAll('audio').forEach((a) => { a.pause(); a.currentTime = 0; });
    activeQueue = null;
  }
  document.querySelectorAll('.play-all').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.playVoice;
      stopAll();
      const list = Array.from(document.querySelectorAll('audio[data-voice="' + key + '"]'));
      const token = {};
      activeQueue = token;
      let idx = 0;
      const next = () => {
        if (activeQueue !== token || idx >= list.length) return;
        const el = list[idx++];
        el.onended = () => setTimeout(next, 260);
        el.play().catch(() => {});
      };
      next();
    });
  });
</script>
</body>
</html>`;
}

async function main() {
  const args = process.argv.slice(2);
  const keysArg = args.find((a) => a.startsWith('--keys='));
  const outArg = args.find((a) => a.startsWith('--out='));
  const selectedKeys = keysArg
    ? new Set(keysArg.slice('--keys='.length).split(',').map((k) => k.trim().toUpperCase()).filter(Boolean))
    : null;
  const outPath = outArg ? outArg.slice('--out='.length).trim() : ARTIFACT_PATH;
  const activeVoices = selectedKeys ? VOICES.filter((v) => selectedKeys.has(v.key)) : VOICES;
  if (!activeVoices.length) {
    throw new Error('No matching voice keys found.');
  }

  await fs.mkdir(TMP_DIR, { recursive: true });
  let saved = {};
  try {
    saved = JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
  } catch {
    saved = {};
  }

  const results = [];
  for (const spec of activeVoices) {
    let record = saved[spec.key];
    if (!record?.id) {
      console.log(`Creating Voice ${spec.key} (${spec.displayName})...`);
      record = await createVoice(spec);
      saved[spec.key] = record;
      await fs.writeFile(STATE_PATH, JSON.stringify(saved, null, 2));
      console.log(`  Created Voice ${spec.key}: id=${record.id}`);
    } else {
      console.log(`Reusing Voice ${spec.key}: id=${record.id}`);
    }

    const clips = [];
    for (const line of LINES) {
      const wavPath = path.join(TMP_DIR, `${spec.key}-${line.id}.wav`);
      const mp3Path = path.join(TMP_DIR, `${spec.key}-${line.id}.mp3`);
      console.log(`  Synthesizing ${spec.key}/${line.id}...`);
      const rawBuf = await synthesizeLine(record.id, line);
      const mp3B64 = await wavToCleanMp3(rawBuf, wavPath, mp3Path);
      clips.push({ ...line, mp3B64 });
    }
    results.push({ ...record, clips });
  }

  await fs.writeFile(outPath, buildHtml(results), 'utf8');
  console.log(`Wrote audition player artifact: ${outPath}`);
  console.log(`Done! Saved ${Object.keys(saved).length} total voice IDs to ${STATE_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
