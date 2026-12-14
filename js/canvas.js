/* ==========================================================================
   js/canvas.js — Authentic Gartic Phone Drawing Studio Engine (758 x 424)
   10 tools (Pencil, Eraser, Line, Rect, FillRect, Circle, FillCircle,
   Scanline Flood Fill, Eyedropper, Zoom/Pan), 18 colors + custom, 5 sizes,
   anti-blotch opacity strokes, Undo/Redo, Onion Skin, Background Lock, & Secret.
   ========================================================================== */

import { CANVAS_W, CANVAS_H, PALETTE_COLORS, BRUSH_SIZES } from './config.js';

function hexToRgba(hex, alpha = 255) {
  const clean = String(hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, alpha];
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

export class DrawingStudio {
  constructor(mountEl, callbacks = {}) {
    this.mount = mountEl;
    this.onChange = callbacks.onChange || (() => {});
    this.onColorPick = callbacks.onColorPick || (() => {});
    this.onZoomChange = callbacks.onZoomChange || (() => {});

    // Tool state
    this.tool = 'brush'; // brush | eraser | line | rect | rectFill | circle | circleFill | bucket | eyedropper | pan
    this.prevTool = 'brush';
    this.color = PALETTE_COLORS[0];
    this.size = BRUSH_SIZES[2].px; // 14px
    this.opacity = 1;
    this.locked = false;
    this.secretMode = false;
    this.transparentLayer = false; // true in Background mode turns 2+

    // Zoom & pan
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.spaceDown = false;

    // Undo / redo
    this.history = [];
    this.historyIdx = -1;
    this.maxHistory = 35;

    // Pointer state
    this.drawing = false;
    this.panning = false;
    this.points = [];
    this.startPt = null;
    this.panStart = null;
    this.hasBgImage = false;
    this.onionOpacity = 0.32;
    this.onionVisible = true;
    this.dirty = false;

    this._buildDOM();
    this._bindEvents();
    this.resetBlank();
  }

  _buildDOM() {
    this.mount.innerHTML = `
      <div class="canvas-viewport" id="gp-canvas-viewport">
        <div class="canvas-stage" id="gp-canvas-stage" style="aspect-ratio:${CANVAS_W}/${CANVAS_H}">
          <canvas class="studio-layer layer-bg" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
          <canvas class="studio-layer layer-onion" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
          <canvas class="studio-layer layer-draw" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
          <canvas class="studio-layer layer-preview" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
          <div class="secret-veil" id="gp-secret-veil" hidden>
            <span>SECRET MODE — BLIND CANVAS</span>
          </div>
          <div class="brush-cursor" id="gp-brush-cursor" hidden></div>
        </div>
      </div>
    `;
    this.viewport = this.mount.querySelector('#gp-canvas-viewport');
    this.stage = this.mount.querySelector('#gp-canvas-stage');
    this.bgCanvas = this.mount.querySelector('.layer-bg');
    this.onionCanvas = this.mount.querySelector('.layer-onion');
    this.drawCanvas = this.mount.querySelector('.layer-draw');
    this.previewCanvas = this.mount.querySelector('.layer-preview');
    this.secretVeil = this.mount.querySelector('#gp-secret-veil');
    this.cursorEl = this.mount.querySelector('#gp-brush-cursor');

    this.bgCtx = this.bgCanvas.getContext('2d', { willReadFrequently: true });
    this.onionCtx = this.onionCanvas.getContext('2d');
    this.drawCtx = this.drawCanvas.getContext('2d', { willReadFrequently: true });
    this.previewCtx = this.previewCanvas.getContext('2d');
  }

  setTool(tool) {
    if (tool !== 'eyedropper' && tool !== 'pan') this.prevTool = tool;
    this.tool = tool;
    this.stage.dataset.tool = tool;
  }

  setColor(hex) {
    this.color = hex;
  }

  setSize(px) {
    this.size = Math.max(1, Math.min(64, Number(px) || 12));
  }

  setOpacity(val) {
    this.opacity = Math.max(0.1, Math.min(1, Number(val) || 1));
  }

  setOnionOpacity(val) {
    this.onionOpacity = Math.max(0, Math.min(0.8, Number(val) || 0));
    this.onionCanvas.style.opacity = this.onionVisible ? String(this.onionOpacity) : '0';
  }

  toggleOnion() {
    this.onionVisible = !this.onionVisible;
    this.onionCanvas.style.opacity = this.onionVisible ? String(this.onionOpacity) : '0';
    return this.onionVisible;
  }

  setLocked(flag) {
    this.locked = !!flag;
    this.stage.classList.toggle('is-locked', this.locked);
  }

  setZoom(nextZoom) {
    this.zoom = Math.max(1, Math.min(4, Math.round(nextZoom * 100) / 100));
    if (this.zoom === 1) {
      this.panX = 0;
      this.panY = 0;
    }
    this._applyTransform();
    this.onZoomChange(this.zoom);
  }

  _applyTransform() {
    const maxPanX = ((this.zoom - 1) * this.stage.clientWidth) * 0.55;
    const maxPanY = ((this.zoom - 1) * this.stage.clientHeight) * 0.55;
    this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));
    this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY));
    this.stage.style.transform = `translate(${this.panX.toFixed(1)}px, ${this.panY.toFixed(1)}px) scale(${this.zoom})`;
  }

  resetBlank(opts = {}) {
    this.secretMode = !!opts.secret;
    this.transparentLayer = !!opts.backgroundImage;
    this.hasBgImage = !!opts.backgroundImage;
    this.dirty = false;
    this.setZoom(1);

    // Clear all layers
    this.bgCtx.fillStyle = '#ffffff';
    this.bgCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this.onionCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.previewCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (this.transparentLayer) {
      this.drawCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    } else {
      this.drawCtx.fillStyle = '#ffffff';
      this.drawCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    this.secretVeil.hidden = !this.secretMode;
    this.onionCanvas.style.opacity = opts.onionImage ? String(this.onionOpacity) : '0';

    const tasks = [];
    if (opts.backgroundImage) {
      tasks.push(this._drawUrlTo(this.bgCtx, opts.backgroundImage));
    }
    if (opts.onionImage) {
      this.onionVisible = true;
      tasks.push(this._drawUrlTo(this.onionCtx, opts.onionImage));
    }
    if (opts.baseImage) {
      tasks.push(this._drawUrlTo(this.drawCtx, opts.baseImage));
    }

    this.history = [];
    this.historyIdx = -1;

    Promise.all(tasks).then(() => {
      this._pushHistory();
    });
  }

  _drawUrlTo(ctx, url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H); resolve(); };
      img.onerror = () => resolve();
      img.src = url;
    });
  }

  _pushHistory() {
    const snap = this.drawCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    if (this.historyIdx < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIdx + 1);
    }
    this.history.push(snap);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.historyIdx = this.history.length - 1;
    this.onChange({ canUndo: this.canUndo(), canRedo: this.canRedo() });
  }

  canUndo() { return this.historyIdx > 0; }
  canRedo() { return this.historyIdx < this.history.length - 1; }

  undo() {
    if (this.locked || !this.canUndo()) return false;
    this.historyIdx--;
    this.drawCtx.putImageData(this.history[this.historyIdx], 0, 0);
    this.onChange({ canUndo: this.canUndo(), canRedo: this.canRedo() });
    return true;
  }

  redo() {
    if (this.locked || !this.canRedo()) return false;
    this.historyIdx++;
    this.drawCtx.putImageData(this.history[this.historyIdx], 0, 0);
    this.onChange({ canUndo: this.canUndo(), canRedo: this.canRedo() });
    return true;
  }

  clear() {
    if (this.locked) return;
    if (this.transparentLayer) {
      this.drawCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    } else {
      this.drawCtx.fillStyle = '#ffffff';
      this.drawCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    this.dirty = true;
    this._pushHistory();
  }

  _eventToCanvas(ev) {
    const rect = this.stage.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const y = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    return { x: Math.max(0, Math.min(CANVAS_W, x)), y: Math.max(0, Math.min(CANVAS_H, y)) };
  }

  _updateCursor(ev) {
    if (!this.cursorEl) return;
    const rect = this.stage.getBoundingClientRect();
    const inside = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
    if (!inside || this.locked || this.tool === 'pan' || this.spaceDown || this.tool === 'eyedropper' || this.tool === 'bucket') {
      this.cursorEl.hidden = true;
      return;
    }
    const scale = rect.width / CANVAS_W;
    const d = Math.max(5, this.size * scale);
    this.cursorEl.hidden = false;
    this.cursorEl.style.width = `${d}px`;
    this.cursorEl.style.height = `${d}px`;
    this.cursorEl.style.left = `${(ev.clientX - rect.left) / this.zoom}px`;
    this.cursorEl.style.top = `${(ev.clientY - rect.top) / this.zoom}px`;
    this.cursorEl.style.borderColor = this.tool === 'eraser' ? '#ef4444' : '#1e1b4b';
  }

  _bindEvents() {
    this.stage.addEventListener('pointerdown', (ev) => {
      if (this.locked) return;
      if (ev.button === 1 || this.spaceDown || this.tool === 'pan') {
        this.panning = true;
        this.panStart = { x: ev.clientX - this.panX, y: ev.clientY - this.panY };
        this.stage.setPointerCapture(ev.pointerId);
        return;
      }
      if (ev.button !== 0) return;
      ev.preventDefault();
      this.stage.setPointerCapture(ev.pointerId);
      const pt = this._eventToCanvas(ev);

      if (this.tool === 'eyedropper') {
        this._pickColor(pt.x, pt.y);
        return;
      }
      if (this.tool === 'bucket') {
        this._floodFill(Math.round(pt.x), Math.round(pt.y));
        this.dirty = true;
        this._pushHistory();
        return;
      }

      this.drawing = true;
      this.startPt = pt;
      this.points = [pt];
      this.dirty = true;

      if (this.tool === 'brush' || this.tool === 'eraser') {
        this._renderFreehandPreview();
      }
    });

    this.stage.addEventListener('pointermove', (ev) => {
      this._updateCursor(ev);
      if (this.panning && this.panStart) {
        this.panX = ev.clientX - this.panStart.x;
        this.panY = ev.clientY - this.panStart.y;
        this._applyTransform();
        return;
      }
      if (!this.drawing || this.locked) return;
      ev.preventDefault();
      const pt = this._eventToCanvas(ev);

      if (this.tool === 'brush' || this.tool === 'eraser') {
        const last = this.points[this.points.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.2) {
          this.points.push(pt);
          this._renderFreehandPreview();
        }
      } else {
        this._renderShapePreview(this.startPt, pt);
      }
    });

    const finishStroke = (ev) => {
      if (this.panning) {
        this.panning = false;
        this.panStart = null;
        return;
      }
      if (!this.drawing) return;
      this.drawing = false;
      const endPt = ev ? this._eventToCanvas(ev) : this.points[this.points.length - 1] || this.startPt;

      if (this.tool === 'brush') {
        this.drawCtx.save();
        this.drawCtx.globalAlpha = this.opacity;
        this.drawCtx.drawImage(this.previewCanvas, 0, 0);
        this.drawCtx.restore();
      } else if (this.tool === 'eraser') {
        this._commitEraser(this.points);
      } else if (this.startPt && endPt) {
        this._renderShapePreview(this.startPt, endPt);
        this.drawCtx.save();
        this.drawCtx.globalAlpha = this.opacity;
        this.drawCtx.drawImage(this.previewCanvas, 0, 0);
        this.drawCtx.restore();
      }

      this.previewCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      this.points = [];
      this.startPt = null;
      this._pushHistory();
    };

    this.stage.addEventListener('pointerup', finishStroke);
    this.stage.addEventListener('pointercancel', finishStroke);
    this.stage.addEventListener('pointerleave', () => {
      if (this.cursorEl) this.cursorEl.hidden = true;
    });

    // Ctrl + Wheel Zoom
    this.viewport.addEventListener('wheel', (ev) => {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 0.25 : -0.25;
      this.setZoom(this.zoom + delta);
    }, { passive: false });

    this._onKeyDown = (ev) => {
      if (ev.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        this.spaceDown = true;
        this.stage.classList.add('is-panning');
      }
    };
    this._onKeyUp = (ev) => {
      if (ev.code === 'Space') {
        this.spaceDown = false;
        this.stage.classList.remove('is-panning');
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _traceSmoothPath(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    if (pts.length === 1) {
      ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth * 0.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }

  _renderFreehandPreview() {
    const ctx = this.previewCtx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.size;
    const isErase = this.tool === 'eraser';
    const col = isErase ? (this.transparentLayer ? 'rgba(255,255,255,0.65)' : '#ffffff') : this.color;
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    this.previewCanvas.style.opacity = isErase ? '1' : String(this.opacity);
    this._traceSmoothPath(ctx, this.points);
    ctx.restore();
  }

  _commitEraser(pts) {
    const ctx = this.drawCtx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.size;
    if (this.transparentLayer) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
    }
    this._traceSmoothPath(ctx, pts);
    ctx.restore();
  }

  _renderShapePreview(a, b) {
    const ctx = this.previewCtx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.previewCanvas.style.opacity = String(this.opacity);
    ctx.save();
    ctx.strokeStyle = this.color;
    ctx.fillStyle = this.color;
    ctx.lineWidth = this.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x);
    const h = Math.abs(b.y - a.y);

    if (this.tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else if (this.tool === 'rect') {
      ctx.strokeRect(x, y, w, h);
    } else if (this.tool === 'rectFill') {
      ctx.fillRect(x, y, w, h);
    } else if (this.tool === 'circle' || this.tool === 'circleFill') {
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, y + h * 0.5, Math.max(1, w * 0.5), Math.max(1, h * 0.5), 0, 0, Math.PI * 2);
      if (this.tool === 'circleFill') ctx.fill();
      else ctx.stroke();
    }
    ctx.restore();
  }

  _pickColor(x, y) {
    const px = Math.max(0, Math.min(CANVAS_W - 1, Math.floor(x)));
    const py = Math.max(0, Math.min(CANVAS_H - 1, Math.floor(y)));
    const d = this.drawCtx.getImageData(px, py, 1, 1).data;
    const p = d[3] < 20 ? this.bgCtx.getImageData(px, py, 1, 1).data : d;
    const hex = rgbToHex(p[0], p[1], p[2]);
    this.setColor(hex);
    this.setTool(this.prevTool || 'brush');
    this.onColorPick(hex);
  }

  _floodFill(sx, sy) {
    if (sx < 0 || sx >= CANVAS_W || sy < 0 || sy >= CANVAS_H) return;
    const img = this.drawCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const data = img.data;
    const startOff = (sy * CANVAS_W + sx) * 4;
    const sr = data[startOff], sg = data[startOff + 1], sb = data[startOff + 2], sa = data[startOff + 3];
    const [fr, fg, fb] = hexToRgba(this.color, 255);
    const fa = Math.round(this.opacity * 255);

    if (Math.abs(sr - fr) <= 3 && Math.abs(sg - fg) <= 3 && Math.abs(sb - fb) <= 3 && Math.abs(sa - fa) <= 3) {
      return;
    }

    const tol = 34;
    const matches = (idx) =>
      Math.abs(data[idx] - sr) <= tol &&
      Math.abs(data[idx + 1] - sg) <= tol &&
      Math.abs(data[idx + 2] - sb) <= tol &&
      Math.abs(data[idx + 3] - sa) <= tol;

    const visited = new Uint8Array(CANVAS_W * CANVAS_H);
    const stack = [sx, sy];

    while (stack.length) {
      const y = stack.pop();
      let x = stack.pop();
      let p = y * CANVAS_W + x;
      if (visited[p] || !matches(p * 4)) continue;

      while (x > 0 && !visited[p - 1] && matches((p - 1) * 4)) { x--; p--; }
      let spanUp = false;
      let spanDown = false;

      while (x < CANVAS_W && !visited[p] && matches(p * 4)) {
        visited[p] = 1;
        const off = p * 4;
        if (this.opacity >= 0.99 || this.transparentLayer) {
          data[off] = fr; data[off + 1] = fg; data[off + 2] = fb; data[off + 3] = fa;
        } else {
          const a = this.opacity;
          data[off] = Math.round(fr * a + data[off] * (1 - a));
          data[off + 1] = Math.round(fg * a + data[off + 1] * (1 - a));
          data[off + 2] = Math.round(fb * a + data[off + 2] * (1 - a));
          data[off + 3] = 255;
        }

        if (y > 0) {
          const up = p - CANVAS_W;
          const ok = !visited[up] && matches(up * 4);
          if (!spanUp && ok) { stack.push(x, y - 1); spanUp = true; }
          else if (spanUp && !ok) spanUp = false;
        }
        if (y < CANVAS_H - 1) {
          const dn = p + CANVAS_W;
          const ok = !visited[dn] && matches(dn * 4);
          if (!spanDown && ok) { stack.push(x, y + 1); spanDown = true; }
          else if (spanDown && !ok) spanDown = false;
        }
        x++;
        p++;
      }
    }

    this.drawCtx.putImageData(img, 0, 0);
  }

  exportDataURL() {
    const out = document.createElement('canvas');
    out.width = CANVAS_W;
    out.height = CANVAS_H;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.drawImage(this.bgCanvas, 0, 0);
    ctx.drawImage(this.drawCanvas, 0, 0);
    // Crisp PNG for sharp flat colors; WebP if PNG gets unusually large
    const png = out.toDataURL('image/png');
    if (png.length > 140000) {
      const webp = out.toDataURL('image/webp', 0.84);
      if (webp.startsWith('data:image/webp')) return webp;
    }
    return png;
  }

  exportForegroundDataURL() {
    return this.drawCanvas.toDataURL('image/png');
  }
}
