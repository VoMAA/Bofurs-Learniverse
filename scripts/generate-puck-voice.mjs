#!/usr/bin/env node
/**
 * Bofur's Learniverse — Offline Google Flow "Puck" Voice Pack Generator
 *
 * Synthesizes every clip in `src/data/puckCatalog.ts` using Google's official
 * Gemini TTS models (`voice: "Puck"`), packed into quota-efficient duration-bounded
 * mega-batches, cached raw WAVs on disk (never re-fetching audio on split tweaks!),
 * speech-only duration validation, -16 LUFS mastering, and crisp 32 kbps mono MP3s
 * into `public/assets/audio/bofur/<id>.mp3`.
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
const TMP_DIR = '/tmp/bofur-puck-build';

const API_KEY = (process.env.GEMINI_TTS_API_KEY || process.env.GEMINI_API_KEY || '').trim();
if (!API_KEY) {
  console.error('Missing GEMINI_TTS_API_KEY (or GEMINI_API_KEY) in environment.');
  process.exit(1);
}

/** Waterfall across official Free-Tier Google TTS models supporting voice "Puck" */
const MODEL_POOL = [
  { id: 'gemini-3.8-flash-lite-tts', kind: 'interactions', minGapMs: 22000 },
  { id: 'gemini-2.5-flash-preview-tts', kind: 'generateContent25', minGapMs: 22000 },
  { id: 'gemini-3.1-flash-tts-preview', kind: 'generateContent31', minGapMs: 22000 },
  { id: 'gemini-3.8-flash-tts', kind: 'interactions', minGapMs: 22000 },
];

let activeModelIdx = 0;
let lastCallAt = 0;
let apiCalls = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fileReady(fp) {
  try {
    const st = await fs.stat(fp);
    return st.size >= 500;
  } catch {
    return false;
  }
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

function parse429Info(errText) {
  let quotaIds = [];
  let retrySec = 0;
  let msg = errText.replace(/\s+/g, ' ').slice(0, 200);
  try {
    const obj = JSON.parse(errText);
    if (obj?.error?.message) msg = obj.error.message.replace(/\s+/g, ' ').slice(0, 200);
    for (const d of obj?.error?.details || []) {
      for (const v of d.violations || []) {
        if (v.quotaId) quotaIds.push(v.quotaId);
        if (v.quotaMetric) quotaIds.push(v.quotaMetric);
      }
      if (d.retryDelay) {
        const m = String(d.retryDelay).match(/([\d.]+)/);
        if (m) retrySec = Math.max(retrySec, Math.ceil(parseFloat(m[1])));
      }
    }
  } catch {
    // plain text fallback
  }
  if (!retrySec) {
    const m = errText.match(/retry[^\d]*(\d+(?:\.\d+)?)s/i);
    if (m) retrySec = Math.ceil(parseFloat(m[1]));
  }
  const combined = `${quotaIds.join(' ')} ${errText}`;
  const isDaily =
    /PerDay|per.?day|daily|rpd|limit:\s*0|requests per day/i.test(combined) || retrySec > 120;
  const isRpm = /PerMinute|per.?minute|rpm/i.test(combined) && !isDaily;
  return { quotaIds: [...new Set(quotaIds)], retrySec, isDaily, isRpm, msg };
}

async function callGeminiTts(batch) {
  let rpmHits = 0;
  for (let attempt = 0; attempt < 15; attempt++) {
    const cfg = MODEL_POOL[activeModelIdx];
    const wait = lastCallAt + cfg.minGapMs - Date.now();
    if (wait > 0) await sleep(wait);

    lastCallAt = Date.now();
    apiCalls += 1;

    let resp;
    if (cfg.kind === 'interactions') {
      const content = batch.map((clip, i) => ({
        type: 'text',
        text:
          i < batch.length - 1
            ? `${clip.spoken} <long pause> <long pause> <long pause> <long pause>`
            : clip.spoken,
        annotations: [{ type: 'speech_metadata', style: clip.style }],
      }));
      resp = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: cfg.id,
          input: [{ type: 'user_input', content }],
          response_format: { type: 'audio' },
          generation_config: { speech_config: [{ voice: 'Puck' }] },
        }),
      });
    } else {
      const sep = cfg.kind === 'generateContent31' ? '\n\n[long pause]\n\n' : '\n\n... ...\n\n';
      const formatLine = (s) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
      const joined = batch.map((clip) => formatLine(clip.spoken)).join(sep);
      const prompt =
        cfg.kind === 'generateContent31'
          ? `Speak each line below as Bofur, a warm, upbeat, playful, cheerful storybook puppy talking clearly to a 4-year-old child. ` +
            `Observe every [long pause] cleanly as a full 2-second silent pause between lines, and speak every word verbatim without skipping or adding any words:\n\n${joined}`
          : `Speak each line below as Bofur, a warm, upbeat, playful, cheerful storybook puppy talking clearly to a 4-year-old child. ` +
            `Leave a crisp, completely silent 2-second pause at every "... ..." break between lines, and speak every line verbatim without skipping or adding any words:\n\n${joined}`;

      resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${cfg.id}:generateContent`,
        {
          method: 'POST',
          headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
              },
            },
          }),
        },
      );
    }

    if (resp.status === 429 || resp.status === 404) {
      const errText = await resp.text();
      const info = parse429Info(errText);
      const qSummary = info.quotaIds.length ? info.quotaIds.join(', ') : info.msg;

      if (resp.status === 404 || info.isDaily || (!info.isRpm && rpmHits >= 1)) {
        if (activeModelIdx + 1 < MODEL_POOL.length) {
          activeModelIdx += 1;
          rpmHits = 0;
          console.warn(
            `  [switch] ${cfg.id} (${resp.status}, daily=${info.isDaily}, retry=${info.retrySec}s, quota=${qSummary}) -> ${MODEL_POOL[activeModelIdx].id}`,
          );
          await sleep(1500);
          continue;
        }
        throw new Error(`ALL_MODELS_QUOTA_EXHAUSTED: last=${cfg.id} (${resp.status}: ${qSummary})`);
      }

      rpmHits += 1;
      const backoff = Math.min(68000, Math.max(25000, (info.retrySec + 3) * 1000));
      console.warn(`  [429-RPM] ${cfg.id} (quota=${qSummary}) -> sleeping ${Math.round(backoff / 1000)}s...`);
      await sleep(backoff);
      continue;
    }

    if (resp.status >= 500) {
      console.warn(`  [${resp.status}] Transient error on ${cfg.id}, retrying in 8s...`);
      await sleep(8000);
      continue;
    }

    const json = await resp.json();
    if (!resp.ok) {
      const msg = JSON.stringify(json).slice(0, 300);
      if (activeModelIdx + 1 < MODEL_POOL.length) {
        activeModelIdx += 1;
        rpmHits = 0;
        console.warn(`  [switch] ${cfg.id} HTTP ${resp.status} (${msg}) -> ${MODEL_POOL[activeModelIdx].id}`);
        continue;
      }
      throw new Error(`Gemini TTS HTTP ${resp.status}: ${msg}`);
    }

    if (cfg.kind === 'interactions') {
      let b64 = json.output_audio?.data || null;
      for (const s of json.steps || []) {
        for (const c of s.content || []) {
          if (c.type === 'audio' && c.data) b64 = c.data;
        }
      }
      if (!b64) throw new Error(`No audio returned from ${cfg.id}`);
      return Buffer.from(b64, 'base64');
    } else {
      const inline = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) {
        const finish = json.candidates?.[0]?.finishReason || 'unknown';
        console.warn(`  [warn] Empty audio from ${cfg.id} (finishReason=${finish}), retrying...`);
        await sleep(5000);
        continue;
      }
      const raw = Buffer.from(inline.data, 'base64');
      if (raw.subarray(0, 4).toString() === 'RIFF') return raw;
      const rateM = (inline.mimeType || '').match(/rate=(\d+)/);
      return wrapPcmToWav(raw, rateM ? Number(rateM[1]) : 24000);
    }
  }

  throw new Error(`Exhausted retries for batch starting with ${batch[0].id}`);
}

async function probeDuration(wavPath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-hide_banner',
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    wavPath,
  ]);
  return parseFloat(stdout.trim());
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

/**
 * Validate SPEECH-ONLY durations (between silence end and next silence start),
 * NEVER including separator silence padding!
 */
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

    const words = batch[i].spoken.trim().split(/\s+/).length;
    const minSpeech = Math.max(0.12, words * 0.11);
    const maxSpeech = Math.max(4.5, words * 1.15 + 2.8);

    if (speechDur < minSpeech || speechDur > maxSpeech) {
      return {
        ok: false,
        reason: `clip[${i}] ${batch[i].id} ("${batch[i].spoken.slice(0, 28)}") speechDur=${speechDur.toFixed(2)}s outside [${minSpeech.toFixed(2)}, ${maxSpeech.toFixed(2)}]`,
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

const DIGIT_WORDS = { '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six' };
function normWords(s) {
  return s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => DIGIT_WORDS[w] ?? w);
}

function wordOverlapScore(aWords, bWords) {
  if (!aWords.length || !bWords.length) return 0;
  const m = aWords.length;
  const n = bWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        aWords[i - 1] === bWords[j - 1]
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

  const texts = new Array(chunks.length).fill('');
  let cursor = 0;
  async function transcribeWorker() {
    while (cursor < chunks.length) {
      const idx = cursor++;
      for (let attempt = 0; attempt < 5; attempt++) {
        const resp = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
          {
            method: 'POST',
            headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    { inlineData: { mimeType: 'audio/mp3', data: chunkB64s[idx] } },
                    { text: 'Transcribe this single short audio clip verbatim. Return ONLY the spoken words, or empty string if silent.' },
                  ],
                },
              ],
              generationConfig: { temperature: 0 },
            }),
          },
        );
        if (resp.status === 503 || resp.status === 429) {
          await sleep(3000 * (attempt + 1));
          continue;
        }
        if (!resp.ok) break;
        const json = await resp.json();
        texts[idx] = (json.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        break;
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, () => transcribeWorker()));

  // Deterministic flexible DP aligning chunk transcripts to target lines
  const M = chunks.length;
  const N = batch.length;
  const lineW = batch.map((c) => normWords(c.spoken));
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
        const maxLen = Math.min(6, M - j);
        let merged = [];
        for (let len = 1; len <= maxLen; len++) {
          merged = merged.concat(chunkW[j + len - 1]);
          const sc = wordOverlapScore(merged, lineW[i]);
          if (sc >= 0.4 && dp[i][j] + sc > dp[i + 1][j + len]) {
            dp[i + 1][j + len] = dp[i][j] + sc;
            back[i + 1][j + len] = {
              type: 'match',
              pi: i,
              pj: j,
              startChunk: j,
              endChunk: j + len - 1,
              score: sc,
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
    if (b.type === 'match' && b.score >= 0.72) {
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
    partial: matched < N,
    info: `aligned-dp (${matched}/${N} verified from ${M} chunks, total=${total.toFixed(1)}s)`,
  };
}

async function findSplitPoints(wavPath, batch, label = 'x') {
  const total = await probeDuration(wavPath);
  if (batch.length === 1) return { segs: [{ start: 0, end: total }], info: 'single' };

  const need = batch.length - 1;
  let lastFail = '';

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

    // Exact match OR unambiguously separated from the longest intra-clip pause
    const cleanlySeparated =
      minSep >= 0.55 &&
      (maxIntra === 0 || (minSep >= maxIntra * 1.30 && minSep - maxIntra >= 0.15));

    if (!cleanlySeparated) {
      lastFail = `ambiguous @${noiseDb}dB: found=${allSils.length} need=${need} minSep=${minSep.toFixed(2)}s maxIntra=${maxIntra.toFixed(2)}s`;
      continue;
    }

    const res = buildAndValidateSegments(top, total, batch);
    if (res?.ok) {
      return {
        segs: res.segs,
        info: `sep>=${minSep.toFixed(2)}s intra<=${maxIntra.toFixed(2)}s @${noiseDb}dB total=${total.toFixed(1)}s`,
      };
    }
    lastFail = res?.reason || 'validation failed';
  }

  // Pass 2: Audio-transcript chunk alignment via Gemini 3.5 Flash-Lite (0 TTS quota!)
  try {
    const aligned = await alignWithGeminiFlash(wavPath, batch, label);
    if (aligned) return aligned;
  } catch (err) {
    lastFail += `; align-err=${err.message}`;
  }

  console.warn(`  [split-hold] need=${need} total=${total.toFixed(1)}s (${lastFail}) — WAV preserved at ${wavPath}`);
  return null;
}

async function encodeSlice(wavPath, start, end, outMp3) {
  const trimFilter = [
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-35dB',
    'areverse',
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-35dB',
    'areverse',
    'adelay=15|15',
    'apad=pad_dur=0.03',
    'loudnorm=I=-16:TP=-1.5:LRA=11',
  ].join(',');

  await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-loglevel', 'error',
    '-y',
    '-i', wavPath,
    '-ss', start.toFixed(3),
    '-to', end.toFixed(3),
    '-af', trimFilter,
    '-ar', '24000',
    '-ac', '1',
    '-c:a', 'libmp3lame',
    '-b:a', '32k',
    outMp3,
  ]);
}

function batchHash(batch) {
  return crypto
    .createHash('sha1')
    .update(batch.map((c) => `${c.id}:${c.spoken}`).join('\n'))
    .digest('hex')
    .slice(0, 10);
}

async function processBatch(batch, label) {
  const wavPath = path.join(TMP_DIR, `cache_${label}_${batchHash(batch)}.wav`);
  let cached = false;
  try {
    const st = await fs.stat(wavPath);
    if (st.size > 4000) cached = true;
  } catch {
    // not cached yet
  }

  if (!cached) {
    const wavBuf = await callGeminiTts(batch);
    await fs.writeFile(wavPath, wavBuf);
  }

  const split = await findSplitPoints(wavPath, batch, label);
  if (!split) {
    // Preserve cached WAV on disk — NEVER waste quota re-fetching!
    return { ok: false, wavPath, batch, label };
  }

  const { segs, info, partial } = split;
  let encoded = 0;
  for (let i = 0; i < batch.length; i += 4) {
    const chunk = batch.slice(i, i + 4);
    await Promise.all(
      chunk.map(async (clip, offset) => {
        const idx = i + offset;
        if (!segs[idx]) return;
        const outMp3 = path.join(OUT_DIR, `${clip.id}.mp3`);
        await encodeSlice(wavPath, segs[idx].start, segs[idx].end, outMp3);
        if (!(await fileReady(outMp3))) {
          throw new Error(`Encoded clip too small: ${outMp3}`);
        }
        encoded++;
      }),
    );
  }
  await fs.unlink(wavPath).catch(() => {});
  const srcTag = cached ? 'CACHED' : `model=${MODEL_POOL[activeModelIdx].id}, calls=${apiCalls}`;
  console.log(`  OK  batch ${label} (${encoded}/${batch.length} clips, ${info}, ${srcTag})`);
  return { ok: !partial, wavPath, batch, label };
}

/** Pack clips into duration-bounded mega-batches (~160s audio each) to minimize API calls */
function packMegaBatches(clips, maxEstSec = 165, maxClips = 55) {
  const batches = [];
  let cur = [];
  let curSec = 0;

  for (const c of clips) {
    const words = c.spoken.trim().split(/\s+/).length;
    const est = words / 2.5 + 1.9; // speech + 1.9s pause
    if (cur.length > 0 && (curSec + est > maxEstSec || cur.length >= maxClips)) {
      batches.push(cur);
      cur = [];
      curSec = 0;
    }
    cur.push(c);
    curSec += est;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(TMP_DIR, { recursive: true });

  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  let clips;
  try {
    const mod = await server.ssrLoadModule('/src/data/puckCatalog.ts');
    clips = mod.PUCK_CLIPS;
  } finally {
    await server.close();
  }

  const canonicalByKey = new Map();
  const copies = [];
  const uniqueClips = [];
  for (const c of clips) {
    const key = `${c.style}|||${c.spoken.trim().toLowerCase()}`;
    if (canonicalByKey.has(key)) {
      copies.push({ fromId: canonicalByKey.get(key), toId: c.id });
    } else {
      canonicalByKey.set(key, c.id);
      uniqueClips.push(c);
    }
  }

  const pending = [];
  for (const c of uniqueClips) {
    if (!(await fileReady(path.join(OUT_DIR, `${c.id}.mp3`)))) {
      pending.push(c);
    }
  }

  console.log(
    `Puck Voice Catalog: ${clips.length} total (${uniqueClips.length} unique, ${uniqueClips.length - pending.length} already done, ${pending.length} pending).`,
  );

  const shortClips = pending.filter((c) => c.spoken.trim().split(/\s+/).length <= 3);
  const longClips = pending.filter((c) => c.spoken.trim().split(/\s+/).length > 3);

  const batches = [
    ...packMegaBatches(longClips, 175, 32),
    ...packMegaBatches(shortClips, 150, 27),
  ];

  console.log(
    `Planned ${batches.length} duration-packed mega-batches (${longClips.length} long in <=32s, ${shortClips.length} short in <=27s) -> sizes: [${batches.map((b) => b.length).join(', ')}]`,
  );

  const deferred = [];
  for (let i = 0; i < batches.length; i++) {
    const res = await processBatch(batches[i], String(i + 1).padStart(2, '0'));
    if (!res.ok) deferred.push(res);
  }

  // Always copy any exact-text duplicates whose canonical file is ready
  for (const cp of copies) {
    const src = path.join(OUT_DIR, `${cp.fromId}.mp3`);
    const dst = path.join(OUT_DIR, `${cp.toId}.mp3`);
    if (await fileReady(src)) {
      await fs.copyFile(src, dst);
    }
  }

  let missing = 0;
  let totalBytes = 0;
  for (const c of clips) {
    const fp = path.join(OUT_DIR, `${c.id}.mp3`);
    try {
      const st = await fs.stat(fp);
      if (st.size < 500) missing++;
      else totalBytes += st.size;
    } catch {
      missing++;
    }
  }

  console.log(
    `\nSUMMARY: ${clips.length - missing}/${clips.length} Puck MP3 clips ready (${(totalBytes / 1024 / 1024).toFixed(2)} MB total, ${apiCalls} API calls used, ${deferred.length} deferred WAVs).`,
  );
  if (deferred.length > 0) {
    for (const d of deferred) {
      console.log(`  DEFERRED batch ${d.label} (${d.batch.length} clips): ${d.wavPath}`);
    }
  }
  if (missing > 0) {
    console.error(`INCOMPLETE: ${missing} clips remaining.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('FATAL:', err.message || err);
  process.exit(1);
});
