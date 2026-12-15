'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bot,
  MessageSquare,
  Sparkles,
  HelpCircle,
  X,
  Send,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { getApiBaseUrl } from '@/lib/api/config';

export interface SiteChatbotConfig {
  enabled: boolean;
  position?: 'left' | 'right';
  botName?: string;
  botSubtitle?: string;
  welcomeMessage?: string;
  placeholder?: string;
  fallbackMessage?: string;
  primaryColor?: string;
  launcherIcon?: 'chat' | 'bot' | 'sparkles' | 'help';
  showPulse?: boolean;
  quickReplies?: string[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  links?: Array<{ label: string; url: string }>;
}

export function SiteChatbot({
  config,
  floatingButtonPosition,
  hasFloatingButton,
}: {
  config?: SiteChatbotConfig | null;
  floatingButtonPosition?: 'left' | 'right';
  hasFloatingButton?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  const botName = config?.botName || 'Gypsym Assistant';
  const botSubtitle = config?.botSubtitle || 'Site Info & Quick Answers';
  const welcomeMessage =
    config?.welcomeMessage ||
    'Hi! Ask me anything about our services, pricing, portfolio, or how to book a call.';
  const placeholder = config?.placeholder || 'Ask about services, pricing, portfolio...';
  const primaryColor = config?.primaryColor || '#18181b';
  const position = config?.position === 'left' ? 'left' : 'right';
  const quickReplies = Array.isArray(config?.quickReplies) ? config.quickReplies : [];

  const [messages, setMessages] = React.useState<ChatMessage[]>(() => [
    { id: 'welcome', role: 'bot', text: welcomeMessage },
  ]);

  React.useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.id === 'welcome') {
        return [{ id: 'welcome', role: 'bot', text: welcomeMessage }];
      }
      return prev;
    });
  }, [welcomeMessage]);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  if (!config?.enabled) return null;

  // Avoid overlapping the sticky FloatingActionButton if both sit on the same corner
  const sameCornerAsFloatingButton =
    Boolean(hasFloatingButton) && (floatingButtonPosition || 'right') === position;
  const bottomOffsetClass = sameCornerAsFloatingButton ? 'bottom-22 sm:bottom-24' : 'bottom-6';
  const sideClass = position === 'left' ? 'left-4 sm:left-6' : 'right-4 sm:right-6';

  const renderLauncherIcon = (className = 'h-5 w-5 text-white') => {
    switch (config.launcherIcon) {
      case 'bot':
        return <Bot className={className} />;
      case 'sparkles':
        return <Sparkles className={className} />;
      case 'help':
        return <HelpCircle className={className} />;
      case 'chat':
      default:
        return <MessageSquare className={className} />;
    }
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${getApiBaseUrl()}/chatbot/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        throw new Error('Failed to fetch answer');
      }

      const json = await res.json();
      const data = json?.data || json;
      const answerText =
        typeof data?.answer === 'string' && data.answer.trim()
          ? data.answer
          : config.fallbackMessage ||
            "I couldn't find an exact match. Please explore our services or contact us directly.";

      const links = Array.isArray(data?.links) ? data.links : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: answerText,
          links,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text:
            config.fallbackMessage ||
            'Unable to reach site info right now. You can browse our services or contact our team directly.',
          links: [
            { label: 'Explore Services', url: '/services' },
            { label: 'Contact Us', url: '/contact' },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([{ id: 'welcome', role: 'bot', text: welcomeMessage }]);
  };

  return (
    <aside
      aria-label="Site Assistant Chatbot"
      className={`fixed ${bottomOffsetClass} ${sideClass} z-50 pointer-events-auto flex flex-col ${
        position === 'left' ? 'items-start' : 'items-end'
      }`}
    >
      {/* Chat Window */}
      {open && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[360px] max-h-[72vh] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-2xl overflow-hidden flex flex-col animate-in fade-in-0 zoom-in-95 duration-200">
          {/* Header */}
          <div
            className="px-4 py-3 text-white flex items-center justify-between shrink-0"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                {renderLauncherIcon('h-4 w-4 text-white')}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{botName}</div>
                <div className="text-[10px] opacity-85 truncate">{botSubtitle}</div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                title="Close chat"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-neutral-50/70 dark:bg-neutral-950/60"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                } space-y-1.5`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'rounded-tr-sm text-white'
                      : 'rounded-tl-sm bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-neutral-800 dark:text-neutral-100 shadow-2xs'
                  }`}
                  style={msg.role === 'user' ? { backgroundColor: primaryColor } : undefined}
                >
                  {msg.text}
                </div>

                {msg.links && msg.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-w-[90%]">
                    {msg.links.map((lnk, idx) => (
                      <Link
                        key={idx}
                        href={lnk.url}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 hover:border-[#d9287c] hover:text-[#d9287c] transition-colors"
                      >
                        <span>{lnk.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 px-3.5 py-2.5 text-xs text-neutral-500">
                  Searching site info...
                </div>
              </div>
            )}

            {/* Quick Reply Chips on initial state */}
            {messages.length <= 1 && quickReplies.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {quickReplies.map((qr, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(qr)}
                    className="text-left text-[11px] px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-[#d9287c] hover:text-[#d9287c] transition-colors cursor-pointer"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              className="flex-1 bg-transparent px-2 py-1.5 text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="h-8 w-8 rounded-full flex items-center justify-center text-white disabled:opacity-40 transition-opacity cursor-pointer shrink-0"
              style={{ backgroundColor: primaryColor }}
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          backgroundColor: primaryColor,
          boxShadow: `0 6px 24px ${primaryColor}55`,
        }}
        className="relative flex items-center justify-center h-12 w-12 rounded-full text-white hover:scale-110 active:scale-95 transition-all duration-200 focus:outline-none cursor-pointer"
        aria-label={open ? 'Close site assistant' : `Open ${botName}`}
      >
        {config.showPulse !== false && !open && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 border-2 border-white bg-emerald-500" />
          </span>
        )}
        {open ? <X className="h-5 w-5 text-white" /> : renderLauncherIcon()}
      </button>
    </aside>
  );
}
