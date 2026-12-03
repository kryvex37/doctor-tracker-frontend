'use client';

import { useEffect, useRef } from 'react';

const NODE = 'rgba(56, 189, 248, 0.9)';
const LINK = 'rgba(56, 189, 248, 0.15)';
const TEAL = '20, 184, 166';
const CYAN = '56, 189, 248';

function hexToRgb(hex) {
  const clean = (hex || '').trim().replace('#', '');
  if (clean.length !== 6) return { r: 13, g: 148, b: 136 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

let PAL = { node: NODE, link: LINK, teal: TEAL, cyan: CYAN };

function gauss(u, center, width, amp) {
  const d = u - center;
  return amp * Math.exp(-(d * d) / (2 * width * width));
}

// Normalized ECG shape for a single beat, u in [0,1).
function ecg(u) {
  return (
    0.15 * gauss(u, 0.15, 0.03, 1) -
    0.2 * gauss(u, 0.33, 0.012, 1) +
    1.0 * gauss(u, 0.37, 0.01, 1) -
    0.35 * gauss(u, 0.42, 0.012, 1) +
    0.25 * gauss(u, 0.68, 0.05, 1)
  );
}

export default function MedicalBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nodes = [];
    const rings = [];
    let lastRing = 0;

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

    const seedNodes = () => {
      nodes.length = 0;
      const count = 28;
      for (let i = 0; i < count; i += 1) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: 1.4 + Math.random() * 1.8,
        });
      }
    };

    const drawNodes = (t) => {
      // links
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130) {
            ctx.strokeStyle = PAL.link;
            ctx.globalAlpha = 1 - dist / 130;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      // nodes
      nodes.forEach((n) => {
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 6);
        g.addColorStop(0, PAL.node);
        g.addColorStop(1, `rgba(${PAL.cyan}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // pulse rings
      if (t - lastRing > 1400 && nodes.length) {
        lastRing = t;
        const n = nodes[Math.floor(Math.random() * nodes.length)];
        rings.push({ x: n.x, y: n.y, r: 4, alpha: 0.6 });
      }
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const ring = rings[i];
        ring.r += 1.4;
        ring.alpha -= 0.012;
        if (ring.alpha <= 0) {
          rings.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${PAL.cyan}, ${ring.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const drawEcg = (t) => {
      const rows = [
        { baseline: height * 0.3, amp: Math.min(height * 0.1, 96), period: 260, speed: 0.085, offset: 0 },
        { baseline: height * 0.74, amp: Math.min(height * 0.1, 96), period: 300, speed: 0.07, offset: 220 },
      ];
      rows.forEach((row) => {
        const { baseline, amp, period, speed, offset } = row;
        const sweepX = ((t * speed + offset) % (width + 240)) - 120;
        const trail = Math.min(width * 0.55, 460);
        const headU = (((sweepX % period) + period) % period) / period;
        const headY = baseline - ecg(headU) * amp;

        const startX = Math.max(-20, sweepX - trail);
        if (sweepX > -20) {
          const grad = ctx.createLinearGradient(startX, 0, sweepX, 0);
          grad.addColorStop(0, `rgba(${PAL.teal}, 0)`);
          grad.addColorStop(0.7, `rgba(${PAL.teal}, 0.4)`);
          grad.addColorStop(1, `rgba(${PAL.cyan}, 0.95)`);

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, width, height);
          ctx.clip();
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.shadowColor = `rgba(${PAL.cyan}, 0.7)`;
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

          const hg = ctx.createRadialGradient(sweepX, headY, 0, sweepX, headY, 14);
          hg.addColorStop(0, `rgba(${PAL.cyan}, 0.95)`);
          hg.addColorStop(1, `rgba(${PAL.cyan}, 0)`);
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(sweepX, headY, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };

    const frame = (t) => {
      const cs = getComputedStyle(document.documentElement);
      const { r, g, b } = hexToRgb(cs.getPropertyValue('--primary'));
      PAL = {
        node: `rgba(${r}, ${g}, ${b}, 0.9)`,
        link: `rgba(${r}, ${g}, ${b}, 0.15)`,
        teal: `${r}, ${g}, ${b}`,
        cyan: `${r}, ${g}, ${b}`,
      };

      ctx.clearRect(0, 0, width, height);

      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      });
      drawNodes(t);
      drawEcg(t);

      if (!reduce) {
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    seedNodes();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(frame);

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
        display: 'block',
      }}
    />
  );
}