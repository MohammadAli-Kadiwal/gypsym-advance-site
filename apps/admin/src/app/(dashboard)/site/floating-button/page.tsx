'use client';

import * as React from 'react';
import {
  MessageCircle,
  MessageSquare,
  Phone,
  Mail,
  Sparkles,
  Image as ImageIcon,
  Upload,
  RotateCcw,
  Save,
  Eye,
  Sun,
  Moon,
  Palette,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { settingsService } from '@/services/settings.service';
import { useRealtimeEvent } from '@/lib/realtime-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AdminContentContainer, AdminPageHeader, AdminPageLoadingState } from '@/components/layout/admin-page';

type FloatingIconType = 'whatsapp' | 'message' | 'phone' | 'mail' | 'sparkles' | 'custom';

interface FloatingButtonConfig {
  enabled: boolean;
  icon: FloatingIconType;
  customIconUrl: string | null;
  bgColor: string;
  hoverColor: string;
  iconColor: string;
  showPulse: boolean;
  pulseColor: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  position: 'left' | 'right';
}

const DEFAULT_CONFIG: FloatingButtonConfig = {
  enabled: true,
  icon: 'whatsapp',
  customIconUrl: null,
  bgColor: '#128C7E',
  hoverColor: '#075E54',
  iconColor: '#ffffff',
  showPulse: true,
  pulseColor: '#10b981',
  label: 'Chat on WhatsApp',
  url: 'https://wa.me/919876543210',
  openInNewTab: true,
  position: 'right',
};

const ICON_OPTIONS: Array<{
  id: FloatingIconType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'whatsapp', label: 'WhatsApp / Bubble', icon: MessageCircle },
  { id: 'message', label: 'Chat Message', icon: MessageSquare },
  { id: 'phone', label: 'Phone Call', icon: Phone },
  { id: 'mail', label: 'Email Envelope', icon: Mail },
  { id: 'sparkles', label: 'AI / Assistant', icon: Sparkles },
  { id: 'custom', label: 'Custom SVG / PNG', icon: ImageIcon },
];

export default function FloatingButtonPage() {
  const [config, setConfig] = React.useState<FloatingButtonConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [darkPreview, setDarkPreview] = React.useState(false);
  const [previewHovered, setPreviewHovered] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const iconFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadSettings = React.useCallback(() => {
    return settingsService
      .getFloatingButton()
      .then((res: any) => {
        const raw = res?.data || res;
        const data = raw?.value && typeof raw.value === 'object' ? raw.value : raw;
        if (data && typeof data === 'object' && 'url' in data) {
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

  const handleIconUpload = (file: File) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setStatusMessage({
        type: 'error',
        text: 'Icon file must be under 1MB (SVG or transparent PNG recommended).',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        setConfig((prev) => ({
          ...prev,
          icon: 'custom',
          customIconUrl: result,
        }));
        setStatusMessage({
          type: 'success',
          text: `Loaded custom icon (${file.name}). Click Save & Publish to apply live.`,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const res: any = await settingsService.updateFloatingButton(config);
      const saved = res?.data || res;
      if (saved && typeof saved === 'object' && 'url' in saved) {
        setConfig({ ...DEFAULT_CONFIG, ...saved });
      }
      setStatusMessage({
        type: 'success',
        text: 'Floating button settings saved and published to the live website.',
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Failed to save floating button settings. Please check your connection.',
      });
    } finally {
      setSaving(false);
    }
  };

  const renderPreviewIcon = () => {
    if (config.icon === 'custom' && config.customIconUrl) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.customIconUrl}
          alt={config.label || 'Floating icon'}
          className="h-6 w-6 object-contain"
        />
      );
    }
    const style = { color: config.iconColor };
    switch (config.icon) {
      case 'message':
        return <MessageSquare className="h-6 w-6" style={style} />;
      case 'phone':
        return <Phone className="h-6 w-6" style={style} />;
      case 'mail':
        return <Mail className="h-6 w-6" style={style} />;
      case 'sparkles':
        return <Sparkles className="h-6 w-6" style={style} />;
      case 'whatsapp':
      default:
        return <MessageCircle className="h-6 w-6" style={style} />;
    }
  };

  if (loading) {
    return (
      <AdminContentContainer>
        <AdminPageLoadingState message="Loading floating button configuration..." />
      </AdminContentContainer>
    );
  }

  return (
    <AdminContentContainer>
      <AdminPageHeader
        title="Floating Action Button"
        description="Configure the global sticky bottom-right contact button, icon, colors, pulse dot, and link across the entire website."
        actions={
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold cursor-pointer shadow-2xs">
              <Switch
                checked={config.enabled}
                onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, enabled: checked }))}
              />
              <span>{config.enabled ? 'Enabled' : 'Disabled'}</span>
            </label>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="gap-2 rounded-xl shadow-xs cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save & Publish'}
            </Button>
          </div>
        }
      />

      {statusMessage && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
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
        {/* Left: Configuration */}
        <div className="xl:col-span-7 space-y-6">
          {/* Icon Selection */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Button Icon</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Choose a built-in icon or upload your own custom SVG / PNG graphic.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ICON_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = config.icon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, icon: opt.id }))}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all text-left cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/5 text-foreground ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {config.icon === 'custom' && (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="h-12 w-12 rounded-xl border border-border bg-background flex items-center justify-center overflow-hidden shrink-0">
                    {config.customIconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={config.customIconUrl}
                        alt="Custom button icon"
                        className="h-8 w-8 object-contain"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-[180px] space-y-1.5">
                    <input
                      ref={iconFileInputRef}
                      type="file"
                      accept=".svg,.png,.webp,image/svg+xml,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleIconUpload(f);
                        e.target.value = '';
                      }}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => iconFileInputRef.current?.click()}
                        className="h-8 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload SVG / PNG
                      </Button>
                      {config.customIconUrl && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              icon: 'whatsapp',
                              customIconUrl: null,
                            }))
                          }
                          className="h-8 rounded-lg text-xs text-muted-foreground gap-1 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset
                        </Button>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Supports transparent <strong>.SVG</strong> or <strong>.PNG</strong> (max 1MB) or paste a URL below:
                    </p>
                  </div>
                </div>
                <Input
                  type="url"
                  value={
                    config.customIconUrl && !config.customIconUrl.startsWith('data:')
                      ? config.customIconUrl
                      : ''
                  }
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      icon: 'custom',
                      customIconUrl: e.target.value.trim() || null,
                    }))
                  }
                  placeholder="https://example.com/whatsapp-icon.svg"
                  className="text-xs rounded-xl"
                />
              </div>
            )}
          </Card>

          {/* Colors & Status Dot */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" />
                <span>Colors &amp; Online Indicator</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Customize button background, hover state, icon color, and online pulse indicator.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                <input
                  type="color"
                  value={config.bgColor}
                  onChange={(e) => setConfig((prev) => ({ ...prev, bgColor: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold">Button Background</div>
                  <div className="font-mono text-[11px] text-muted-foreground">{config.bgColor}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                <input
                  type="color"
                  value={config.hoverColor}
                  onChange={(e) => setConfig((prev) => ({ ...prev, hoverColor: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold">Hover Background</div>
                  <div className="font-mono text-[11px] text-muted-foreground">{config.hoverColor}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                <input
                  type="color"
                  value={config.iconColor}
                  onChange={(e) => setConfig((prev) => ({ ...prev, iconColor: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold">Icon Color</div>
                  <div className="font-mono text-[11px] text-muted-foreground">{config.iconColor}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                <input
                  type="color"
                  value={config.pulseColor}
                  disabled={!config.showPulse}
                  onChange={(e) => setConfig((prev) => ({ ...prev, pulseColor: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent shrink-0 disabled:opacity-40"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold">Pulse Dot Color</div>
                  <div className="font-mono text-[11px] text-muted-foreground">{config.pulseColor}</div>
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-border p-3.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold">Show Online Pulse Indicator</div>
                <div className="text-[11px] text-muted-foreground">
                  Animated green/accent status dot on top-right of the button
                </div>
              </div>
              <Switch
                checked={config.showPulse}
                onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, showPulse: checked }))}
              />
            </label>
          </Card>

          {/* Link & Tooltip Settings */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" />
                <span>Link &amp; Tooltip Settings</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Set the destination URL (WhatsApp, phone, email, or internal page) and hover tooltip text.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground block">
                  Hover Tooltip Label
                </label>
                <Input
                  value={config.label}
                  onChange={(e) => setConfig((prev) => ({ ...prev, label: e.target.value }))}
                  placeholder="Chat on WhatsApp"
                  className="text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground block">
                  Destination URL
                </label>
                <Input
                  value={config.url}
                  onChange={(e) => setConfig((prev) => ({ ...prev, url: e.target.value }))}
                  placeholder="https://wa.me/919876543210"
                  className="text-xs rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3.5">
              <div>
                <div className="text-xs font-semibold">Screen Position</div>
                <div className="text-[11px] text-muted-foreground">
                  Choose whether the sticky button sits at the bottom-left or bottom-right
                </div>
              </div>
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1 gap-1 shrink-0">
                {(['left', 'right'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, position: pos }))}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      (config.position || 'right') === pos
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-border p-3.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold">Open Link in New Tab</div>
                <div className="text-[11px] text-muted-foreground">
                  Recommended for external links like WhatsApp (`wa.me`)
                </div>
              </div>
              <Switch
                checked={config.openInNewTab}
                onCheckedChange={(checked) =>
                  setConfig((prev) => ({ ...prev, openInNewTab: checked }))
                }
              />
            </label>
          </Card>
        </div>

        {/* Right: Sticky Live Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-6 self-start space-y-4">
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  <span>Live Button Preview</span>
                </CardTitle>
                <button
                  type="button"
                  onClick={() => setDarkPreview((d) => !d)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted transition-colors cursor-pointer"
                >
                  {darkPreview ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {darkPreview ? 'Light' : 'Dark'} Backdrop
                </button>
              </div>
            </CardHeader>

            <div
              className={`relative h-64 w-full overflow-hidden rounded-xl border border-border transition-colors flex flex-col justify-between p-5 ${
                darkPreview ? 'bg-slate-950 text-white' : 'bg-[#f4f3ef] text-slate-900'
              }`}
            >
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-60">
                  Live Viewport Corner
                </span>
                <p className="text-xs opacity-75 mt-1">
                  Hover the button below to test hover color and tooltip.
                </p>
              </div>

              <div className={`flex items-end ${config.position === 'left' ? 'justify-start' : 'justify-end'}`}>
                {config.enabled ? (
                  <div className={`relative flex items-center ${config.position === 'left' ? 'flex-row-reverse' : ''}`}>
                    <span
                      className={`${config.position === 'left' ? 'ml-3' : 'mr-3'} whitespace-nowrap rounded-lg bg-neutral-900/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg transition-all duration-200 ${
                        previewHovered
                          ? 'opacity-100 translate-x-0'
                          : config.position === 'left'
                          ? 'opacity-70 -translate-x-1'
                          : 'opacity-70 translate-x-1'
                      }`}
                    >
                      {config.label || 'Chat on WhatsApp'}
                    </span>
                    <button
                      type="button"
                      onMouseEnter={() => setPreviewHovered(true)}
                      onMouseLeave={() => setPreviewHovered(false)}
                      style={{
                        backgroundColor: previewHovered ? config.hoverColor : config.bgColor,
                        color: config.iconColor,
                        boxShadow: `0 6px 24px ${config.bgColor}66`,
                      }}
                      className="relative flex items-center justify-center h-12 w-12 rounded-full transition-all duration-200 hover:scale-110 cursor-pointer"
                    >
                      {config.showPulse && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
                          <span
                            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                            style={{ backgroundColor: config.pulseColor }}
                          />
                          <span
                            className="relative inline-flex rounded-full h-3.5 w-3.5 border-2 border-white"
                            style={{ backgroundColor: config.pulseColor }}
                          />
                        </span>
                      )}
                      {renderPreviewIcon()}
                    </button>
                  </div>
                ) : (
                  <div className="text-xs opacity-60 italic">
                    Floating button is currently disabled.
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Changes apply globally across all public pages. Click <strong>Save &amp; Publish</strong> to
              update the live site.
            </p>
          </Card>
        </div>
      </div>
    </AdminContentContainer>
  );
}
