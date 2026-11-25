import type { ProofSnap } from '../types/recovery';

const SNAPS_STORAGE_KEY = 'stayhard.proofSnaps.v1';
const MAX_LOCAL_SNAPS = 15;

export function loadProofSnaps(): ProofSnap[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SNAPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_LOCAL_SNAPS) as ProofSnap[];
  } catch {
    return [];
  }
}

export function saveProofSnaps(snaps: ProofSnap[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SNAPS_STORAGE_KEY,
      JSON.stringify(snaps.slice(0, MAX_LOCAL_SNAPS))
    );
  } catch {
    // Trim oldest snaps if localStorage quota is tight
    try {
      window.localStorage.setItem(
        SNAPS_STORAGE_KEY,
        JSON.stringify(snaps.slice(0, 5))
      );
    } catch {
      // Ignore unrecoverable storage error
    }
  }
}

export function compressImageToJpegBase64(
  source: HTMLVideoElement | HTMLImageElement,
  maxDimension = 640,
  quality = 0.76
): { dataUrl: string; base64: string } {
  const rawW =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const rawH =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

  const w = rawW || 640;
  const h = rawH || 480;
  const scale = Math.min(1, maxDimension / Math.max(w, h));
  const targetW = Math.max(1, Math.round(w * scale));
  const targetH = Math.max(1, Math.round(h * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }
  ctx.drawImage(source, 0, 0, targetW, targetH);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.split(',')[1] ?? '';
  return { dataUrl, base64 };
}
