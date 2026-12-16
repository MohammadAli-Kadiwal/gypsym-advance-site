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
  launcherIcon?: 'chat' | 'bot' | 'sparkles' | 'help' | 'custom';
  customIconUrl?: string | null;
  showPulse?: boolean;
  enableLeadCapture?: boolean;
  quickReplies?: string[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  links?: Array<{ label: string; url: string }>;
  isTyping?: boolean;
  offerLeadCapture?: boolean;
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
  const [showLeadForm, setShowLeadForm] = React.useState(false);
  const [leadName, setLeadName] = React.useState('');
  const [leadEmail, setLeadEmail] = React.useState('');
  const [leadMessage, setLeadMessage] = React.useState('');
  const [leadSubmitting, setLeadSubmitting] = React.useState(false);
  const [leadSubmitted, setLeadSubmitted] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const typingTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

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
    return () => {
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    };
  }, []);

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
    if (config.launcherIcon === 'custom' && config.customIconUrl) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.customIconUrl}
          alt={botName}
          className={`${className} object-contain`}
        />
      );
    }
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

  const streamBotReply = (
    fullText: string,
    links: Array<{ label: string; url: string }>,
    offerLeadCapture = false
  ) => {
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    const msgId = `b-${Date.now()}`;
    const tokens = fullText.split(/(\s+)/);
    let cursor = 0;

    setMessages((prev) => [
      ...prev,
      { id: msgId, role: 'bot', text: '', links: [], isTyping: true, offerLeadCapture: false },
    ]);

    typingTimerRef.current = setInterval(() => {
      cursor += 2;
      const done = cursor >= tokens.length;
      const slice = done ? fullText : tokens.slice(0, cursor).join('');

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                text: slice,
                links: done ? links : [],
                isTyping: !done,
                offerLeadCapture: done ? offerLeadCapture : false,
              }
            : m
        )
      );

      if (done && typingTimerRef.current) {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
        setLoading(false);
      }
    }, 24);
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
      const [res] = await Promise.all([
        fetch(`${getApiBaseUrl()}/chatbot/ask`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text }),
        }),
        new Promise((r) => setTimeout(r, 380)),
      ]);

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
      const isFallback = data?.matchedSource === 'fallback';
      if (isFallback && !leadMessage) {
        setLeadMessage(text);
      }
      streamBotReply(
        answerText,
        links,
        Boolean(isFallback && config.enableLeadCapture !== false)
      );
    } catch {
      streamBotReply(
        config.fallbackMessage ||
          'Unable to reach site info right now. You can browse our services or contact our team directly.',
        [
          { label: 'Explore Services', url: '/services' },
          { label: 'Contact Us', url: '/contact' },
        ],
        Boolean(config.enableLeadCapture !== false)
      );
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadEmail.trim() || leadSubmitting) return;
    setLeadSubmitting(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: leadName.trim(),
          businessEmail: leadEmail.trim(),
          serviceCategory: 'Site Chatbot',
          projectDescription: leadMessage.trim() || 'Inquiry submitted via Site Chatbot',
        }),
      });
      if (!res.ok) throw new Error('Failed to submit');
      setLeadSubmitted(true);
      setShowLeadForm(false);
      setLeadName('');
      setLeadEmail('');
      setLeadMessage('');
      setMessages((prev) => [
        ...prev,
        {
          id: `b-lead-${Date.now()}`,
          role: 'bot',
          text: 'Thank you! Your message has been sent to our engineering team. We will get back to you shortly.',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-lead-err-${Date.now()}`,
          role: 'bot',
          text: 'Could not send directly right now. Please use our Contact page to reach us.',
          links: [{ label: 'Open Contact Page', url: '/contact' }],
        },
      ]);
    } finally {
      setLeadSubmitting(false);
    }
  };

  const handleReset = () => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setLoading(false);
    setMessages([{ id: 'welcome', role: 'bot', text: welcomeMessage }]);
  };

  return (
    <aside
      aria-label="Site Assistant Chatbot"
      className={`fixed ${bottomOffsetClass} ${sideClass} z-50 pointer-events-auto flex flex-col ${
        position === 'left' ? 'items-start' : 'items-end'
      }`}
    >
      {/* Chat Window — data-lenis-prevent ensures mouse-wheel scrolling works smoothly */}
      {open && (
        <div
          data-lenis-prevent="true"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[380px] h-[480px] max-h-[72vh] rounded-3xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.28)] overflow-hidden flex flex-col animate-in fade-in-0 zoom-in-95 duration-200"
        >
          {/* Header */}
          <div
            className="px-4 py-3.5 text-white flex items-center justify-between shrink-0 relative overflow-hidden"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-black/15 pointer-events-none" />
            <div className="flex items-center gap-3 min-w-0 relative z-10">
              <div className="relative h-9 w-9 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/15 flex items-center justify-center shrink-0">
                {renderLauncherIcon('h-4 w-4 text-white')}
                {config.showPulse !== false && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-neutral-900" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold truncate leading-tight">{botName}</div>
                <div className="text-[11px] opacity-80 truncate flex items-center gap-1.5 mt-0.5">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>{botSubtitle}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 relative z-10">
              <button
                type="button"
                onClick={handleReset}
                className="p-1.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
                title="Close chat"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Messages Area */}
          <div
            ref={scrollRef}
            data-lenis-prevent="true"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5 bg-neutral-50/80 dark:bg-neutral-950/70"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'bot' && (
                  <div
                    className="h-6 w-6 rounded-full flex items-center justify-center shrink-0 mb-0.5 text-white shadow-2xs"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {renderLauncherIcon('h-3 w-3 text-white')}
                  </div>
                )}

                <div
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  } space-y-1.5 max-w-[82%]`}
                >
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'rounded-br-sm text-white shadow-xs'
                        : 'rounded-bl-sm bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-neutral-800 dark:text-neutral-100 shadow-2xs'
                    }`}
                    style={msg.role === 'user' ? { backgroundColor: primaryColor } : undefined}
                  >
                    {msg.text}
                    {msg.isTyping && (
                      <span className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-current opacity-70 animate-pulse rounded-xs" />
                    )}
                  </div>

                  {(msg.links && msg.links.length > 0) || msg.offerLeadCapture ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5 animate-in fade-in-0 duration-200">
                      {msg.links?.map((lnk, idx) => (
                        <Link
                          key={idx}
                          href={lnk.url}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 hover:border-[#d9287c] hover:text-[#d9287c] transition-colors shadow-2xs"
                        >
                          <span>{lnk.label}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      ))}
                      {msg.offerLeadCapture && !leadSubmitted && (
                        <button
                          type="button"
                          onClick={() => setShowLeadForm(true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer shadow-2xs"
                          style={{ backgroundColor: primaryColor }}
                        >
                          <span>Leave a message</span>
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {/* 3-Dot Typing Indicator while fetching */}
            {loading && !messages.some((m) => m.isTyping) && (
              <div className="flex items-end gap-2 justify-start animate-in fade-in-0 duration-150">
                <div
                  className="h-6 w-6 rounded-full flex items-center justify-center shrink-0 mb-0.5 text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {renderLauncherIcon('h-3 w-3 text-white')}
                </div>
                <div className="rounded-2xl rounded-bl-sm bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 px-3.5 py-3 shadow-2xs flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-400 animate-bounce" />
                </div>
              </div>
            )}

            {/* Quick Reply Chips on initial state */}
            {messages.length <= 1 && quickReplies.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5 pl-8">
                {quickReplies.map((qr, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(qr)}
                    className="text-left text-[11px] font-medium px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-[#d9287c] hover:text-[#d9287c] hover:bg-[#d9287c]/5 transition-all cursor-pointer shadow-2xs"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            )}

            {/* Inline Lead Capture Form */}
            {showLeadForm && !leadSubmitted && (
              <form
                onSubmit={handleLeadSubmit}
                className="ml-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 space-y-2 shadow-sm animate-in fade-in-0 duration-200"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-neutral-900 dark:text-white">
                    Send a message to our team
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowLeadForm(false)}
                    className="text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-2.5 py-1.5 text-xs focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="Work email"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-2.5 py-1.5 text-xs focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={leadMessage}
                  onChange={(e) => setLeadMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-2.5 py-1.5 text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={leadSubmitting}
                  className="w-full rounded-xl py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: primaryColor }}
                >
                  {leadSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              className="flex-1 rounded-xl bg-neutral-100/80 dark:bg-neutral-800/80 px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-700"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="h-8 w-8 rounded-full flex items-center justify-center text-white disabled:opacity-40 hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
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
          boxShadow: `0 8px 28px ${primaryColor}55`,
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
