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
export type SeasonalParticleMode = 'preset' | 'custom';
export type SeasonalParticleSize = 'small' | 'medium' | 'large';
export type SeasonalParticleOpacity = 'subtle' | 'medium' | 'vivid';

export interface SeasonalEffectConfig {
  enabled: boolean;
  activeEffect: SeasonalEffectType;
  intensity: SeasonalIntensity;
  speed: SeasonalSpeed;
  colorPreset?: SeasonalColorPreset;
  customColor?: string;
  showDecorations: boolean;
  disableOnMobile?: boolean;
  particleMode?: SeasonalParticleMode;
  customParticleImage?: string | null;
  particleSize?: SeasonalParticleSize;
  particleOpacity?: SeasonalParticleOpacity;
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
  spriteIndex: number;
  color: string;
}

const INTENSITY_COUNTS: Record<SeasonalIntensity, number> = {
  subtle: 22,
  moderate: 38,
  festive: 60,
};

const SPEED_MULTIPLIERS: Record<SeasonalSpeed, number> = {
  slow: 0.65,
  normal: 1,
  brisk: 1.45,
};

const SIZE_MULTIPLIERS: Record<SeasonalParticleSize, number> = {
  small: 0.72,
  medium: 1,
  large: 1.45,
};

const OPACITY_MULTIPLIERS: Record<SeasonalParticleOpacity, number> = {
  subtle: 0.55,
  medium: 0.85,
  vivid: 1,
};

const THEME_PALETTES: Record<Exclude<SeasonalEffectType, 'none'>, string[]> = {
  winter: ['#38bdf8', '#0284c7', '#7dd3fc', '#bae6fd', '#e0f2fe'],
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

function svgToImage(svg: string): HTMLImageElement {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return img;
}

function buildEffectSprites(effect: Exclude<SeasonalEffectType, 'none'>, palette: string[]): HTMLImageElement[] {
  const c0 = palette[0] || '#38bdf8';
  const c1 = palette[1] || c0;
  const c2 = palette[2] || c0;
  const c3 = palette[3] || c0;

  if (effect === 'winter') {
    return [c0, c1, c2].map((c) =>
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M32 4v56M7.75 18l48.5 28M56.25 18L7.75 46M24 10l8 8 8-8M24 54l8-8 8 8M11 25l10-3-3-10M53 39l-10 3 3 10M11 39l10 3-3 10M53 25l-10-3 3-10"/><circle cx="32" cy="32" r="5" fill="${c}" fill-opacity="0.35"/></svg>`)
    );
  }

  if (effect === 'christmas') {
    return [
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="${c3}" stroke-width="3.2" stroke-linecap="round"><path d="M32 6v52M9.5 19l45 26M54.5 19l-45 26M25 12l7 7 7-7M25 52l7-7 7 7"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="27" y="6" width="10" height="7" rx="2" fill="#eab308"/><circle cx="32" cy="36" r="20" fill="${c0}"/><path d="M22 26c3-4 8-6 13-5" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.7"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 4l6.5 19.5H59l-16.5 12 6.5 19.5L32 43 15 55l6.5-19.5L5 23.5h20.5z" fill="${c2}"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6L14 30h10L10 50h44L40 30h10z" fill="${c1}"/><rect x="28" y="50" width="8" height="9" rx="1.5" fill="#78350f"/></svg>`),
    ];
  }

  if (effect === 'new_year') {
    return [
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 4l6 20 20 6-20 6-6 20-6-20-20-6 20-6z" fill="${c0}"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M14 12c10 0 14 14 24 14s12-10 16-10v14c-6 0-8 10-18 10S22 26 14 26z" fill="${c1}"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="14" y="20" width="36" height="16" rx="4" transform="rotate(-22 32 28)" fill="${c2}"/></svg>`),
    ];
  }

  if (effect === 'diwali') {
    return [
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 8c6 9 9 14 9 19a9 9 0 11-18 0c0-5 3-10 9-19z" fill="#fde047"/><path d="M32 15c3 5 4.5 8 4.5 11a4.5 4.5 0 11-9 0c0-3 1.5-6 4.5-11z" fill="#fb923c"/><path d="M12 36c0 11 9 18 20 18s20-7 20-18H12z" fill="${c2}"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 4l5.5 22.5L60 32l-22.5 5.5L32 60l-5.5-22.5L4 32l22.5-5.5z" fill="${c1}"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="14" fill="${c0}" fill-opacity="0.85"/><circle cx="32" cy="32" r="7" fill="#fef08a"/></svg>`),
    ];
  }

  if (effect === 'halloween') {
    return [
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="29" y="8" width="6" height="10" rx="2" fill="#15803d"/><ellipse cx="32" cy="36" rx="22" ry="18" fill="${c0}"/><polygon points="22,30 27,36 18,36" fill="#1e1b4b"/><polygon points="42,30 46,36 37,36" fill="#1e1b4b"/><path d="M21 43q11 7 22 0" stroke="#1e1b4b" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 28c-6-10-18-12-26-4 5 2 8 6 8 11 4-2 8-1 11 3 3-3 5-3 7-1 2-2 4-2 7 1 3-4 7-5 11-3 0-5 3-9 8-11-8-8-20-6-26 4z" fill="${c1}"/></svg>`),
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 10c-11 0-18 8-18 20v22l6-5 6 5 6-5 6 5 6-5 6 5V30c0-12-7-20-18-20z" fill="#f8fafc" fill-opacity="0.9"/><circle cx="26" cy="28" r="3" fill="#0f172a"/><circle cx="38" cy="28" r="3" fill="#0f172a"/></svg>`),
    ];
  }

  if (effect === 'spring') {
    return [c0, c1, c2].map((c) =>
      svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="${c}"><ellipse cx="32" cy="17" rx="8" ry="13"/><ellipse cx="46" cy="28" rx="8" ry="13" transform="rotate(72 46 28)"/><ellipse cx="41" cy="45" rx="8" ry="13" transform="rotate(144 41 45)"/><ellipse cx="23" cy="45" rx="8" ry="13" transform="rotate(216 23 45)"/><ellipse cx="18" cy="28" rx="8" ry="13" transform="rotate(288 18 28)"/></g><circle cx="32" cy="32" r="5.5" fill="#fde047"/></svg>`)
    );
  }

  // autumn
  return [c0, c1, c2].map((c) =>
    svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6l5 13 12-5-5 13 12 4-11 8 4 10-14-3v12h-6V46l-14 3 4-10-11-8 12-4-5-13 12 5z" fill="${c}"/></svg>`)
  );
}

function createParticle(
  width: number,
  height: number,
  config: SeasonalEffectConfig,
  palette: string[],
  spriteCount: number,
  speedMult: number,
  sizeMult: number,
  randomY = true
): Particle {
  const effect = config.activeEffect;
  const isRising = effect === 'diwali' || effect === 'halloween';
  const y = randomY ? Math.random() * height : isRising ? height + 24 : -24;
  const color = palette[Math.floor(Math.random() * palette.length)] || '#38bdf8';

  return {
    x: Math.random() * width,
    y,
    vx: (Math.random() - 0.5) * (effect === 'new_year' ? 0.7 : 0.4) * speedMult,
    vy: (isRising ? -1 : 1) * (0.55 + Math.random() * 0.9) * speedMult,
    size: (11 + Math.random() * 10) * sizeMult,
    alpha: 0.58 + Math.random() * 0.37,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.028,
    swayOffset: Math.random() * Math.PI * 2,
    swaySpeed: 0.012 + Math.random() * 0.018,
    spriteIndex: Math.floor(Math.random() * Math.max(1, spriteCount)),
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
    if (!shouldRender || !config || !canvasRef.current || config.activeEffect === 'none') return;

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

    const baseCount = INTENSITY_COUNTS[config.intensity] ?? 38;
    const count = width < 768 ? Math.max(12, Math.round(baseCount * 0.5)) : baseCount;
    const speedMult = SPEED_MULTIPLIERS[config.speed] ?? 1;
    const sizeMult = SIZE_MULTIPLIERS[config.particleSize || 'medium'] ?? 1;
    const opacityMult = OPACITY_MULTIPLIERS[config.particleOpacity || 'medium'] ?? 0.85;
    const palette = resolvePalette(config);

    let sprites: HTMLImageElement[] = [];
    if (config.particleMode === 'custom' && config.customParticleImage) {
      const customImg = new Image();
      if (config.customParticleImage.startsWith('http')) {
        customImg.crossOrigin = 'anonymous';
      }
      customImg.src = config.customParticleImage;
      sprites = [customImg];
    } else {
      sprites = buildEffectSprites(config.activeEffect, palette);
    }

    const particles: Particle[] = Array.from({ length: count }, () =>
      createParticle(width, height, config, palette, sprites.length, speedMult, sizeMult, true)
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
        p.x += p.vx + Math.sin(tick * p.swaySpeed + p.swayOffset) * 0.55;
        p.y += p.vy;
        p.angle += p.spin;

        const outBottom = p.vy > 0 && p.y > height + 28;
        const outTop = p.vy < 0 && p.y < -28;
        if (outBottom || outTop || p.x < -36 || p.x > width + 36) {
          particles[i] = createParticle(
            width,
            height,
            config,
            palette,
            sprites.length,
            speedMult,
            sizeMult,
            false
          );
          continue;
        }

        const sprite = sprites[p.spriteIndex % sprites.length];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = Math.min(1, p.alpha * opacityMult);
        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
          const half = p.size;
          ctx.drawImage(sprite, -half, -half, half * 2, half * 2);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, p.size * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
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
