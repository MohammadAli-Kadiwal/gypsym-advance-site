'use client';

import * as React from 'react';

export type SeasonalEffectType =
  | 'none'
  | 'winter'
  | 'christmas'
  | 'new_year'
  | 'diwali'
  | 'halloween'
  | 'spring'
  | 'autumn';

export type SeasonalIntensity = 'subtle' | 'moderate' | 'festive';
export type SeasonalSpeed = 'slow' | 'normal' | 'brisk';
export type SeasonalColorPreset = 'theme' | 'icy' | 'gold' | 'emerald' | 'rose' | 'custom';

export interface SeasonalEffectConfig {
  enabled: boolean;
  activeEffect: SeasonalEffectType;
  intensity: SeasonalIntensity;
  speed: SeasonalSpeed;
  colorPreset?: SeasonalColorPreset;
  customColor?: string;
  showDecorations: boolean;
  disableOnMobile?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  angle: number;
  spin: number;
  swayOffset: number;
  swaySpeed: number;
  kind: 'flake' | 'crystal' | 'star' | 'petal' | 'leaf' | 'ribbon' | 'spark';
  color: string;
}

const INTENSITY_COUNTS: Record<SeasonalIntensity, number> = {
  subtle: 24,
  moderate: 44,
  festive: 70,
};

const SPEED_MULTIPLIERS: Record<SeasonalSpeed, number> = {
  slow: 0.65,
  normal: 1,
  brisk: 1.45,
};

const THEME_PALETTES: Record<Exclude<SeasonalEffectType, 'none'>, string[]> = {
  // High-contrast icy blues + crisp white so snowflakes pop on both light (#f4f3ef) and dark sections
  winter: ['#38bdf8', '#0284c7', '#7dd3fc', '#bae6fd', '#ffffff'],
  christmas: ['#ef4444', '#16a34a', '#eab308', '#38bdf8', '#ffffff'],
  new_year: ['#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#facc15'],
  diwali: ['#f59e0b', '#fbbf24', '#ea580c', '#fde047', '#fb7185'],
  halloween: ['#f97316', '#9333ea', '#ea580c', '#a855f7', '#fbbf24'],
  spring: ['#f472b6', '#fb7185', '#f9a8d4', '#fbcfe8', '#e879f9'],
  autumn: ['#ea580c', '#d97706', '#dc2626', '#f59e0b', '#b45309'],
};

const COLOR_PRESET_PALETTES: Record<Exclude<SeasonalColorPreset, 'theme' | 'custom'>, string[]> = {
  icy: ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff'],
  gold: ['#d97706', '#f59e0b', '#fbbf24', '#fde047', '#fffbeb'],
  emerald: ['#059669', '#10b981', '#34d399', '#98c22a', '#d9f99d'],
  rose: ['#e11d48', '#f43f5e', '#fb7185', '#f472b6', '#ffe4e6'],
};

function resolvePalette(config: SeasonalEffectConfig): string[] {
  const preset = config.colorPreset || 'theme';
  if (preset === 'custom' && config.customColor) {
    return [config.customColor, config.customColor, '#ffffff', config.customColor];
  }
  if (preset !== 'theme' && preset !== 'custom' && COLOR_PRESET_PALETTES[preset]) {
    return COLOR_PRESET_PALETTES[preset];
  }
  if (config.activeEffect !== 'none') {
    return THEME_PALETTES[config.activeEffect];
  }
  return THEME_PALETTES.winter;
}

function drawDendriteSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  alpha: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.shadowBlur = 4;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r, 0);
    // Small crystal branches
    ctx.moveTo(r * 0.55, 0);
    ctx.lineTo(r * 0.82, r * 0.28);
    ctx.moveTo(r * 0.55, 0);
    ctx.lineTo(r * 0.82, -r * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  alpha: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.shadowBlur = 8;
  ctx.shadowColor = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    const a2 = a + Math.PI / 4;
    ctx.lineTo(Math.cos(a2) * (r * 0.32), Math.sin(a2) * (r * 0.32));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPetalOrLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  alpha: number,
  color: string,
  isLeaf: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (isLeaf) {
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r);
  } else {
    ctx.ellipse(0, 0, r * 0.55, r, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function createParticle(
  width: number,
  height: number,
  config: SeasonalEffectConfig,
  palette: string[],
  speedMult: number,
  randomY = true
): Particle {
  const effect = config.activeEffect;
  const isRising = effect === 'diwali' || effect === 'halloween';
  const y = randomY ? Math.random() * height : isRising ? height + 14 : -14;
  const color = palette[Math.floor(Math.random() * palette.length)] || '#38bdf8';

  if (effect === 'winter') {
    const isCrystal = Math.random() < 0.42;
    return {
      x: Math.random() * width,
      y,
      vx: (Math.random() - 0.5) * 0.35 * speedMult,
      vy: (0.5 + Math.random() * 0.95) * speedMult,
      size: isCrystal ? 4.5 + Math.random() * 4.5 : 2 + Math.random() * 3,
      alpha: 0.45 + Math.random() * 0.45,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.018,
      swayOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.01 + Math.random() * 0.015,
      kind: isCrystal ? 'crystal' : 'flake',
      color,
    };
  }

  if (effect === 'christmas') {
    const roll = Math.random();
    const kind = roll < 0.4 ? 'crystal' : roll < 0.72 ? 'star' : 'flake';
    return {
      x: Math.random() * width,
      y,
      vx: (Math.random() - 0.5) * 0.35 * speedMult,
      vy: (0.55 + Math.random() * 1.0) * speedMult,
      size: kind === 'crystal' ? 4.5 + Math.random() * 4 : 3 + Math.random() * 3.5,
      alpha: 0.5 + Math.random() * 0.45,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.022,
      swayOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.012 + Math.random() * 0.016,
      kind,
      color,
    };
  }

  if (effect === 'new_year') {
    const roll = Math.random();
    const kind = roll < 0.45 ? 'star' : roll < 0.8 ? 'ribbon' : 'spark';
    return {
      x: Math.random() * width,
      y,
      vx: (Math.random() - 0.5) * 0.65 * speedMult,
      vy: (0.7 + Math.random() * 1.2) * speedMult,
      size: kind === 'star' ? 4 + Math.random() * 4 : 3 + Math.random() * 4,
      alpha: 0.55 + Math.random() * 0.4,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.05,
      swayOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.018 + Math.random() * 0.02,
      kind,
      color,
    };
  }

  if (effect === 'spring') {
    return {
      x: Math.random() * width,
      y,
      vx: (0.15 + Math.random() * 0.45) * speedMult,
      vy: (0.5 + Math.random() * 0.85) * speedMult,
      size: 4 + Math.random() * 4,
      alpha: 0.5 + Math.random() * 0.4,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.03,
      swayOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.014 + Math.random() * 0.018,
      kind: 'petal',
      color,
    };
  }

  if (effect === 'autumn') {
    return {
      x: Math.random() * width,
      y,
      vx: (Math.random() - 0.3) * 0.55 * speedMult,
      vy: (0.65 + Math.random() * 0.95) * speedMult,
      size: 5 + Math.random() * 4.5,
      alpha: 0.55 + Math.random() * 0.4,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.035,
      swayOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.014 + Math.random() * 0.018,
      kind: 'leaf',
      color,
    };
  }

  // diwali & halloween rising sparks / stars
  return {
    x: Math.random() * width,
    y,
    vx: (Math.random() - 0.5) * 0.35 * speedMult,
    vy: -(0.5 + Math.random() * 0.95) * speedMult,
    size: 2.2 + Math.random() * 3.6,
    alpha: 0.5 + Math.random() * 0.45,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.02,
    swayOffset: Math.random() * Math.PI * 2,
    swaySpeed: 0.014 + Math.random() * 0.02,
    kind: Math.random() < 0.35 ? 'star' : 'spark',
    color,
  };
}

export function SeasonalEffectsOverlay({
  config,
}: {
  config?: SeasonalEffectConfig | null;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = React.useState(false);

  React.useEffect(() => {
    if (!config?.enabled || !config.activeEffect || config.activeEffect === 'none') {
      setShouldRender(false);
      return;
    }
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShouldRender(false);
      return;
    }
    if (config.disableOnMobile && window.innerWidth < 768) {
      setShouldRender(false);
      return;
    }
    setShouldRender(true);
  }, [config?.enabled, config?.activeEffect, config?.disableOnMobile]);

  React.useEffect(() => {
    if (!shouldRender || !config || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const baseCount = INTENSITY_COUNTS[config.intensity] ?? 44;
    const count = width < 768 ? Math.max(14, Math.round(baseCount * 0.5)) : baseCount;
    const speedMult = SPEED_MULTIPLIERS[config.speed] ?? 1;
    const palette = resolvePalette(config);

    const particles: Particle[] = Array.from({ length: count }, () =>
      createParticle(width, height, config, palette, speedMult, true)
    );

    let tick = 0;
    const renderFrame = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        p.x += p.vx + Math.sin(tick * p.swaySpeed + p.swayOffset) * 0.5;
        p.y += p.vy;
        p.angle += p.spin;

        const outBottom = p.vy > 0 && p.y > height + 18;
        const outTop = p.vy < 0 && p.y < -18;
        if (outBottom || outTop || p.x < -24 || p.x > width + 24) {
          particles[i] = createParticle(width, height, config, palette, speedMult, false);
          continue;
        }

        if (p.kind === 'crystal') {
          drawDendriteSnowflake(ctx, p.x, p.y, p.size, p.angle, p.alpha, p.color);
        } else if (p.kind === 'star') {
          drawFourPointStar(ctx, p.x, p.y, p.size, p.angle, p.alpha, p.color);
        } else if (p.kind === 'petal' || p.kind === 'leaf') {
          drawPetalOrLeaf(ctx, p.x, p.y, p.size, p.angle, p.alpha, p.color, p.kind === 'leaf');
        } else if (p.kind === 'ribbon') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.65, -p.size * 0.25, p.size * 1.3, p.size * 0.5);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = p.kind === 'spark' ? 8 : 3;
          ctx.shadowColor = p.kind === 'spark' ? p.color : 'rgba(15, 23, 42, 0.14)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [shouldRender, config]);

  if (!shouldRender || !config) return null;

  const decorationGradient =
    config.activeEffect === 'winter'
      ? 'from-sky-400/15 via-sky-200/5 to-transparent'
      : config.activeEffect === 'christmas'
      ? 'from-emerald-500/12 via-amber-400/5 to-transparent'
      : config.activeEffect === 'new_year'
      ? 'from-violet-500/12 via-amber-400/8 to-transparent'
      : config.activeEffect === 'diwali'
      ? 'from-amber-400/18 via-orange-300/6 to-transparent'
      : config.activeEffect === 'halloween'
      ? 'from-orange-500/15 via-purple-600/8 to-transparent'
      : config.activeEffect === 'spring'
      ? 'from-pink-400/12 via-rose-200/5 to-transparent'
      : config.activeEffect === 'autumn'
      ? 'from-amber-600/14 via-orange-400/6 to-transparent'
      : '';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[45] pointer-events-none overflow-hidden select-none"
    >
      {config.showDecorations && decorationGradient && (
        <div
          className={`absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${decorationGradient}`}
        />
      )}
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
