'use client';

import * as React from 'react';
import {
  Sparkles,
  Snowflake,
  TreePine,
  Ghost,
  Flame,
  PartyPopper,
  Flower2,
  Leaf,
  Ban,
  Save,
  Eye,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Palette,
  Upload,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import { settingsService } from '@/services/settings.service';
import { useRealtimeEvent } from '@/lib/realtime-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AdminContentContainer, AdminPageHeader, AdminPageLoadingState } from '@/components/layout/admin-page';

type SeasonalEffectType =
  | 'none'
  | 'winter'
  | 'christmas'
  | 'new_year'
  | 'diwali'
  | 'halloween'
  | 'spring'
  | 'autumn';

type SeasonalIntensity = 'subtle' | 'moderate' | 'festive';
type SeasonalSpeed = 'slow' | 'normal' | 'brisk';
type SeasonalColorPreset = 'theme' | 'icy' | 'gold' | 'emerald' | 'rose' | 'custom';
type SeasonalParticleMode = 'preset' | 'custom';
type SeasonalParticleSize = 'small' | 'medium' | 'large';
type SeasonalParticleOpacity = 'subtle' | 'medium' | 'vivid';

interface SeasonalEffectConfig {
  enabled: boolean;
  activeEffect: SeasonalEffectType;
  intensity: SeasonalIntensity;
  speed: SeasonalSpeed;
  colorPreset: SeasonalColorPreset;
  customColor: string;
  showDecorations: boolean;
  disableOnMobile: boolean;
  particleMode: SeasonalParticleMode;
  customParticleImage: string | null;
  particleSize: SeasonalParticleSize;
  particleOpacity: SeasonalParticleOpacity;
}

const DEFAULT_CONFIG: SeasonalEffectConfig = {
  enabled: false,
  activeEffect: 'winter',
  intensity: 'moderate',
  speed: 'normal',
  colorPreset: 'theme',
  customColor: '#38bdf8',
  showDecorations: true,
  disableOnMobile: false,
  particleMode: 'preset',
  customParticleImage: null,
  particleSize: 'medium',
  particleOpacity: 'medium',
};

const EFFECT_PRESETS: Array<{
  id: SeasonalEffectType;
  name: string;
  tagline: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: 'winter',
    name: 'Winter Season',
    tagline: '6-Point Snowflakes & Frost',
    description: 'Crystalline dendrite snowflakes, gentle drift, and frosted-ice ambient shimmer.',
    icon: Snowflake,
    accent: 'text-sky-600 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-950/50 dark:border-sky-800',
  },
  {
    id: 'christmas',
    name: 'Christmas',
    tagline: 'Snowfall & Festive Stars',
    description: 'Crisp winter snowfall blended with warm crimson, gold, and emerald holiday stars.',
    icon: TreePine,
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/50 dark:border-emerald-800',
  },
  {
    id: 'new_year',
    name: 'New Year',
    tagline: 'Celebration Confetti & Stars',
    description: 'Shimmering celebration ribbons and twinkling golden-violet party stars.',
    icon: PartyPopper,
    accent: 'text-violet-600 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-950/50 dark:border-violet-800',
  },
  {
    id: 'diwali',
    name: 'Diwali',
    tagline: 'Golden Diya Sparks',
    description: 'Rising warm golden diya sparks and soft amber festive starlight.',
    icon: Flame,
    accent: 'text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950/50 dark:border-amber-800',
  },
  {
    id: 'halloween',
    name: 'Halloween',
    tagline: 'Twilight Embers & Dusk',
    description: 'Floating autumn embers and glowing orange-violet orbs over a twilight tint.',
    icon: Ghost,
    accent: 'text-orange-600 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-950/50 dark:border-orange-800',
  },
  {
    id: 'spring',
    name: 'Spring Blossom',
    tagline: 'Sakura Petals Drift',
    description: 'Soft pink cherry blossom petals gently tumbling across the viewport.',
    icon: Flower2,
    accent: 'text-pink-600 bg-pink-50 border-pink-200 dark:text-pink-400 dark:bg-pink-950/50 dark:border-pink-800',
  },
  {
    id: 'autumn',
    name: 'Autumn Leaves',
    tagline: 'Falling Harvest Foliage',
    description: 'Crisp amber, crimson, and golden autumn leaves rotating as they fall.',
    icon: Leaf,
    accent: 'text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-950/50 dark:border-red-800',
  },
  {
    id: 'none',
    name: 'No Effect',
    tagline: 'Standard Appearance',
    description: 'Disable all seasonal overlays while keeping your saved preferences.',
    icon: Ban,
    accent: 'text-slate-500 bg-slate-100 border-slate-200 dark:text-slate-400 dark:bg-slate-900 dark:border-slate-800',
  },
];

const EFFECT_COLOR_DEFAULTS: Record<
  SeasonalEffectType,
  { colorPreset: SeasonalColorPreset; customColor: string; uiHex: string; uiTint: string }
> = {
  winter: { colorPreset: 'icy', customColor: '#38bdf8', uiHex: '#0284c7', uiTint: 'rgba(2, 132, 199, 0.08)' },
  christmas: { colorPreset: 'emerald', customColor: '#10b981', uiHex: '#16a34a', uiTint: 'rgba(22, 163, 74, 0.08)' },
  new_year: { colorPreset: 'theme', customColor: '#f59e0b', uiHex: '#7c3aed', uiTint: 'rgba(124, 58, 237, 0.08)' },
  diwali: { colorPreset: 'gold', customColor: '#f59e0b', uiHex: '#d97706', uiTint: 'rgba(217, 119, 6, 0.08)' },
  halloween: { colorPreset: 'theme', customColor: '#f97316', uiHex: '#ea580c', uiTint: 'rgba(234, 88, 12, 0.08)' },
  spring: { colorPreset: 'rose', customColor: '#f472b6', uiHex: '#db2777', uiTint: 'rgba(219, 39, 119, 0.08)' },
  autumn: { colorPreset: 'theme', customColor: '#ea580c', uiHex: '#c2410c', uiTint: 'rgba(194, 65, 12, 0.08)' },
  none: { colorPreset: 'theme', customColor: '#38bdf8', uiHex: '#475569', uiTint: 'rgba(71, 85, 105, 0.06)' },
};

const COLOR_PRESETS: Array<{ id: SeasonalColorPreset; label: string; swatch: string }> = [
  { id: 'theme', label: 'Theme Default', swatch: 'linear-gradient(135deg, #38bdf8, #f59e0b)' },
  { id: 'icy', label: 'Icy Blue', swatch: '#38bdf8' },
  { id: 'gold', label: 'Festive Gold', swatch: '#f59e0b' },
  { id: 'emerald', label: 'Emerald Lime', swatch: '#10b981' },
  { id: 'rose', label: 'Rose Pink', swatch: '#f43f5e' },
  { id: 'custom', label: 'Custom Hex', swatch: '' },
];

const THEME_PALETTES: Record<Exclude<SeasonalEffectType, 'none'>, string[]> = {
  winter: ['#38bdf8', '#0284c7', '#7dd3fc', '#bae6fd', '#ffffff'],
  christmas: ['#ef4444', '#16a34a', '#eab308', '#38bdf8', '#ffffff'],
  new_year: ['#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#facc15'],
  diwali: ['#f59e0b', '#fbbf24', '#ea580c', '#fde047', '#fb7185'],
  halloween: ['#f97316', '#9333ea', '#ea580c', '#a855f7', '#fbbf24'],
  spring: ['#f472b6', '#fb7185', '#f9a8d4', '#fbcfe8', '#e879f9'],
  autumn: ['#ea580c', '#d97706', '#dc2626', '#f59e0b', '#b45309'],
};

const PRESET_PALETTES: Record<Exclude<SeasonalColorPreset, 'theme' | 'custom'>, string[]> = {
  icy: ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff'],
  gold: ['#d97706', '#f59e0b', '#fbbf24', '#fde047', '#fffbeb'],
  emerald: ['#059669', '#10b981', '#34d399', '#98c22a', '#d9f99d'],
  rose: ['#e11d48', '#f43f5e', '#fb7185', '#f472b6', '#ffe4e6'],
};

function resolvePalette(config: SeasonalEffectConfig): string[] {
  if (config.colorPreset === 'custom') {
    return [config.customColor, config.customColor, '#ffffff', config.customColor];
  }
  if (config.colorPreset !== 'theme' && PRESET_PALETTES[config.colorPreset]) {
    return PRESET_PALETTES[config.colorPreset];
  }
  return config.activeEffect !== 'none' ? THEME_PALETTES[config.activeEffect] : THEME_PALETTES.winter;
}

function svgToImage(svg: string): HTMLImageElement {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return img;
}

function buildPreviewSprites(effect: Exclude<SeasonalEffectType, 'none'>, palette: string[]): HTMLImageElement[] {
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
  return [c0, c1, c2].map((c) =>
    svgToImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6l5 13 12-5-5 13 12 4-11 8 4 10-14-3v12h-6V46l-14 3 4-10-11-8 12-4-5-13 12 5z" fill="${c}"/></svg>`)
  );
}

function SeasonalPreviewCanvas({
  config,
  darkPreview,
}: {
  config: SeasonalEffectConfig;
  darkPreview: boolean;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!config.enabled || config.activeEffect === 'none') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const count = config.intensity === 'subtle' ? 18 : config.intensity === 'festive' ? 42 : 28;
    const speedMult = config.speed === 'slow' ? 0.65 : config.speed === 'brisk' ? 1.45 : 1;
    const sizeMult = config.particleSize === 'small' ? 0.72 : config.particleSize === 'large' ? 1.42 : 1;
    const opacityMult = config.particleOpacity === 'subtle' ? 0.55 : config.particleOpacity === 'vivid' ? 1 : 0.85;
    const palette = resolvePalette(config);
    const isRising = config.activeEffect === 'diwali' || config.activeEffect === 'halloween';

    let sprites: HTMLImageElement[] = [];
    if (config.particleMode === 'custom' && config.customParticleImage) {
      const customImg = new Image();
      if (config.customParticleImage.startsWith('http')) {
        customImg.crossOrigin = 'anonymous';
      }
      customImg.src = config.customParticleImage;
      sprites = [customImg];
    } else {
      sprites = buildPreviewSprites(config.activeEffect, palette);
    }

    const particles = Array.from({ length: count }, (_, idx) => {
      const color = palette[Math.floor(Math.random() * palette.length)] || '#38bdf8';
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.45 * speedMult,
        vy: (isRising ? -1 : 1) * (0.5 + Math.random() * 0.9) * speedMult,
        size: (9 + Math.random() * 8) * sizeMult,
        alpha: 0.6 + Math.random() * 0.35,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.03,
        swayOffset: Math.random() * Math.PI * 2,
        spriteIndex: idx % Math.max(1, sprites.length),
        color,
      };
    });

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick * 0.02 + p.swayOffset) * 0.45;
        p.y += p.vy;
        p.angle += p.spin;

        if (p.vy > 0 && p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        } else if (p.vy < 0 && p.y < -20) {
          p.y = canvas.height + 20;
          p.x = Math.random() * canvas.width;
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
          ctx.arc(0, 0, Math.max(2, p.size * 0.3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [config]);

  const topGradient =
    config.enabled && config.showDecorations
      ? config.activeEffect === 'winter'
        ? 'from-sky-400/25 via-sky-200/10 to-transparent'
        : config.activeEffect === 'christmas'
        ? 'from-emerald-400/25 via-amber-300/10 to-transparent'
        : config.activeEffect === 'new_year'
        ? 'from-violet-500/25 via-amber-400/10 to-transparent'
        : config.activeEffect === 'diwali'
        ? 'from-amber-400/30 via-yellow-300/10 to-transparent'
        : config.activeEffect === 'halloween'
        ? 'from-orange-500/25 via-purple-600/10 to-transparent'
        : config.activeEffect === 'spring'
        ? 'from-pink-400/25 via-rose-200/10 to-transparent'
        : config.activeEffect === 'autumn'
        ? 'from-amber-500/25 via-orange-300/10 to-transparent'
        : ''
      : '';

  return (
    <div
      className={`relative h-72 w-full overflow-hidden rounded-xl border border-border transition-colors ${
        darkPreview ? 'bg-slate-950 text-white' : 'bg-[#f4f3ef] text-slate-900'
      }`}
    >
      {topGradient && (
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${topGradient}`} />
      )}
      <canvas ref={canvasRef} width={560} height={288} className="absolute inset-0 h-full w-full pointer-events-none" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center pointer-events-none">
        <span className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-65">
          Gypsym Technology · Live Preview
        </span>
        <h3 className="mt-2 text-xl font-bold tracking-tight">
          Enterprise Commerce &amp; AI Architecture
        </h3>
        <p className="mt-1.5 max-w-sm text-xs opacity-75">
          {config.enabled && config.activeEffect !== 'none'
            ? `Active: ${EFFECT_PRESETS.find((e) => e.id === config.activeEffect)?.name} (${config.intensity} · ${config.speed})`
            : 'Enable an effect or click any preset card to preview.'}
        </p>
      </div>
    </div>
  );
}

export default function SeasonalEffectsPage() {
  const [config, setConfig] = React.useState<SeasonalEffectConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [darkPreview, setDarkPreview] = React.useState(true);
  const [statusMessage, setStatusMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const particleFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadSettings = React.useCallback(() => {
    return settingsService
      .getSeasonalEffects()
      .then((res: any) => {
        const raw = res?.data || res;
        const data = raw?.value && typeof raw.value === 'object' ? raw.value : raw;
        if (data && typeof data === 'object' && 'activeEffect' in data) {
          setConfig({ ...DEFAULT_CONFIG, ...data });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useRealtimeEvent(['settings'], () => {
    loadSettings();
  });

  const handleParticleFileUpload = (file: File) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setStatusMessage({
        type: 'error',
        text: 'Particle graphic must be under 1MB (SVG or transparent PNG recommended).',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        setConfig((prev) => ({
          ...prev,
          particleMode: 'custom',
          customParticleImage: result,
        }));
        setStatusMessage({
          type: 'success',
          text: `Loaded custom graphic (${file.name}). Click Save & Publish to apply live.`,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const payload = {
        ...config,
        enabled: config.activeEffect === 'none' ? false : config.enabled,
      };
      const updated = await settingsService.updateSeasonalEffects(payload);
      const raw = updated?.data || updated;
      const data = raw?.value && typeof raw.value === 'object' ? raw.value : raw;
      if (data && typeof data === 'object' && 'activeEffect' in data) {
        setConfig({ ...DEFAULT_CONFIG, ...data });
      } else {
        setConfig(payload);
      }
      setStatusMessage({
        type: 'success',
        text: 'Seasonal & festival effect settings saved and published to the live website.',
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Failed to save seasonal effect settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminContentContainer variant="standard">
        <AdminPageLoadingState message="Loading seasonal effect configuration..." />
      </AdminContentContainer>
    );
  }

  const activeTheme = EFFECT_COLOR_DEFAULTS[config.activeEffect] || EFFECT_COLOR_DEFAULTS.winter;
  const activeUiHex =
    config.colorPreset === 'custom'
      ? config.customColor
      : config.colorPreset === 'icy'
      ? '#0284c7'
      : config.colorPreset === 'gold'
      ? '#d97706'
      : config.colorPreset === 'emerald'
      ? '#16a34a'
      : config.colorPreset === 'rose'
      ? '#db2777'
      : activeTheme.uiHex;

  return (
    <AdminContentContainer variant="standard">
      <AdminPageHeader
        title="Seasonal & Festival Effects"
        description="Enable, customize colours, and preview Winter, Christmas, New Year, Diwali, Halloween, Spring, or Autumn overlays."
        status={
          <div
            className="flex items-center gap-1.5 text-xs font-mono tracking-wider uppercase"
            style={{ color: activeUiHex }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{config.enabled ? config.activeEffect.replace('_', ' ') : 'Disabled'}</span>
          </div>
        }
        actions={
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors hover:bg-muted/40">
              <Switch
                checked={config.enabled}
                onCheckedChange={(checked) =>
                  setConfig((prev) => ({
                    ...prev,
                    enabled: checked,
                    activeEffect: checked && prev.activeEffect === 'none' ? 'winter' : prev.activeEffect,
                  }))
                }
                style={config.enabled ? { backgroundColor: activeUiHex } : undefined}
              />
              <span>{config.enabled ? 'Enabled' : 'Disabled'}</span>
            </label>

            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              size="sm"
              className="gap-2 shadow-xs cursor-pointer border-0 text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: activeUiHex }}
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
            </Button>
          </div>
        }
      />

      {statusMessage && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'border-red-500/30 bg-red-500/10 text-red-500'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Balanced 2x4 Effect Grid + Color & Speed Controls */}
        <div className="xl:col-span-7 space-y-6">
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-6">
            <CardHeader className="p-0 border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-foreground">
                    Select Active Effect (One at a Time)
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground mt-0.5">
                    Choose a seasonal or festival overlay to display across the public website.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {config.enabled ? config.activeEffect.replace('_', ' ').toUpperCase() : 'INACTIVE'}
                </Badge>
              </div>
            </CardHeader>

            {/* Balanced 2x4 Grid (8 cards = zero empty space) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {EFFECT_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const isSelected = config.activeEffect === preset.id;
                const presetTheme = EFFECT_COLOR_DEFAULTS[preset.id];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const defaults = EFFECT_COLOR_DEFAULTS[preset.id];
                      setConfig((prev) => ({
                        ...prev,
                        activeEffect: preset.id,
                        enabled: preset.id === 'none' ? false : true,
                        colorPreset: defaults.colorPreset,
                        customColor: defaults.customColor,
                      }));
                    }}
                    style={
                      isSelected
                        ? {
                            borderColor: presetTheme.uiHex,
                            backgroundColor: presetTheme.uiTint,
                            boxShadow: `0 0 0 1px ${presetTheme.uiHex}`,
                          }
                        : undefined
                    }
                    className={`text-left rounded-xl border p-4 transition-all ${
                      isSelected
                        ? 'shadow-xs'
                        : 'border-border bg-card hover:bg-muted/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${preset.accent}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      {isSelected && (
                        <Badge
                          className="text-[10px] border-0 text-white"
                          style={{ backgroundColor: presetTheme.uiHex }}
                        >
                          Selected
                        </Badge>
                      )}
                    </div>
                    <div className="mt-3 font-semibold text-sm">{preset.name}</div>
                    <div
                      className="text-[11px] font-semibold mt-0.5"
                      style={{ color: presetTheme.uiHex }}
                    >
                      {preset.tagline}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Color Palette & Motion Controls */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-6">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" />
                <span>Colour Palette &amp; Effect Settings</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Customize particle colours, density, speed, and mobile behavior.
              </CardDescription>
            </CardHeader>

            {/* Colour Presets + Custom Color Picker */}
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-2">
                Particle Colour Theme
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {COLOR_PRESETS.map((cp) => {
                  const active = config.colorPreset === cp.id;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, colorPreset: cp.id }))}
                      style={
                        active
                          ? {
                              borderColor: activeUiHex,
                              boxShadow: `0 0 0 1px ${activeUiHex}`,
                            }
                          : undefined
                      }
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                        active
                          ? 'bg-muted/30 text-foreground'
                          : 'border-border hover:bg-muted/40 text-muted-foreground'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                        style={{
                          background: cp.id === 'custom' ? config.customColor : cp.swatch,
                        }}
                      />
                      <span className="truncate">{cp.label}</span>
                    </button>
                  );
                })}
              </div>

              {config.colorPreset === 'custom' && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-muted/20 p-3">
                  <input
                    type="color"
                    value={config.customColor}
                    onChange={(e) => setConfig((prev) => ({ ...prev, customColor: e.target.value }))}
                    className="h-8 w-12 cursor-pointer rounded border border-border bg-transparent"
                  />
                  <div className="text-xs">
                    <div className="font-semibold">Custom Particle Colour</div>
                    <div className="font-mono text-muted-foreground">{config.customColor}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">
                  Particle Intensity
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted/30 p-1">
                  {(['subtle', 'moderate', 'festive'] as SeasonalIntensity[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, intensity: lvl }))}
                      style={config.intensity === lvl ? { backgroundColor: activeUiHex, color: '#ffffff' } : undefined}
                      className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                        config.intensity === lvl
                          ? 'shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">
                  Animation Speed
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted/30 p-1">
                  {(['slow', 'normal', 'brisk'] as SeasonalSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, speed: spd }))}
                      style={config.speed === spd ? { backgroundColor: activeUiHex, color: '#ffffff' } : undefined}
                      className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                        config.speed === spd
                          ? 'shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {spd}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom SVG / PNG Particle Graphic & Size / Opacity */}
            <div className="space-y-4 pt-2 border-t border-border">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">
                  Particle Graphic Source (Built-in SVG or Custom SVG / PNG)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, particleMode: 'preset' }))}
                    style={
                      config.particleMode === 'preset'
                        ? { borderColor: activeUiHex, boxShadow: `0 0 0 1px ${activeUiHex}` }
                        : undefined
                    }
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                      config.particleMode === 'preset'
                        ? 'bg-muted/30 text-foreground'
                        : 'border-border hover:bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Built-in Festival SVGs
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, particleMode: 'custom' }))}
                    style={
                      config.particleMode === 'custom'
                        ? { borderColor: activeUiHex, boxShadow: `0 0 0 1px ${activeUiHex}` }
                        : undefined
                    }
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                      config.particleMode === 'custom'
                        ? 'bg-muted/30 text-foreground'
                        : 'border-border hover:bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Custom SVG / PNG
                  </button>
                </div>

                {config.particleMode === 'custom' && (
                  <div className="mt-3 rounded-xl border border-dashed border-border bg-muted/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="h-12 w-12 rounded-xl border border-border bg-background flex items-center justify-center overflow-hidden shrink-0">
                        {config.customParticleImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={config.customParticleImage}
                            alt="Custom particle"
                            className="h-9 w-9 object-contain"
                          />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-[180px] space-y-1.5">
                        <input
                          ref={particleFileInputRef}
                          type="file"
                          accept=".svg,.png,.webp,image/svg+xml,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleParticleFileUpload(f);
                            e.target.value = '';
                          }}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => particleFileInputRef.current?.click()}
                            className="h-8 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Upload SVG / PNG
                          </Button>
                          {config.customParticleImage && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  particleMode: 'preset',
                                  customParticleImage: null,
                                }))
                              }
                              className="h-8 rounded-lg text-xs text-muted-foreground gap-1 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reset to Preset
                            </Button>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Supports transparent <strong>.SVG</strong> or <strong>.PNG</strong> (max 1MB). Or paste an image URL below:
                        </p>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={
                        config.customParticleImage && !config.customParticleImage.startsWith('data:')
                          ? config.customParticleImage
                          : ''
                      }
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          particleMode: 'custom',
                          customParticleImage: e.target.value.trim() || null,
                        }))
                      }
                      placeholder="https://example.com/snowflake.svg"
                      className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-2">
                    Object Size
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted/30 p-1">
                    {(['small', 'medium', 'large'] as SeasonalParticleSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, particleSize: sz }))}
                        style={config.particleSize === sz ? { backgroundColor: activeUiHex, color: '#ffffff' } : undefined}
                        className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                          config.particleSize === sz
                            ? 'shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-2">
                    Object Opacity
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted/30 p-1">
                    {(['subtle', 'medium', 'vivid'] as SeasonalParticleOpacity[]).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, particleOpacity: op }))}
                        style={config.particleOpacity === op ? { backgroundColor: activeUiHex, color: '#ffffff' } : undefined}
                        className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                          config.particleOpacity === op
                            ? 'shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center justify-between rounded-lg border border-border p-3 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Ambient Top Frost / Glow</div>
                  <div className="text-[11px] text-muted-foreground">Subtle seasonal gradient accent</div>
                </div>
                <Switch
                  checked={config.showDecorations}
                  onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, showDecorations: checked }))}
                  style={config.showDecorations ? { backgroundColor: activeUiHex } : undefined}
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-border p-3 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold">Disable on Mobile</div>
                  <div className="text-[11px] text-muted-foreground">Hide effect below 768px width</div>
                </div>
                <Switch
                  checked={config.disableOnMobile}
                  onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, disableOnMobile: checked }))}
                  style={config.disableOnMobile ? { backgroundColor: activeUiHex } : undefined}
                />
              </label>
            </div>
          </Card>
        </div>

        {/* Right: Sticky Live Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-6 self-start space-y-4">
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  <span>Live Effect Preview</span>
                </CardTitle>

                <button
                  type="button"
                  onClick={() => setDarkPreview((d) => !d)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted transition-colors"
                >
                  {darkPreview ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {darkPreview ? 'Light' : 'Dark'} Backdrop
                </button>
              </div>
            </CardHeader>

            <SeasonalPreviewCanvas config={config} darkPreview={darkPreview} />

            <p className="text-xs text-muted-foreground leading-relaxed">
              Preview updates live as you switch themes, colours, intensity, or speed. Test both{' '}
              <strong>Dark</strong> and <strong>Light</strong> backdrops, then click{' '}
              <strong>Save &amp; Publish</strong>.
            </p>
          </Card>
        </div>
      </div>
    </AdminContentContainer>
  );
}
