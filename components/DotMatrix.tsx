import React, { useEffect, useRef, type CSSProperties } from 'react';

export type DotMatrixCrop = { x: number; y: number; w: number; h: number };
type Box = { x0: number; y0: number; x1: number; y1: number };

const GLYPHS = Array.from(' .,:;_<>/*+=O#SF');
const GLYPH_FONT = "'Fragment Mono', 'JetBrains Mono', ui-monospace, monospace";

// Botanical glyph palette replacing musical notation while keeping identical halftone physics
export const BOTANICAL_GLYPHS = [' ', '·', '⋆', '✿', '❀', '⚘', '✽', '✾', '❁', '❦'];
export const BOTANICAL_GLYPH_FONT = "'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', serif";
const SUPERSAMPLE = 3;

function hash(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Interactive 3x-supersampled halftone renderer.
 * Resamples an image into dots; near the cursor dots part and morph into flickering botanical glyphs,
 * and entering the canvas triggers a diagonal re-assembly wave with glitchy row shifts.
 */
export default function DotMatrix({
  src,
  width,
  height,
  crop,
  flipX = false,
  pitch = 8,
  gain = 1.6,
  threshold = 0.08,
  dotScale = 0.85,
  radius = 100,
  sweepOnEnter = true,
  ink,
  inkOpacity = 0.45,
  glyphs = GLYPHS,
  glyphFont = GLYPH_FONT,
  glyphScale = 1.2,
  className,
  style,
}: {
  src: string;
  width: number;
  height: number;
  crop?: DotMatrixCrop;
  flipX?: boolean;
  pitch?: number;
  gain?: number;
  threshold?: number;
  dotScale?: number;
  radius?: number;
  sweepOnEnter?: boolean;
  ink?: readonly [number, number, number];
  inkOpacity?: number;
  glyphs?: readonly string[];
  glyphFont?: string;
  glyphScale?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = Math.max(1, Math.round(width / pitch));
    const rows = Math.max(1, Math.round(height / pitch));
    const cellW = width / cols;
    const cellH = height / rows;
    const count = cols * rows;

    const lum = new Float32Array(count);
    const colR = new Uint8ClampedArray(count);
    const colG = new Uint8ClampedArray(count);
    const colB = new Uint8ClampedArray(count);

    const sampler = document.createElement('canvas');
    sampler.width = cols * SUPERSAMPLE;
    sampler.height = rows * SUPERSAMPLE;
    const sctx = sampler.getContext('2d', { willReadFrequently: true });
    if (!sctx) return;

    let source: HTMLImageElement | null = null;
    let sourceReady = false;
    let disposed = false;

    function resolveCrop(): DotMatrixCrop {
      if (crop) return crop;
      const w = source?.naturalWidth || 1;
      const h = source?.naturalHeight || 1;
      const s = Math.max(width / w, height / h);
      const cw = width / s;
      const ch = height / s;
      return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch };
    }

    function sample() {
      if (!source || !sctx) return;
      const c = resolveCrop();
      sctx.clearRect(0, 0, sampler.width, sampler.height);
      sctx.save();
      if (flipX) {
        sctx.translate(sampler.width, 0);
        sctx.scale(-1, 1);
      }
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(source, c.x, c.y, c.w, c.h, 0, 0, sampler.width, sampler.height);
      sctx.restore();
      const data = sctx.getImageData(0, 0, sampler.width, sampler.height).data;
      const rowStride = sampler.width * 4;
      const n = SUPERSAMPLE * SUPERSAMPLE;
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          let r = 0;
          let g = 0;
          let b = 0;
          let dark = 0;
          for (let sy = 0; sy < SUPERSAMPLE; sy++) {
            let o = (cy * SUPERSAMPLE + sy) * rowStride + cx * SUPERSAMPLE * 4;
            for (let sx = 0; sx < SUPERSAMPLE; sx++) {
              const a = data[o + 3] / 255;
              r += data[o] * a;
              g += data[o + 1] * a;
              b += data[o + 2] * a;
              dark += (1 - Math.max(data[o], data[o + 1], data[o + 2]) / 255) * a;
              o += 4;
            }
          }
          r /= n;
          g /= n;
          b /= n;
          const max = Math.max(r, g, b);
          const i = cy * cols + cx;
          if (ink) {
            lum[i] = Math.min(1, (dark / n) * gain);
            continue;
          }
          lum[i] = Math.min(1, (max / 255) * gain);
          if (max > 0) {
            const k = 255 / max;
            colR[i] = r * k;
            colG[i] = g * k;
            colB[i] = b * k;
          }
        }
      }
    }

    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;
      sourceReady = true;
      sample();
      fullNext = true;
      dirty = true;
      kick();
    };
    img.src = src;
    source = img;

    const pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, inside: false };
    let hover = 0;
    let sweepStart = -1;
    let dirty = true;
    let visible = false;
    let raf = 0;
    let lastBucket = -1;
    let measureFrames = 4;
    let scrollingUntil = 0;
    let lastDpr = window.devicePixelRatio;
    let lastBox: Box | null = null;
    let fullNext = true;

    function kick() {
      if (visible && !raf && !disposed) raf = requestAnimationFrame(frame);
    }

    function onPointerMove(e: PointerEvent) {
      if (!visible || performance.now() < scrollingUntil) {
        pointer.inside = false;
        return;
      }
      if (window.devicePixelRatio !== lastDpr) onResize();
      kick();
      const rect = canvas!.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((e.clientX - rect.left) / rect.width) * width;
      const y = ((e.clientY - rect.top) / rect.height) * height;
      const inside = x >= 0 && y >= 0 && x <= width && y <= height;
      if (inside && !pointer.inside) {
        if (sweepOnEnter) sweepStart = performance.now();
        if (pointer.sx < -1000) {
          pointer.sx = x;
          pointer.sy = y;
        }
      }
      pointer.inside = inside;
      pointer.x = x;
      pointer.y = y;
    }

    function onPointerGone() {
      pointer.inside = false;
      kick();
    }
    function onMouseOut(e: MouseEvent) {
      if (!e.relatedTarget) onPointerGone();
    }
    function onPointerEnd(e: PointerEvent) {
      if (e.pointerType !== 'mouse') onPointerGone();
    }
    function onResize() {
      lastDpr = window.devicePixelRatio;
      measureFrames = 4;
      kick();
    }
    function onScroll() {
      scrollingUntil = performance.now() + 140;
      pointer.inside = false;
    }

    function ensureBackingSize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, Math.round(rect.width * dpr));
      const bh = Math.max(1, Math.round(rect.height * dpr));
      if (canvas!.width !== bw || canvas!.height !== bh) {
        canvas!.width = bw;
        canvas!.height = bh;
        fullNext = true;
        dirty = true;
      }
    }

    const baseR = Math.min(cellW, cellH) * 0.5 * dotScale;
    const glyphSize = Math.min(cellW, cellH) * 1.25 * glyphScale;
    const cellReach = Math.max(baseR * 1.5, glyphSize * 1.5) + Math.max(cellW, cellH);
    const cursorReach = radius + cellW * 1.4 + cellReach;

    function sweepTime(now: number) {
      return sweepStart < 0 ? -1 : (now - sweepStart) / 700;
    }

    function cursorBox(): Box {
      const kx = canvas!.width / width;
      const ky = canvas!.height / height;
      const x0 = Math.floor(Math.max(0, pointer.sx - cursorReach) * kx) / kx;
      const y0 = Math.floor(Math.max(0, pointer.sy - cursorReach) * ky) / ky;
      const x1 = Math.ceil(Math.min(width, pointer.sx + cursorReach) * kx) / kx;
      const y1 = Math.ceil(Math.min(height, pointer.sy + cursorReach) * ky) / ky;
      return { x0, y0, x1, y1 };
    }

    function draw(now: number, region: Box | null) {
      if (!ctx) return;
      ctx.setTransform(canvas!.width / width, 0, 0, canvas!.height / height, 0, 0);
      let cx0 = 0;
      let cx1 = cols - 1;
      let cy0 = 0;
      let cy1 = rows - 1;
      if (region) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(region.x0, region.y0, region.x1 - region.x0, region.y1 - region.y0);
        ctx.clip();
        ctx.clearRect(region.x0, region.y0, region.x1 - region.x0, region.y1 - region.y0);
        cx0 = Math.max(0, Math.floor((region.x0 - cellReach) / cellW));
        cx1 = Math.min(cols - 1, Math.ceil((region.x1 + cellReach) / cellW));
        cy0 = Math.max(0, Math.floor((region.y0 - cellReach) / cellH));
        cy1 = Math.min(rows - 1, Math.ceil((region.y1 + cellReach) / cellH));
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      const sweepT = sweepTime(now);
      const sweeping = sweepT >= 0 && sweepT < 1.4;
      const bucket = Math.floor(now / 70);
      const px = pointer.sx;
      const py = pointer.sy;
      const r2 = radius * radius;
      ctx.font = `${glyphSize}px ${glyphFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let cy = cy0; cy <= cy1; cy++) {
        let rowShift = 0;
        if (sweeping) {
          const h = hash(cy, bucket);
          if (h < 0.08) rowShift = (hash(cy + 7, bucket) - 0.5) * cellW * 6;
        }
        for (let cx = cx0; cx <= cx1; cx++) {
          const i = cy * cols + cx;
          const l = lum[i];
          let x = (cx + 0.5) * cellW + rowShift;
          let y = (cy + 0.5) * cellH;

          let f = 0;
          if (hover > 0.001) {
            const dx = x - px;
            const dy = y - py;
            const d2 = dx * dx + dy * dy;
            if (d2 < r2) {
              const d = Math.sqrt(d2);
              f = hover * (1 - smoothstep(0, radius, d));
              if (d > 0.001) {
                const push = f * cellW * 1.4;
                x += (dx / d) * push;
                y += (dy / d) * push;
              }
            }
          }

          let wave = 0;
          if (sweeping) {
            const p = (cx / cols + cy / rows) * 0.5;
            const front = sweepT - 0.2;
            wave = 1 - Math.min(1, Math.abs(p - front) / 0.18);
          }

          const lit = Math.min(1, l + f * 0.35 + wave * 0.25);
          if (lit < threshold && f < 0.2 && wave < 0.2) continue;

          const shade = 0.45 + 0.55 * lit;
          if (ink) {
            const alpha = Math.min(1, inkOpacity * shade * (1 + f * 1.2 + wave * 0.6));
            ctx.fillStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgb(${(colR[i] * shade) | 0},${(colG[i] * shade) | 0},${(colB[i] * shade) | 0})`;
          }

          const glyphMode = f > 0.3 || (wave > 0.35 && hash(i, bucket) < wave);
          if (glyphMode && lit >= threshold * 0.5) {
            const flicker = hash(i, bucket) * 0.35;
            const gi = Math.min(glyphs.length - 1, Math.max(1, Math.floor((lit + flicker) * (glyphs.length - 1))));
            ctx.fillText(glyphs[gi], x, y);
            continue;
          }
          if (lit < threshold) continue;
          const rad = baseR * Math.sqrt(lit) * (1 + f * 0.5);
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (region) ctx.restore();
      lastBucket = bucket;
    }

    function render(now: number) {
      const sweepT = sweepTime(now);
      const sweeping = sweepT >= 0 && sweepT < 1.4;
      if (fullNext || sweeping) {
        draw(now, null);
        lastBox = null;
        fullNext = sweeping;
        return;
      }
      const box = hover > 0.001 ? cursorBox() : null;
      const region =
        box && lastBox
          ? {
              x0: Math.min(box.x0, lastBox.x0),
              y0: Math.min(box.y0, lastBox.y0),
              x1: Math.max(box.x1, lastBox.x1),
              y1: Math.max(box.y1, lastBox.y1),
            }
          : box ?? lastBox;
      if (region) draw(now, region);
      lastBox = box;
    }

    function frame(now: number) {
      raf = 0;
      if (disposed || !visible) return;
      if (measureFrames > 0) {
        measureFrames--;
        ensureBackingSize();
      }

      const targetHover = pointer.inside ? 1 : 0;
      hover += (targetHover - hover) * 0.12;
      if (Math.abs(targetHover - hover) < 0.002) hover = targetHover;
      let moving = false;
      if (pointer.inside) {
        pointer.sx += (pointer.x - pointer.sx) * 0.25;
        pointer.sy += (pointer.y - pointer.sy) * 0.25;
        if (Math.abs(pointer.x - pointer.sx) < 0.01 && Math.abs(pointer.y - pointer.sy) < 0.01) {
          pointer.sx = pointer.x;
          pointer.sy = pointer.y;
        } else {
          moving = true;
        }
      }

      const sweeping = sweepStart >= 0 && now - sweepStart < 1000;
      const animating = hover > 0.001 || sweeping;
      const settling = moving || hover !== targetHover || sweeping;
      if (animating && (Math.floor(now / 70) !== lastBucket || (pointer.inside && settling))) dirty = true;
      if (!animating && lastBox) dirty = true;
      if (fullNext && sourceReady) dirty = true;
      if (sourceReady && dirty) {
        render(now);
        dirty = false;
      }

      const busy = animating || pointer.inside || lastBox !== null || (fullNext && sourceReady) || measureFrames > 0;
      if (busy) raf = requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          measureFrames = Math.max(measureFrames, 4);
          dirty = true;
          kick();
        }
      },
      { rootMargin: '100px' }
    );
    io.observe(canvas);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onPointerEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('mouseout', onMouseOut);

    return () => {
      disposed = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('mouseout', onMouseOut);
    };
  }, [
    src,
    width,
    height,
    crop,
    flipX,
    pitch,
    gain,
    threshold,
    dotScale,
    radius,
    sweepOnEnter,
    ink,
    inkOpacity,
    glyphs,
    glyphFont,
    glyphScale,
  ]);

  return <canvas ref={canvasRef} className={className} style={{ display: 'block', ...style }} />;
}
