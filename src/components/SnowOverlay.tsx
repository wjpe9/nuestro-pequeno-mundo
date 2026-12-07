import { useEffect, useRef } from 'react';
import { getSnowParticleCount } from '../themes/themeRegistry';
import type { ThemeDefinition, ThemeSettings } from '../types/world';

interface SnowOverlayProps {
  theme: ThemeDefinition;
  settings: ThemeSettings;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  rotation: number;
  spin: number;
  opacity: number;
  kind: 'crystal' | 'flake' | 'bokeh';
}

function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  opacity: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = `rgba(255, 250, 240, ${Math.min(0.85, opacity + 0.15)})`;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

export function SnowOverlay({ theme, settings }: SnowOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (theme.ambientEffect !== 'snow' || !settings.animationsEnabled) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = getSnowParticleCount(settings);
    const speedFactor = settings.animationIntensity === 'suave' ? 0.65 : 1.05;

    const flakes: Snowflake[] = Array.from({ length: count }, (_, idx) => {
      const kind: Snowflake['kind'] =
        idx % 7 === 0 ? 'crystal' : idx % 4 === 0 ? 'bokeh' : 'flake';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius:
          kind === 'crystal'
            ? 5.5 + Math.random() * 3.5
            : kind === 'bokeh'
            ? 3.2 + Math.random() * 3.5
            : 1.8 + Math.random() * 2.5,
        speedY: (0.35 + Math.random() * 0.6) * speedFactor,
        driftX: (Math.random() - 0.5) * 0.3,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.01,
        opacity: 0.4 + Math.random() * 0.45,
        kind,
      };
    });

    let tick = 0;
    const draw = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.y += flake.speedY;
        flake.x += flake.driftX + Math.sin(tick + flake.phase) * 0.35;
        flake.rotation += flake.spin;

        if (flake.y > height + 12) {
          flake.y = -12;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 12) flake.x = -12;
        if (flake.x < -12) flake.x = width + 12;

        if (flake.kind === 'crystal') {
          drawCrystalFlake(ctx, flake.x, flake.y, flake.radius, flake.rotation, flake.opacity);
        } else if (flake.kind === 'bokeh') {
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(244, 213, 141, ${flake.opacity * 0.42})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 253, 248, ${Math.min(0.92, flake.opacity + 0.2)})`;
          ctx.fill();
        }
      }

      animationId = window.requestAnimationFrame(draw);
    };

    animationId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, [theme.ambientEffect, settings.animationsEnabled, settings.animationIntensity, settings.snowDensity]);

  if (theme.ambientEffect !== 'snow' || !settings.animationsEnabled) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      data-testid="snow-overlay"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
