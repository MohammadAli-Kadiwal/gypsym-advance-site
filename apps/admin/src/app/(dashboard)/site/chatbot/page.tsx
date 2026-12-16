'use client';

import * as React from 'react';
import {
  Bot,
  MessageSquare,
  Sparkles,
  HelpCircle,
  Save,
  Plus,
  Trash2,
  Eye,
  Database,
  Palette,
  Sliders,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Send,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';
import { settingsService } from '@/services/settings.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  AdminContentContainer,
  AdminPageHeader,
  AdminPageLoadingState,
} from '@/components/layout/admin-page';

type LauncherIconType = 'chat' | 'bot' | 'sparkles' | 'help' | 'custom';

interface CustomQaItem {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  linkLabel?: string;
  linkUrl?: string;
}

interface ChatbotConfig {
  enabled: boolean;
  position: 'left' | 'right';
  botName: string;
  botSubtitle: string;
  welcomeMessage: string;
  placeholder: string;
  fallbackMessage: string;
  primaryColor: string;
  launcherIcon: LauncherIconType;
  customIconUrl: string | null;
  showPulse: boolean;
  includeServices: boolean;
  includePortfolio: boolean;
  includeFaqs: boolean;
  includeContact: boolean;
  includeBlogs: boolean;
  includePages: boolean;
  enableLeadCapture: boolean;
  quickReplies: string[];
  customQas: CustomQaItem[];
}

const DEFAULT_CONFIG: ChatbotConfig = {
  enabled: true,
  position: 'right',
  botName: 'Gypsym Assistant',
  botSubtitle: 'Site Info & Quick Answers',
  welcomeMessage:
    'Hi! Ask me anything about our services, pricing, portfolio, or how to book a call.',
  placeholder: 'Ask about services, pricing, portfolio...',
  fallbackMessage:
    "I couldn't find an exact match in our site info. You can explore our services or speak directly with our engineers.",
  primaryColor: '#18181b',
  launcherIcon: 'chat',
  customIconUrl: null,
  showPulse: true,
  includeServices: true,
  includePortfolio: true,
  includeFaqs: true,
  includeContact: true,
  includeBlogs: true,
  includePages: true,
  enableLeadCapture: true,
  quickReplies: [
    'What services do you offer?',
    'How much do projects cost?',
    'Show recent portfolio work',
    'How can I contact or book a call?',
  ],
  customQas: [],
};

const ICON_OPTIONS: Array<{
  id: LauncherIconType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'chat', label: 'Chat Bubble', icon: MessageSquare },
  { id: 'bot', label: 'Assistant Bot', icon: Bot },
  { id: 'sparkles', label: 'Smart Help', icon: Sparkles },
  { id: 'help', label: 'Help Circle', icon: HelpCircle },
  { id: 'custom', label: 'Custom Upload', icon: ImageIcon },
];

export default function ChatbotSettingsPage() {
  const [config, setConfig] = React.useState<ChatbotConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [newQuickReply, setNewQuickReply] = React.useState('');
  const [logs, setLogs] = React.useState<
    Array<{ id: string; question: string; matchedSource: string; isFallback: boolean; createdAt: string }>
  >([]);
  const iconFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  React.useEffect(() => {
    settingsService
      .getChatbot()
      .then((res: any) => {
        const raw = res?.data || res;
        const data = raw?.value && typeof raw.value === 'object' ? raw.value : raw;
        if (data && typeof data === 'object' && 'botName' in data) {
          setConfig({ ...DEFAULT_CONFIG, ...data });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    settingsService
      .getChatbotLogs()
      .then((res: any) => {
        const list = res?.data || res;
        if (Array.isArray(list)) setLogs(list);
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const res: any = await settingsService.updateChatbot(config);
      const saved = res?.data || res;
      if (saved && typeof saved === 'object') {
        setConfig({ ...DEFAULT_CONFIG, ...saved });
      }
      setStatusMessage({
        type: 'success',
        text: 'Chatbot settings saved and published to the live website.',
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Failed to save chatbot settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const addQuickReply = () => {
    const trimmed = newQuickReply.trim();
    if (!trimmed) return;
    if (config.quickReplies.length >= 8) return;
    setConfig((prev) => ({
      ...prev,
      quickReplies: [...prev.quickReplies, trimmed],
    }));
    setNewQuickReply('');
  };

  const removeQuickReply = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      quickReplies: prev.quickReplies.filter((_, i) => i !== idx),
    }));
  };

  const addCustomQa = () => {
    setConfig((prev) => ({
      ...prev,
      customQas: [
        ...prev.customQas,
        {
          id: `qa-${Date.now()}`,
          question: '',
          keywords: [],
          answer: '',
          linkLabel: '',
          linkUrl: '',
        },
      ],
    }));
  };

  const updateCustomQa = (idx: number, patch: Partial<CustomQaItem>) => {
    setConfig((prev) => ({
      ...prev,
      customQas: prev.customQas.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const removeCustomQa = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      customQas: prev.customQas.filter((_, i) => i !== idx),
    }));
  };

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
          launcherIcon: 'custom',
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

  const renderLauncherIcon = () => {
    if (config.launcherIcon === 'custom' && config.customIconUrl) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={config.customIconUrl} alt={config.botName} className="h-5 w-5 object-contain" />
      );
    }
    const IconComp =
      ICON_OPTIONS.find((opt) => opt.id === config.launcherIcon)?.icon || MessageSquare;
    return <IconComp className="h-5 w-5 text-white" />;
  };

  if (loading) {
    return <AdminPageLoadingState message="Loading Chatbot configuration..." />;
  }

  return (
    <AdminContentContainer>
      <AdminPageHeader
        title="Site Chatbot Settings"
        description="Configure the on-site assistant that answers visitor questions using your live Services, Portfolio, FAQs, Contact info, and Custom Q&As—with zero external AI calls."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="gap-1.5 rounded-xl bg-primary text-primary-foreground"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
          </Button>
        }
      />

      {statusMessage && (
        <div
          className={`mb-6 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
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
        {/* Left: Settings */}
        <div className="xl:col-span-7 space-y-6">
          {/* Visibility & Position */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                <span>Visibility &amp; Screen Position</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Enable or disable the chatbot and choose whether it sits on the bottom-left or bottom-right.
              </CardDescription>
            </CardHeader>

            <label className="flex items-center justify-between rounded-xl border border-border p-3.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold">Enable Site Chatbot</div>
                <div className="text-[11px] text-muted-foreground">
                  Show the assistant launcher globally across all public pages
                </div>
              </div>
              <Switch
                checked={config.enabled}
                onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, enabled: checked }))}
              />
            </label>

            <div className="flex items-center justify-between rounded-xl border border-border p-3.5">
              <div>
                <div className="text-xs font-semibold">Screen Position (Left / Right)</div>
                <div className="text-[11px] text-muted-foreground">
                  Move the chatbot launcher and chat window to bottom-left or bottom-right
                </div>
              </div>
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1 gap-1 shrink-0">
                {(['left', 'right'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, position: pos }))}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      config.position === pos
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Appearance & Messaging */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-5">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" />
                <span>Appearance &amp; Messages</span>
              </CardTitle>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground block">Bot Name</label>
                <Input
                  value={config.botName}
                  onChange={(e) => setConfig((prev) => ({ ...prev, botName: e.target.value }))}
                  className="text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground block">Subtitle</label>
                <Input
                  value={config.botSubtitle}
                  onChange={(e) => setConfig((prev) => ({ ...prev, botSubtitle: e.target.value }))}
                  className="text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground block">Welcome Message</label>
              <textarea
                rows={2}
                value={config.welcomeMessage}
                onChange={(e) => setConfig((prev) => ({ ...prev, welcomeMessage: e.target.value }))}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground block">Input Placeholder</label>
                <Input
                  value={config.placeholder}
                  onChange={(e) => setConfig((prev) => ({ ...prev, placeholder: e.target.value }))}
                  className="text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground block">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.primaryColor}
                    onChange={(e) => setConfig((prev) => ({ ...prev, primaryColor: e.target.value }))}
                    className="h-9 w-12 rounded-lg border border-border cursor-pointer bg-transparent p-0.5"
                  />
                  <Input
                    value={config.primaryColor}
                    onChange={(e) => setConfig((prev) => ({ ...prev, primaryColor: e.target.value }))}
                    className="text-xs rounded-xl font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground block">Fallback Message (When No Match Found)</label>
              <textarea
                rows={2}
                value={config.fallbackMessage}
                onChange={(e) => setConfig((prev) => ({ ...prev, fallbackMessage: e.target.value }))}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground block">Launcher Icon</label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {ICON_OPTIONS.map((opt) => {
                  const IconComp = opt.icon;
                  const active = config.launcherIcon === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, launcherIcon: opt.id }))}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:bg-muted/50 text-foreground'
                      }`}
                    >
                      <IconComp className="h-4 w-4 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {config.launcherIcon === 'custom' && (
                <div className="mt-3 rounded-xl border border-dashed border-border p-4 space-y-3 bg-muted/20">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={iconFileInputRef}
                      type="file"
                      accept="image/svg+xml,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleIconUpload(f);
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => iconFileInputRef.current?.click()}
                      className="rounded-xl gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload SVG / PNG</span>
                    </Button>
                    <span className="text-[11px] text-muted-foreground">
                      Max 1MB (SVG or transparent PNG recommended)
                    </span>
                  </div>
                  <Input
                    value={config.customIconUrl || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, customIconUrl: e.target.value || null }))
                    }
                    placeholder="Or paste custom icon URL (https://... or /icons/...)"
                    className="text-xs rounded-xl font-mono"
                  />
                </div>
              )}
            </div>

            <label className="flex items-center justify-between rounded-xl border border-border p-3.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold">Show Online Pulse Dot</div>
                <div className="text-[11px] text-muted-foreground">Display a green active indicator on the launcher</div>
              </div>
              <Switch
                checked={config.showPulse}
                onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, showPulse: checked }))}
              />
            </label>
          </Card>

          {/* Site Knowledge Sources */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-4">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <span>Site Knowledge Sources</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Choose which live database sections the chatbot searches to answer visitor questions.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'includeServices' as const, label: 'Services & Pricing' },
                { key: 'includePortfolio' as const, label: 'Portfolio & Case Studies' },
                { key: 'includeFaqs' as const, label: 'Service FAQs' },
                { key: 'includeContact' as const, label: 'Contact & Booking Info' },
                { key: 'includeBlogs' as const, label: 'Blog Articles' },
                { key: 'includePages' as const, label: 'Custom CMS Pages' },
                { key: 'enableLeadCapture' as const, label: 'In-Chat Lead Capture Form' },
              ].map((src) => (
                <label
                  key={src.key}
                  className="flex items-center justify-between rounded-xl border border-border p-3 cursor-pointer"
                >
                  <span className="text-xs font-medium">{src.label}</span>
                  <Switch
                    checked={config[src.key]}
                    onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, [src.key]: checked }))}
                  />
                </label>
              ))}
            </div>
          </Card>

          {/* Quick Reply Starter Chips */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-4">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground">Quick Reply Prompts</CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Suggested starter questions shown inside the chat window.
              </CardDescription>
            </CardHeader>

            <div className="flex gap-2">
              <Input
                value={newQuickReply}
                onChange={(e) => setNewQuickReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addQuickReply();
                  }
                }}
                placeholder="Add a suggested question..."
                className="text-xs rounded-xl"
              />
              <Button type="button" size="sm" onClick={addQuickReply} className="rounded-xl gap-1">
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </div>

            <div className="space-y-2">
              {config.quickReplies.map((q, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs"
                >
                  <span>{q}</span>
                  <button
                    type="button"
                    onClick={() => removeQuickReply(idx)}
                    className="text-muted-foreground hover:text-rose-500 p-1 cursor-pointer"
                    aria-label="Remove quick reply"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          {/* Custom Q&A Pairs */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-4">
            <CardHeader className="p-0 border-b border-border pb-4 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-foreground">Custom Q&amp;A Knowledge Base</CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Add custom answers and keywords for instant exact replies.
                </CardDescription>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addCustomQa} className="rounded-xl gap-1">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Q&amp;A</span>
              </Button>
            </CardHeader>

            {config.customQas.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">
                No custom Q&amp;A entries yet. Click &ldquo;Add Q&amp;A&rdquo; to add custom answers.
              </p>
            ) : (
              <div className="space-y-4">
                {config.customQas.map((qa, idx) => (
                  <div key={qa.id} className="rounded-xl border border-border p-4 space-y-3 bg-muted/20">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                        Q&amp;A #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCustomQa(idx)}
                        className="text-muted-foreground hover:text-rose-500 p-1 cursor-pointer"
                        aria-label="Delete Q&A"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Input
                      value={qa.question}
                      onChange={(e) => updateCustomQa(idx, { question: e.target.value })}
                      placeholder="Question (e.g., What is your turnaround time?)"
                      className="text-xs rounded-xl"
                    />
                    <Input
                      value={(qa.keywords || []).join(', ')}
                      onChange={(e) =>
                        updateCustomQa(idx, {
                          keywords: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Keywords (comma-separated, e.g., timeline, turnaround, weeks)"
                      className="text-xs rounded-xl"
                    />
                    <textarea
                      rows={2}
                      value={qa.answer}
                      onChange={(e) => updateCustomQa(idx, { answer: e.target.value })}
                      placeholder="Answer..."
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        value={qa.linkLabel || ''}
                        onChange={(e) => updateCustomQa(idx, { linkLabel: e.target.value })}
                        placeholder="Optional button label (e.g., Book a Call)"
                        className="text-xs rounded-xl"
                      />
                      <Input
                        value={qa.linkUrl || ''}
                        onChange={(e) => updateCustomQa(idx, { linkUrl: e.target.value })}
                        placeholder="Optional URL (e.g., /book)"
                        className="text-xs rounded-xl font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Visitor Questions & Unanswered Queries Log */}
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-4">
            <CardHeader className="p-0 border-b border-border pb-4 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-foreground">
                  Visitor Questions Log ({logs.length})
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Recent visitor questions—convert unanswered ones directly into Custom Q&amp;As.
                </CardDescription>
              </div>
              {logs.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await settingsService.clearChatbotLogs().catch(() => {});
                    setLogs([]);
                  }}
                  className="rounded-xl text-xs"
                >
                  Clear Logs
                </Button>
              )}
            </CardHeader>

            {logs.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">
                No visitor questions logged yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {logs.slice(0, 30).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border p-3 text-xs bg-muted/15"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-medium text-foreground truncate">{log.question}</p>
                      <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
                        <span
                          className={
                            log.isFallback ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {log.isFallback ? 'Unanswered (Fallback)' : `Matched: ${log.matchedSource}`}
                        </span>
                        <span>•</span>
                        <span>{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setConfig((prev) => ({
                          ...prev,
                          customQas: [
                            ...prev.customQas,
                            {
                              id: `qa-${Date.now()}`,
                              question: log.question,
                              keywords: log.question
                                .toLowerCase()
                                .split(/\s+/)
                                .filter((w) => w.length > 3)
                                .slice(0, 5),
                              answer: '',
                              linkLabel: '',
                              linkUrl: '',
                            },
                          ],
                        }));
                      }}
                      className="rounded-lg text-[11px] shrink-0"
                    >
                      Convert to Q&amp;A
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Sticky Live Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-6 self-start">
          <Card className="p-6 rounded-2xl border-border bg-card shadow-xs space-y-4">
            <CardHeader className="p-0 border-b border-border pb-4">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Eye className="h-4 w-4 text-primary" />
                <span>Live Widget Preview ({config.position.toUpperCase()})</span>
              </CardTitle>
            </CardHeader>

            <div className="rounded-2xl border border-border overflow-hidden bg-background shadow-md">
              <div
                className="px-4 py-3 text-white flex items-center justify-between"
                style={{ backgroundColor: config.primaryColor }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-white/15 flex items-center justify-center">
                    {renderLauncherIcon()}
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-tight">{config.botName}</div>
                    <div className="text-[10px] opacity-80">{config.botSubtitle}</div>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3 bg-muted/20 min-h-[220px]">
                <div className="rounded-2xl rounded-tl-sm bg-card border border-border p-3 text-xs leading-relaxed max-w-[85%]">
                  {config.welcomeMessage}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {config.quickReplies.slice(0, 3).map((qr, i) => (
                    <span
                      key={i}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-border bg-card text-foreground"
                    >
                      {qr}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 border-t border-border flex items-center gap-2 bg-card">
                <input
                  readOnly
                  value=""
                  placeholder={config.placeholder}
                  className="flex-1 text-xs bg-transparent outline-none text-muted-foreground"
                />
                <span
                  className="h-7 w-7 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  <Send className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>

            <div className={`flex ${config.position === 'left' ? 'justify-start' : 'justify-end'} pt-2`}>
              <div
                className="relative h-12 w-12 rounded-full flex items-center justify-center shadow-lg"
                style={{ backgroundColor: config.primaryColor }}
              >
                {config.showPulse && (
                  <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                )}
                {renderLauncherIcon()}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AdminContentContainer>
  );
}
