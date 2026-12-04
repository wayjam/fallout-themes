// Synthesizes a subtle 120ms two-tone Pip-Boy terminal chirp as a base64 WAV
// payload for client.playAudio(), requiring no external audio assets or DOM APIs.

const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function encodeBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const b1 = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_CHARS[(n >>> 18) & 63];
    out += BASE64_CHARS[(n >>> 12) & 63];
    out += i + 1 < bytes.length ? BASE64_CHARS[(n >>> 6) & 63] : "=";
    out += i + 2 < bytes.length ? BASE64_CHARS[n & 63] : "=";
  }
  return out;
}

function buildChirpWav(freqA: number, freqB: number): string {
  const sampleRate = 16000;
  const samples = Math.floor(sampleRate * 0.12);
  const buffer = new Uint8Array(44 + samples);
  const view = new DataView(buffer.buffer);

  const writeStr = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) buffer[offset + i] = text.charCodeAt(i);
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true); // 8-bit unsigned
  writeStr(36, "data");
  view.setUint32(40, samples, true);

  const half = Math.floor(samples * 0.48);
  for (let i = 0; i < samples; i += 1) {
    const freq = i < half ? freqA : freqB;
    const localT = (i < half ? i : i - half) / (i < half ? half : samples - half);
    const envelope = Math.sin(Math.PI * localT);
    const sample = Math.sin((2 * Math.PI * freq * i) / sampleRate) * envelope * 28;
    buffer[44 + i] = Math.max(0, Math.min(255, Math.round(128 + sample)));
  }

  return encodeBase64(buffer);
}

export const PIPBOY_DONE_AUDIO = {
  base64: buildChirpWav(880, 1320),
  mimeType: "audio/wav",
} as const;

export const PIPBOY_ERROR_AUDIO = {
  base64: buildChirpWav(440, 310),
  mimeType: "audio/wav",
} as const;
