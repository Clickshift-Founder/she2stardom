'use client';
// Shrinks photos in the phone before upload (low data): longest side 1400 px, JPEG. PDFs and small files pass through.
export async function compressForUpload(file: File, maxSide = 1400): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h);
    for (const quality of [0.72, 0.55, 0.4]) {
      const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
      if (blob && (blob.size < 700_000 || quality === 0.4)) return blob.size < file.size ? new File([blob], 'receipt.jpg', { type: 'image/jpeg' }) : file;
    }
  } catch { /* HEIC or an unreadable image: send as is; the server checks the type */ }
  return file;
}
