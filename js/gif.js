/* ==========================================================================
   js/gif.js — Zero-Dependency Client-Side GIF89a Encoder & PNG Strip Exporter
   Encodes real looping .gif animations (6x6x6 web-safe + grayscale palette +
   LZW bitstream) AND high-res vertical comic-strip .png album exports!
   ========================================================================== */

// Build a crisp 256-color global palette (216 RGB cube + 40 grays/accents)
function buildPalette() {
  const pal = new Uint8Array(256 * 3);
  let idx = 0;
  const levels = [0, 51, 102, 153, 204, 255];
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        pal[idx++] = levels[r];
        pal[idx++] = levels[g];
        pal[idx++] = levels[b];
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i / 39) * 255);
    pal[idx++] = v;
    pal[idx++] = v;
    pal[idx++] = v;
  }
  return pal;
}

function quantizeRGBA(rgba, w, h) {
  const out = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    const a = rgba[p + 3];
    const r = a < 128 ? 255 : rgba[p];
    const g = a < 128 ? 255 : rgba[p + 1];
    const b = a < 128 ? 255 : rgba[p + 2];
    const ri = Math.round((r / 255) * 5);
    const gi = Math.round((g / 255) * 5);
    const bi = Math.round((b / 255) * 5);
    out[i] = ri * 36 + gi * 6 + bi;
  }
  return out;
}

function lzwEncode(indices, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out = [];
  let bitBuf = 0;
  let bitCnt = 0;

  const writeBits = (code, size) => {
    bitBuf |= code << bitCnt;
    bitCnt += size;
    while (bitCnt >= 8) {
      out.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCnt -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let table = new Map();

  const reset = () => {
    table = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  writeBits(clearCode, codeSize);
  let prefix = indices[0];

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const hit = table.get(key);
    if (hit !== undefined) {
      prefix = hit;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        table.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        writeBits(clearCode, codeSize);
        reset();
      }
      prefix = k;
    }
  }
  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitCnt > 0) out.push(bitBuf & 0xff);

  // Split into GIF sub-blocks of max 255 bytes
  const blocks = [minCodeSize];
  for (let i = 0; i < out.length; i += 255) {
    const chunk = out.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  blocks.push(0);
  return blocks;
}

export function encodeGIF(framesRGBA, width, height, delayMs = 250) {
  const bytes = [];
  const pushStr = (s) => { for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); };
  const push16 = (v) => { bytes.push(v & 0xff, (v >> 8) & 0xff); };

  // Header & Logical Screen Descriptor
  pushStr('GIF89a');
  push16(width);
  push16(height);
  bytes.push(0xf7, 0, 0); // GCT flag=1, color res=7, size=7 (256 colors)

  // Global Color Table (768 bytes)
  const pal = buildPalette();
  for (let i = 0; i < pal.length; i++) bytes.push(pal[i]);

  // NETSCAPE2.0 infinite looping extension
  bytes.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  const delayCs = Math.max(4, Math.round(delayMs / 10));

  for (const rgba of framesRGBA) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    push16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    push16(0);
    push16(0);
    push16(width);
    push16(height);
    bytes.push(0x00);

    const indexed = quantizeRGBA(rgba, width, height);
    const lzw = lzwEncode(indexed, 8);
    for (let i = 0; i < lzw.length; i++) bytes.push(lzw[i]);
  }

  bytes.push(0x3b); // GIF Trailer
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

// Export any Album (animation frames OR full telephone write+draw book) as a real animated .gif!
export async function exportAlbumGIF(album, opts = {}) {
  const W = 568;
  const H = 318;
  const isAnim = !!opts.isAnimation;
  const fps = opts.fps || 4;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });

  const entries = isAnim
    ? album.entries.filter((e) => e.type === 'draw' && e.content)
    : album.entries;

  const frames = [];
  for (const e of entries) {
    ctx.fillStyle = '#2d1696';
    ctx.fillRect(0, 0, W, H);
    if (e.type === 'draw' && e.content) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      const img = await loadImg(e.content);
      if (img) ctx.drawImage(img, 0, 0, W, H);
      if (!isAnim) {
        ctx.fillStyle = 'rgba(30,13,104,0.82)';
        ctx.fillRect(10, H - 30, 180, 22);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Nunito, sans-serif';
        ctx.fillText(`Drawn by ${e.authorName || 'Player'}`, 18, H - 15);
      }
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(28, 56, W - 56, H - 112, 18);
      ctx.fill();
      ctx.fillStyle = '#6366f1';
      ctx.font = 'bold 14px Nunito, sans-serif';
      ctx.fillText(`${(e.authorName || 'PLAYER').toUpperCase()} WROTE:`, 48, 92);
      ctx.fillStyle = '#1e1b4b';
      ctx.font = '800 24px Nunito, sans-serif';
      const lines = wrapText(ctx, e.content || '(blank)', W - 96);
      lines.slice(0, 4).forEach((line, i) => ctx.fillText(line, 48, 134 + i * 32));
    }
    frames.push(new Uint8ClampedArray(ctx.getImageData(0, 0, W, H).data));
  }

  if (!frames.length) return null;
  const delayMs = isAnim ? Math.round(1000 / Math.max(1, fps)) : 1600;
  return encodeGIF(frames, W, H, delayMs);
}

// Export any Album as a crisp vertical PNG comic strip!
export async function exportAlbumPNG(album) {
  const W = 820;
  const pad = 28;
  const innerW = W - pad * 2;
  let totalH = 96;
  const blocks = [];

  for (const e of album.entries) {
    if (e.type === 'draw' && e.content) {
      const img = await loadImg(e.content);
      blocks.push({ entry: e, img, h: 430 });
      totalH += 430 + 22;
    } else {
      blocks.push({ entry: e, img: null, h: 112 });
      totalH += 112 + 22;
    }
  }
  totalH += 36;

  const c = document.createElement('canvas');
  c.width = W;
  c.height = totalH;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2d1696';
  ctx.fillRect(0, 0, W, totalH);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px Fredoka, Nunito, sans-serif';
  ctx.fillText(`GARTIC PHONE — ${album.ownerName}'s Book`, pad, 56);

  let y = 88;
  for (const b of blocks) {
    const e = b.entry;
    if (e.type === 'draw') {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.roundRect(pad, y, innerW, b.h, 16); ctx.fill();
      ctx.fillStyle = '#e0e7ff';
      ctx.font = '800 14px Nunito, sans-serif';
      ctx.fillText(`${e.authorName || 'Player'} drew:`, pad + 14, y + 24);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(pad + 14, y + 34, innerW - 28, 382, 10); ctx.fill();
      if (b.img) ctx.drawImage(b.img, pad + 14, y + 34, innerW - 28, 382);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(pad, y, innerW, b.h, 16); ctx.fill();
      ctx.fillStyle = '#4f46e5';
      ctx.font = '800 13px Nunito, sans-serif';
      ctx.fillText(`${(e.authorName || 'Player').toUpperCase()} WROTE:`, pad + 20, y + 30);
      ctx.fillStyle = '#1e1b4b';
      ctx.font = '800 22px Nunito, sans-serif';
      const lines = wrapText(ctx, e.content || '(blank)', innerW - 40);
      lines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, pad + 20, y + 64 + idx * 28));
    }
    y += b.h + 22;
  }

  return new Promise((resolve) => c.toBlob((blob) => resolve(blob), 'image/png'));
}

export function downloadBlob(blob, filename) {
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
