'use client';

import { useEffect, useRef } from 'react';

function hexToRgb(hex) {
  const clean = (hex || '').trim().replace('#', '');
  if (clean.length !== 6) return { r: 37, g: 99, b: 235 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function gauss(u, center, width, amp) {
  const d = u - center;
  return amp * Math.exp(-(d * d) / (2 * width * width));
}

// P-QRS-T complex
function ecg(u) {
  return (
    0.12 * gauss(u, 0.18, 0.025, 1) -
    0.18 * gauss(u, 0.34, 0.012, 1) +
    1.0 * gauss(u, 0.37, 0.01, 1) -
    0.32 * gauss(u, 0.41, 0.012, 1) +
    0.22 * gauss(u, 0.7, 0.05, 1)
  );
}

export default function EcgBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const palette = () => {
      const { r, g, b } = hexToRgb(
        getComputedStyle(document.documentElement).getPropertyValue('--primary')
      );
      return { r, g, b };
    };

    const drawRow = (t, baseline, amp, period, speed, offset, p) => {
      const sweepX = ((t * speed + offset) % (width + 240)) - 120;
      const trail = Math.min(width * 0.55, 460);
      const startX = Math.max(-20, sweepX - trail);
      if (sweepX <= -20) return;

      const grad = ctx.createLinearGradient(startX, 0, sweepX, 0);
      grad.addColorStop(0, `rgba(${p.r}, ${p.g}, ${p.b}, 0)`);
      grad.addColorStop(0.7, `rgba(${p.r}, ${p.g}, ${p.b}, 0.28)`);
      grad.addColorStop(1, `rgba(${p.r}, ${p.g}, ${p.b}, 0.85)`);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.shadowColor = `rgba(${p.r}, ${p.g}, ${p.b}, 0.6)`;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      let started = false;
      for (let x = startX; x <= sweepX; x += 2) {
        const u = (((x % period) + period) % period) / period;
        const y = baseline - ecg(u) * amp;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();

      const headU = (((sweepX % period) + period) % period) / period;
      const headY = baseline - ecg(headU) * amp;
      const hg = ctx.createRadialGradient(sweepX, headY, 0, sweepX, headY, 14);
      hg.addColorStop(0, `rgba(${p.r}, ${p.g}, ${p.b}, 0.95)`);
      hg.addColorStop(1, `rgba(${p.r}, ${p.g}, ${p.b}, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(sweepX, headY, 14, 0, Math.PI * 2);
      ctx.fill();
    };

    const render = (t) => {
      ctx.clearRect(0, 0, width, height);
      const p = palette();
      const amp = Math.min(height * 0.1, 96);
      drawRow(t, height * 0.3, amp, 260, 0.085, 0, p);
      drawRow(t, height * 0.74, amp, 300, 0.07, 220, p);
    };

    const frame = (t) => {
      render(t);
      raf = requestAnimationFrame(frame);
    };

    resize();
    if (reduce) {
      render(0);
    } else {
      raf = requestAnimationFrame(frame);
    }
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        display: 'block',
      }}
    />
  );
}