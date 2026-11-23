/**
 * Pure: a data URI for a very short silent mono WAV. Playing it inside a tap
 * "unlocks" an audio element on iOS Safari, so the same element can play
 * narration later without a fresh gesture (calling `load()` alone does not).
 */
export function silentWavDataUri(sampleRate = 8000, samples = 80): string {
  const dataBytes = samples; // 8-bit mono: one byte per sample
  const bytes = new Uint8Array(44 + dataBytes);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, text: string) => [...text].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // byte rate
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // bits per sample
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);
  bytes.fill(128, 44); // 8-bit silence is the midpoint
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return `data:audio/wav;base64,${btoa(binary)}`;
}
