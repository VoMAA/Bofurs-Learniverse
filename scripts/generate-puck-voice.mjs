#!/usr/bin/env node
/**
 * Bofur's Learniverse — Single-Model Voice E Batch Generator (Cached WAV + ASR-DP)
 *
 * Synthesizes 100% of audio using ONLY Google's flagship `gemini-3.8-flash-tts`
 * model and persistent Voice Design ID (default: Voice E — "Bofur Peppy Explorer
 * (Lively Male Pup)"). Zero voice model mixing!
 *
 * To fit comfortably inside Tier 1's 100 RPD cap:
 *   - Packs clips into `<long pause>` batches (32 multi-word / 26 short max)
 *   - Caches every raw batch WAV before splitting (never wastes paid audio!)
 *   - Guards against runaway duration artifacts (e.g. 300s silence hallucinations)
 *   - Pass 1: fast unambiguous silence split (`-36/-34/-38/-32 dB`)
 *   - Pass 2: `gemini-3.5-flash-lite` verbatim transcript-DP alignment (0 TTS quota!)
 *   - Up to 2 straggler cleanup passes for any missed/partial clips
 *   - Gentle `-45dB` trim (`0.045s` lead / `0.07s` tail) + `-16 LUFS` + `40 kbps` MP3
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'audio', 'bofur');
const STATE_PATH = path.join(__dirname, '.bofur-voice-auditions.json');
const MANIFEST_PATH = path.join(__dirname, '.bofur-voice-e-manifest.json');
const TMP_DIR = '/tmp/bofur-voice-e-build';
const WAV_CACHE_DIR = path.join(TMP_DIR, 'wavs');

const MODEL = 'gemini-3.8-flash-tts';
const ASR_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_VOICE_KEY = 'E';
const DEFAULT_VOICE_ID = 'voice_eeazq2ac1vy4';
const MIN_GAP_MS = 6300; // Strict 10-RPM pacing (~9.5 RPM)

const API_KEY = (process.env.GEMINI_TTS_API_KEY || '').trim();
if (!API_KEY) {
  console.error('Missing GEMINI_TTS_API_KEY in environment.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function formatForTts(spoken) {
  return String(spoken)
    .replace(/\bBofur([’']s)\b/gi, 'Bo-fur$1')
    .replace(/\bBofur\b/gi, 'Bo-fur')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sha1(input) {
  return crypto.createHash('sha1').update(input).digest('hex');
}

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

function parseRetrySec(errText) {
  try {
    const obj = JSON.parse(errText);
    for (const d of obj?.error?.details || []) {
      if (d.retryDelay) {
        const m = String(d.retryDelay).match(/([\d.]+)/);
        if (m) return Math.ceil(parseFloat(m[1]));
      }
    }
  } catch {
    // ignore parse failures
  }
  const m = errText.match(/retry[^\d]*(\d+(?:\.\d+)?)s/i);
  return m ? Math.ceil(parseFloat(m[1])) : 0;
}

function isHardDailyQuota(errText, retrySec) {
  return /PerDay|per.?day|daily|requests per day|limit:\s*0/i.test(errText) || retrySec > 180;
}

let lastCallAt = 0;
let apiCalls = 0;

async function synthesizeBatch(voiceId, batch, label) {
  const content = batch.map((task, i) => ({
    type: 'text',
    text:
      i < batch.length - 1
        ? `${task.ttsText} <long pause> <long pause> <long pause> <long pause>`
        : task.ttsText,
    annotations: [{ type: 'speech_metadata', style: task.style }],
  }));

  for (let attempt = 1; attempt <= 8; attempt++) {
    const waitMs = lastCallAt + MIN_GAP_MS - Date.now();
    if (waitMs > 0) await sleep(waitMs);
    lastCallAt = Date.now();
    apiCalls += 1;

    let resp;
    try {
      resp = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          input: [{ type: 'user_input', content }],
          response_format: { type: 'audio' },
          generation_config: { speech_config: [{ voice: voiceId }] },
        }),
        signal: AbortSignal.timeout(120000),
      });
    } catch (err) {
      const backoff = Math.min(20000, 2000 * Math.pow(1.6, attempt - 1)) + Math.floor(Math.random() * 500);
      console.warn(`  [net-retry ${attempt}] batch ${label}: ${err.message} -> ${Math.round(backoff / 1000)}s`);
      await sleep(backoff);
      continue;
    }

    if (resp.status === 429) {
      const errText = await resp.text();
      const retrySec = parseRetrySec(errText);
      if (isHardDailyQuota(errText, retrySec)) {
        throw new Error(`DAILY_QUOTA_EXCEEDED(${label}, HTTP 429, retry=${retrySec}s): ${errText.slice(0, 300)}`);
      }
      const pauseSec = Math.max(10, Math.min(68, retrySec > 0 ? retrySec + 2 : Math.round(10 * Math.pow(1.5, attempt - 1))));
      console.warn(`  [429-RPM ${attempt}] batch ${label}: sleeping ${pauseSec}s...`);
      await sleep(pauseSec * 1000);
      continue;
    }

    if (resp.status >= 500) {
      const errText = await resp.text();
      const backoff = Math.min(25000, 3000 * Math.pow(1.6, attempt - 1)) + Math.floor(Math.random() * 500);
      console.warn(`  [${resp.status}-retry ${attempt}] batch ${label}: ${errText.slice(0, 160)} -> ${Math.round(backoff / 1000)}s`);
      await sleep(backoff);
      continue;
    }

    const text = await resp.text();
    if (!resp.ok) {
      throw new Error(`TTS_HTTP_${resp.status}(${label}): ${text.slice(0, 350)}`);
    }

    const data = JSON.parse(text);
    const audioObj = extractAudioFromInteraction(data);
    if (!audioObj) {
      console.warn(`  [no-audio retry ${attempt}] batch ${label}: keys=${Object.keys(data).join(',')}`);
      await sleep(2500 * attempt);
      continue;
    }
    return Buffer.from(audioObj.data, 'base64');
  }
  throw new Error(`EXHAUSTED_RETRIES(batch ${label})`);
}

async function probeDuration(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-hide_banner',
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  const dur = parseFloat(stdout.trim());
  return Number.isFinite(dur) ? dur : 0;
}

async function detectSilences(wavPath, minDur, noiseDb = -36) {
  const { stderr } = await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-i', wavPath,
    '-af', `silencedetect=noise=${noiseDb}dB:d=${minDur}`,
    '-f', 'null',
    '-',
  ]);
  const out = [];
  let curStart = null;
  for (const line of stderr.split('\n')) {
    const sm = line.match(/silence_start:\s*([\d.]+)/);
    if (sm) curStart = parseFloat(sm[1]);
    const em = line.match(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/);
    if (em) {
      const end = parseFloat(em[1]);
      const dur = parseFloat(em[2]);
      out.push({ start: curStart ?? Math.max(0, end - dur), end, dur });
      curStart = null;
    }
  }
  return out;
}

function buildAndValidateSegments(chosenSils, total, batch) {
  const ordered = [...chosenSils].sort((a, b) => a.start - b.start);
  if (ordered.length !== batch.length - 1) return null;

  const segs = [];
  let sliceCursor = 0;
  let speechStart = 0;

  for (let i = 0; i < batch.length; i++) {
    const sil = i < ordered.length ? ordered[i] : null;
    const sliceEnd = sil ? (sil.start + sil.end) / 2 : total;
    const speechEnd = sil ? sil.start : total;
    const speechDur = speechEnd - speechStart;

    const words = batch[i].wordCount;
    const minSpeech = words <= 1 ? 0.14 : Math.max(0.28, words * 0.12);
    const maxSpeech = Math.max(4.8, words * 1.15 + 2.8);

    if (speechDur < minSpeech || speechDur > maxSpeech) {
      return {
        ok: false,
        reason: `clip[${i}] ${batch[i].id} speechDur=${speechDur.toFixed(2)}s outside [${minSpeech.toFixed(2)}, ${maxSpeech.toFixed(2)}]`,
      };
    }

    segs.push({ start: sliceCursor, end: sliceEnd, speechDur });
    if (sil) {
      sliceCursor = sliceEnd;
      speechStart = sil.end;
    }
  }

  return { ok: true, segs };
}

const DIGIT_WORDS = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four',
  '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine',
  '10': 'ten', '11': 'eleven', '12': 'twelve', '13': 'thirteen', '14': 'fourteen',
  '15': 'fifteen', '16': 'sixteen', '17': 'seventeen', '18': 'eighteen', '19': 'nineteen',
  '20': 'twenty',
};

const LETTER_ALIAS_GROUPS = [
  ['a', 'ay', 'eh'], ['c', 'see', 'sea'], ['d', 'dee'], ['e', 'ee'],
  ['g', 'gee'], ['k', 'kay'], ['l', 'el'], ['m', 'em'], ['o', 'oh'],
  ['p', 'pee'], ['q', 'cue', 'queue'], ['s', 'es', 'ess'], ['t', 'tee', 'tea'],
  ['u', 'you'], ['v', 'vee'], ['w', 'doubleu'], ['x', 'ex'], ['y', 'why'], ['z', 'zee'],
];
const PHONEME_ALIAS_GROUPS = [
  ['buh', 'ba', 'bah', 'b'], ['kuh', 'ka', 'kah', 'c', 'k'], ['duh', 'da', 'dah', 'd'],
  ['fff', 'f', 'ff', 'eff'], ['guh', 'ga', 'gah', 'g'], ['ih', 'i', 'e', 'eh'],
  ['juh', 'ja', 'jah', 'j'], ['lll', 'l', 'll', 'el'], ['mmm', 'm', 'mm', 'em', 'hmm'],
  ['nnn', 'n', 'nn', 'en'], ['puh', 'pa', 'pah', 'p'], ['kwuh', 'kwa', 'qua', 'q'],
  ['rrr', 'r', 'rr', 'er'], ['sss', 's', 'ss', 'es'], ['tuh', 'ta', 'tah', 't'],
  ['uh', 'u', 'ah'], ['vvv', 'v', 'vv', 'vee'], ['wuh', 'wa', 'wah', 'w'],
  ['ks', 'x', 'ex', 'cks'],
];
const LETTER_ALIAS_MAP = new Map();
for (const g of LETTER_ALIAS_GROUPS) for (const w of g) LETTER_ALIAS_MAP.set(w, new Set(g));
const PHONEME_ALIAS_MAP = new Map();
for (const g of PHONEME_ALIAS_GROUPS) for (const w of g) PHONEME_ALIAS_MAP.set(w, new Set(g));

function normWords(s) {
  return String(s)
    .toLowerCase()
    .replace(/\bcolour(s|ed|ing)?\b/g, 'color$1')
    .replace(/\bcosy\b/g, 'cozy')
    .replace(/\bgrey\b/g, 'gray')
    .replace(/\b(boe[-\s]?fur|bowe[-\s]?fur|bow[-\s]?fur|boh[-\s]?fur|bo[-\s]?fur|bowfer|bover|boofer|boffer|buffer|bofer|bofor|bopher|beaufort|gopher|bofur)(['’]?s)?\b/g, (_, _n, poss) => (poss ? 'bofurs' : 'bofur'))
    .replace(/\bzee\b/g, 'z')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => DIGIT_WORDS[w] ?? w);
}

function tokenMatch(a, b, mode) {
  if (a === b) return true;
  if (mode === 'letter') {
    const s = LETTER_ALIAS_MAP.get(b);
    return Boolean(s && s.has(a));
  }
  if (mode === 'phoneme') {
    const s = PHONEME_ALIAS_MAP.get(b);
    return Boolean(s && s.has(a));
  }
  return false;
}

function wordOverlapScore(aWords, bWords, mode = 'normal') {
  if (!aWords.length || !bWords.length) return 0;
  const m = aWords.length;
  const n = bWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        tokenMatch(aWords[i - 1], bWords[j - 1], mode)
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return (2 * dp[m][n]) / (m + n);
}

async function alignWithGeminiFlash(wavPath, batch, label) {
  const total = await probeDuration(wavPath);
  const allSils = (await detectSilences(wavPath, 0.28, -36)).filter(
    (s) => s.start > 0.08 && s.end < total - 0.08,
  );
  const chunks = [];
  let cStart = 0;
  let prevSil = null;
  for (let i = 0; i <= allSils.length; i++) {
    const nextSil = i < allSils.length ? allSils[i] : null;
    const cEnd = nextSil ? nextSil.start : total;
    if (cEnd - cStart > 0.06) {
      chunks.push({
        idx: chunks.length,
        start: +cStart.toFixed(3),
        end: +cEnd.toFixed(3),
        sliceStart: prevSil ? +((prevSil.start + prevSil.end) / 2).toFixed(3) : 0,
        sliceEnd: nextSil ? +((nextSil.start + nextSil.end) / 2).toFixed(3) : +total.toFixed(3),
      });
    }
    if (nextSil) {
      prevSil = nextSil;
      cStart = nextSil.end;
    }
  }
  if (chunks.length < batch.length) return null;

  const chunkB64s = new Array(chunks.length);
  for (let i = 0; i < chunks.length; i += 8) {
    await Promise.all(
      chunks.slice(i, i + 8).map(async (ch) => {
        const fp = path.join(TMP_DIR, `ch_${label}_${ch.idx}.mp3`);
        await execFileAsync('ffmpeg', [
          '-hide_banner', '-loglevel', 'error', '-y', '-i', wavPath,
          '-ss', ch.sliceStart.toFixed(3), '-to', ch.sliceEnd.toFixed(3),
          '-ar', '16000', '-ac', '1', '-b:a', '24k', fp,
        ]);
        chunkB64s[ch.idx] = (await fs.readFile(fp)).toString('base64');
        await fs.unlink(fp).catch(() => {});
      }),
    );
  }

  console.log(`  [align] batch ${label}: ${chunks.length} chunks (${total.toFixed(1)}s)`);
  const texts = new Array(chunks.length).fill('');
  const hasLetterOrPhoneme = batch.some((c) => c.id.startsWith('ltr-') || c.id.startsWith('ph-snd-'));
  const asrPrompt = hasLetterOrPhoneme
    ? 'Transcribe this single short audio clip verbatim (may be a single English letter name or phonics sound like buh, fff, sss, kwuh). Return ONLY the spoken words or sound, or empty string if silent.'
    : 'Transcribe this single short audio clip verbatim. Return ONLY the spoken words, or empty string if silent.';
  let cursor = 0;
  async function transcribeWorker() {
    while (cursor < chunks.length) {
      const idx = cursor++;
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${ASR_MODEL}:generateContent`,
            {
              method: 'POST',
              headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    role: 'user',
                    parts: [
                      { inlineData: { mimeType: 'audio/mp3', data: chunkB64s[idx] } },
                      { text: asrPrompt },
                    ],
                  },
                ],
                generationConfig: { temperature: 0 },
              }),
              signal: AbortSignal.timeout(25000),
            },
          );
          if (resp.status === 503 || resp.status === 429) {
            await sleep(2500 * (attempt + 1));
            continue;
          }
          if (!resp.ok) break;
          const json = await resp.json();
          texts[idx] = (json.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          break;
        } catch {
          await sleep(1500 * (attempt + 1));
        }
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, () => transcribeWorker()));

  const M = chunks.length;
  const N = batch.length;
  const lineW = batch.map((c) => normWords(c.spoken));
  const lineModes = batch.map((c) => (c.id.startsWith('ltr-') ? 'letter' : c.id.startsWith('ph-snd-') ? 'phoneme' : 'normal'));
  const chunkW = texts.map((t) => normWords(t));
  const NEG = -1e9;
  const dp = Array.from({ length: N + 1 }, () => new Float64Array(M + 1).fill(NEG));
  const back = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(null));
  dp[0][0] = 0;

  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= M; j++) {
      if (dp[i][j] <= NEG / 2) continue;
      if (j < M) {
        const pen = chunkW[j].length === 0 ? -0.01 : -0.35;
        if (dp[i][j] + pen > dp[i][j + 1]) {
          dp[i][j + 1] = dp[i][j] + pen;
          back[i][j + 1] = { type: 'skipChunk', pi: i, pj: j };
        }
      }
      if (i < N && dp[i][j] - 0.5 > dp[i + 1][j]) {
        dp[i + 1][j] = dp[i][j] - 0.5;
        back[i + 1][j] = { type: 'skipLine', pi: i, pj: j };
      }
      if (i < N && j < M) {
        const maxLen = Math.min(12, M - j);
        let merged = [];
        const expWords = lineW[i];
        const mode = lineModes[i];
        for (let len = 1; len <= maxLen; len++) {
          merged = merged.concat(chunkW[j + len - 1]);
          const sc = wordOverlapScore(merged, expWords, mode);
          const firstOk =
            expWords.length === 0 ||
            (merged.length > 0 && tokenMatch(merged[0], expWords[0], mode));
          const lastOk =
            expWords.length === 0 ||
            (merged.length > 0 && tokenMatch(merged[merged.length - 1], expWords[expWords.length - 1], mode));
          const boundaryAdj =
            expWords.length >= 2 ? (firstOk ? 0 : -0.35) + (lastOk ? 0 : -0.35) : 0;
          const dpScore = sc + boundaryAdj;
          if (sc >= 0.4 && dp[i][j] + dpScore > dp[i + 1][j + len]) {
            dp[i + 1][j + len] = dp[i][j] + dpScore;
            back[i + 1][j + len] = {
              type: 'match',
              pi: i,
              pj: j,
              startChunk: j,
              endChunk: j + len - 1,
              score: sc,
              firstOk,
              lastOk,
            };
          }
        }
      }
    }
  }

  const segs = new Array(N).fill(null);
  let matched = 0;
  let ci = N;
  let cj = M;
  while (ci > 0 || cj > 0) {
    const b = back[ci][cj];
    if (!b) break;
    const expLen = lineW[b.pi]?.length || 0;
    const endpointsPass = expLen < 3 || (b.firstOk && b.lastOk);
    const minAccept = expLen >= 3 ? 0.78 : 0.68;
    if (b.type === 'match' && b.score >= minAccept && endpointsPass) {
      segs[b.pi] = {
        start: chunks[b.startChunk].sliceStart,
        end: chunks[b.endChunk].sliceEnd,
      };
      matched++;
    }
    ci = b.pi;
    cj = b.pj;
  }

  if (matched === 0) return null;
  return {
    segs,
    matched,
    partial: matched < N,
    info: `aligned-dp (${matched}/${N} verified from ${M} chunks, total=${total.toFixed(1)}s)`,
  };
}

async function findSplitPoints(wavPath, batch, label) {
  const total = await probeDuration(wavPath);
  if (batch.length === 1) return { segs: [{ start: 0, end: total }], matched: 1, partial: false, info: 'single' };

  const need = batch.length - 1;
  let lastFail = '';

  // Pass 1: fast unambiguous silence separation
  for (const noiseDb of [-36, -34, -38, -32]) {
    const allSils = (await detectSilences(wavPath, 0.22, noiseDb))
      .filter((s) => s.start > 0.08 && s.end < total - 0.08)
      .sort((a, b) => b.dur - a.dur);

    if (allSils.length < need) {
      lastFail = `found=${allSils.length} < need=${need} @${noiseDb}dB`;
      continue;
    }

    const top = allSils.slice(0, need);
    const minSep = top[need - 1].dur;
    const maxIntra = allSils[need]?.dur ?? 0;

    const cleanlySeparated =
      minSep >= 0.55 &&
      (maxIntra === 0 || (minSep >= maxIntra * 1.3 && minSep - maxIntra >= 0.15));

    if (!cleanlySeparated) {
      lastFail = `ambiguous @${noiseDb}dB: minSep=${minSep.toFixed(2)}s maxIntra=${maxIntra.toFixed(2)}s`;
      continue;
    }

    const res = buildAndValidateSegments(top, total, batch);
    if (res?.ok) {
      return {
        segs: res.segs,
        matched: batch.length,
        partial: false,
        info: `sep>=${minSep.toFixed(2)}s intra<=${maxIntra.toFixed(2)}s @${noiseDb}dB total=${total.toFixed(1)}s`,
      };
    }
    lastFail = res?.reason || 'validation failed';
  }

  // Pass 2: transcript-DP alignment via gemini-3.5-flash-lite (0 TTS quota!)
  try {
    const aligned = await alignWithGeminiFlash(wavPath, batch, label);
    if (aligned) return aligned;
  } catch (err) {
    lastFail += `; align-err=${err.message}`;
  }

  console.warn(`  [split-hold] batch ${label} need=${need} total=${total.toFixed(1)}s (${lastFail}) — WAV cached at ${wavPath}`);
  return null;
}

async function masterSliceToMp3(srcWav, mp3Path, minDur, startSec = null, endSec = null) {
  const tmpMp3 = `${mp3Path}.tmp.mp3`;
  // Avoid FFmpeg 6.x `start_silence` + `areverse` deadlock; use explicit adelay/apad padding instead
  const af = [
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB',
    'areverse',
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB',
    'areverse',
    'adelay=45|45',
    'apad=pad_dur=0.07',
    'loudnorm=I=-16:TP=-1.5:LRA=11',
  ].join(',');

  const ffArgs = ['-y', '-loglevel', 'error'];
  if (startSec !== null && endSec !== null) {
    ffArgs.push('-ss', startSec.toFixed(3), '-to', endSec.toFixed(3));
  }
  ffArgs.push('-i', srcWav, '-af', af, '-ar', '24000', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '40k', tmpMp3);

  await execFileAsync('ffmpeg', ffArgs, { timeout: 25000 });
  const st = await fs.stat(tmpMp3);
  const dur = await probeDuration(tmpMp3);
  if (st.size < 600 || dur < minDur) {
    await fs.unlink(tmpMp3).catch(() => {});
    throw new Error(`INVALID_MP3(size=${st.size}, dur=${dur.toFixed(2)}s, min=${minDur}s)`);
  }
  await fs.rename(tmpMp3, mp3Path);
  return { size: st.size, dur };
}

function batchHash(batch) {
  return sha1(batch.map((c) => `${c.id}:${c.ttsText}`).join('\n')).slice(0, 10);
}

function packBatches(pending, maxOtherClips = 16, maxOtherSec = 95, maxLetterOrPhoneme = 10) {
  const letters = pending.filter((t) => t.id.startsWith('ltr-'));
  const phonemes = pending.filter((t) => t.id.startsWith('ph-snd-'));
  const others = pending.filter((t) => !t.id.startsWith('ltr-') && !t.id.startsWith('ph-snd-'));

  const pack = (list, maxClips, maxEstSec) => {
    const out = [];
    let cur = [];
    let est = 0;
    for (const t of list) {
      const clipEst = t.wordCount / 2.6 + 2.0;
      if (cur.length > 0 && (cur.length >= maxClips || est + clipEst > maxEstSec)) {
        out.push(cur);
        cur = [];
        est = 0;
      }
      cur.push(t);
      est += clipEst;
    }
    if (cur.length) out.push(cur);
    return out;
  };

  return [
    ...pack(others, maxOtherClips, maxOtherSec),
    ...pack(letters, maxLetterOrPhoneme, 55),
    ...pack(phonemes, maxLetterOrPhoneme, 55),
  ];
}

async function loadManifest() {
  try {
    return JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    return {};
  }
}

async function saveManifestAtomic(manifest) {
  const tmp = `${MANIFEST_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(manifest), 'utf8');
  await fs.rename(tmp, MANIFEST_PATH);
}

async function main() {
  const args = process.argv.slice(2);
  const voiceKey = (args.find((a) => a.startsWith('--voice='))?.slice('--voice='.length) || DEFAULT_VOICE_KEY)
    .trim()
    .toUpperCase();
  const limitArg = Number(args.find((a) => a.startsWith('--limit='))?.slice('--limit='.length) || 0);
  const maxBatchesArg = Number(args.find((a) => a.startsWith('--max-batches='))?.slice('--max-batches='.length) || 0);

  let voiceId = DEFAULT_VOICE_ID;
  let displayName = 'Bofur Peppy Explorer (Lively Male Pup)';
  try {
    const saved = JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
    if (saved?.[voiceKey]?.id) {
      voiceId = saved[voiceKey].id;
      displayName = saved[voiceKey].displayName || displayName;
    }
  } catch {
    // use fallback Voice E ID
  }

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(WAV_CACHE_DIR, { recursive: true });

  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  let clips;
  try {
    const mod = await server.ssrLoadModule('/src/data/puckCatalog.ts');
    clips = mod.PUCK_CLIPS;
  } finally {
    await server.close();
  }

  const manifest = await loadManifest();

  const canonicalByKey = new Map();
  const uniqueTasks = [];
  const copies = [];
  const validIds = new Set();

  for (const c of clips) {
    validIds.add(c.id);
    const ttsText = formatForTts(c.spoken);
    const hash = sha1(`${voiceId}|${MODEL}|${ttsText}|${c.style}`);
    const dedupeKey = `${ttsText}|||${c.style}`;
    const wordCount = ttsText.split(/\s+/).filter(Boolean).length;
    const minDur = wordCount <= 1 ? 0.22 : 0.5;

    if (canonicalByKey.has(dedupeKey)) {
      copies.push({ fromId: canonicalByKey.get(dedupeKey), toId: c.id, hash });
    } else {
      canonicalByKey.set(dedupeKey, c.id);
      uniqueTasks.push({ id: c.id, spoken: c.spoken, ttsText, style: c.style, hash, wordCount, minDur });
    }
  }

  const getPending = async () => {
    const out = [];
    for (const t of uniqueTasks) {
      const mp3Path = path.join(OUT_DIR, `${t.id}.mp3`);
      const entry = manifest[t.id];
      let ready = false;
      if (entry && entry.voiceId === voiceId && entry.model === MODEL && entry.hash === t.hash) {
        try {
          const st = await fs.stat(mp3Path);
          if (st.size >= 600) ready = true;
        } catch {
          ready = false;
        }
      }
      if (!ready) out.push(t);
    }
    return out;
  };

  const startedAt = Date.now();
  let lowMatchStreak = 0;

  const runBatch = async (batch, label) => {
    const wavPath = path.join(WAV_CACHE_DIR, `cache_${label}_${batchHash(batch)}.wav`);
    let hasCached = false;
    try {
      const st = await fs.stat(wavPath);
      if (st.size > 4000) hasCached = true;
    } catch {
      hasCached = false;
    }

    if (!hasCached) {
      const maxValidSec = batch.length * 10 + 45;
      for (let synthTry = 1; synthTry <= 2; synthTry++) {
        const rawBuf = await synthesizeBatch(voiceId, batch, synthTry === 1 ? label : `${label}r`);
        const isRiff = rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
        await fs.writeFile(wavPath, isRiff ? rawBuf : wrapPcmToWav(rawBuf, 24000, 1, 16));
        const dur = await probeDuration(wavPath);
        if (dur <= maxValidSec) break;
        console.warn(`  [runaway-retry ${synthTry}] batch ${label} dur=${dur.toFixed(1)}s > ${maxValidSec}s, discarding artifact`);
        await fs.unlink(wavPath).catch(() => {});
        if (synthTry === 2) return { encoded: 0, partial: true };
      }
    }

    const split = await findSplitPoints(wavPath, batch, label);
    if (!split) {
      lowMatchStreak += 1;
      if (lowMatchStreak >= 3) {
        throw new Error(`LOW_MATCH_STREAK: 3 consecutive batches failed splitting/alignment (last=${label})`);
      }
      return { encoded: 0, partial: true };
    }

    const ratio = split.matched / batch.length;
    if (ratio < 0.7 && batch.length >= 8) {
      lowMatchStreak += 1;
      if (lowMatchStreak >= 3) {
        throw new Error(`LOW_MATCH_STREAK: 3 consecutive batches matched <70% (last=${label}: ${split.matched}/${batch.length})`);
      }
    } else if (batch.length >= 8) {
      lowMatchStreak = 0;
    }

    let encoded = 0;
    for (let i = 0; i < batch.length; i += 6) {
      await Promise.all(
        batch.slice(i, i + 6).map(async (t, offset) => {
          const idx = i + offset;
          const seg = split.segs[idx];
          if (!seg) return;
          const mp3Path = path.join(OUT_DIR, `${t.id}.mp3`);
          try {
            await masterSliceToMp3(wavPath, mp3Path, t.minDur, seg.start, seg.end);
            manifest[t.id] = { voiceId, model: MODEL, hash: t.hash };
            encoded += 1;
          } catch (err) {
            console.warn(`  [slice-skip] ${t.id}: ${err.message}`);
          }
        }),
      );
    }

    await saveManifestAtomic(manifest);
    const allDone = encoded === batch.length;
    if (allDone) await fs.unlink(wavPath).catch(() => {});

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    const tag = hasCached ? 'CACHED' : `calls=${apiCalls}`;
    console.log(`  OK  [${label}] ${encoded}/${batch.length} clips · ${split.info} · ${elapsedSec}s · ${tag}`);
    return { encoded, partial: !allDone };
  };

  let pending = await getPending();
  pending.sort((a, b) => Number(/bofur/i.test(b.spoken)) - Number(/bofur/i.test(a.spoken)));
  const toRun = limitArg > 0 ? pending.slice(0, limitArg) : pending;
  const mainBatches = packBatches(toRun);
  console.log(
    `Voice ${voiceKey} (${displayName}) · model=${MODEL} · aligner=${ASR_MODEL}\n` +
      `Catalog: ${clips.length} total (${uniqueTasks.length} unique, ${copies.length} exact dupes, ` +
      `${uniqueTasks.length - pending.length} already synced, ${pending.length} pending).\n` +
      `Planned ${mainBatches.length} main batches for ${toRun.length} clips -> sizes: [${mainBatches.map((b) => b.length).join(', ')}]`,
  );

  const batchesToRun = maxBatchesArg > 0 ? mainBatches.slice(0, maxBatchesArg) : mainBatches;
  for (let i = 0; i < batchesToRun.length; i++) {
    await runBatch(batchesToRun[i], `M${String(i + 1).padStart(2, '0')}`);
  }

  const isPartialCap = limitArg > 0 || maxBatchesArg > 0;

  // Up to 3 automatic straggler cleanup passes (only when running full pack)
  if (!isPartialCap) {
    for (let pass = 1; pass <= 3; pass++) {
      lowMatchStreak = 0;
      pending = await getPending();
      if (!pending.length) break;
      const cleanupBatches =
        pending.length <= 6
          ? pending.map((t) => [t])
          : packBatches(pending, 10, 65, 8);
      console.log(`\nCleanup pass ${pass}: ${pending.length} remaining -> ${cleanupBatches.length} batches [${cleanupBatches.map((b) => b.length).join(', ')}]`);
      for (let i = 0; i < cleanupBatches.length; i++) {
        await runBatch(cleanupBatches[i], `C${pass}_${String(i + 1).padStart(2, '0')}`);
      }
    }
  }

  // Copy exact duplicates from canonical mastered files
  let copiedCount = 0;
  for (const cp of copies) {
    const src = path.join(OUT_DIR, `${cp.fromId}.mp3`);
    const dst = path.join(OUT_DIR, `${cp.toId}.mp3`);
    try {
      const st = await fs.stat(src);
      if (st.size >= 600) {
        await fs.copyFile(src, dst);
        manifest[cp.toId] = { voiceId, model: MODEL, hash: cp.hash };
        copiedCount += 1;
      }
    } catch {
      // ignore
    }
  }
  await saveManifestAtomic(manifest);

  const remaining = await getPending();

  // Clean up orphan MP3s when full pack succeeds
  let removedOrphans = 0;
  if (!isPartialCap && remaining.length === 0) {
    const files = await fs.readdir(OUT_DIR);
    for (const f of files) {
      if (!f.endsWith('.mp3')) continue;
      const id = f.slice(0, -4);
      if (!validIds.has(id)) {
        await fs.unlink(path.join(OUT_DIR, f));
        removedOrphans += 1;
      }
    }
  }

  const elapsedMin = ((Date.now() - startedAt) / 60000).toFixed(2);
  console.log(
    `\nDONE in ${elapsedMin}m · apiCalls=${apiCalls} · copiedDupes=${copiedCount} · ` +
      `removedOrphans=${removedOrphans} · remainingUnique=${remaining.length}`,
  );
  if (remaining.length > 0 && !isPartialCap) {
    console.error(`Remaining clips (${remaining.length}): ${remaining.slice(0, 20).map((t) => t.id).join(', ')}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('FATAL:', err.message || err);
  process.exit(1);
});
