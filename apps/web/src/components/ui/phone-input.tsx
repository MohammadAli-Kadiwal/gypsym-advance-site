'use client';

import * as React from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { COUNTRY_DIAL_OPTIONS, type CountryDialOption } from './phone-countries';

export { COUNTRY_DIAL_OPTIONS, type CountryDialOption };

interface PhoneInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: boolean;
  compact?: boolean;
  className?: string;
}

function parsePhoneValue(raw: string): { country: CountryDialOption; local: string } {
  const trimmed = (raw || '').trim();
  if (trimmed.startsWith('+')) {
    // Match longest dial code first (e.g. +971 before +9)
    const sorted = [...COUNTRY_DIAL_OPTIONS].sort((a, b) => b.dialCode.length - a.dialCode.length);
    const matched = sorted.find(
      (c) => trimmed === c.dialCode || trimmed.startsWith(`${c.dialCode} `) || trimmed.startsWith(c.dialCode)
    );
    if (matched) {
      const rest = trimmed.slice(matched.dialCode.length).trimStart();
      return { country: matched, local: rest };
    }
  }
  return { country: COUNTRY_DIAL_OPTIONS[0]!, local: trimmed };
}

export function PhoneInput({
  id,
  value,
  onChange,
  placeholder = '90991 00440',
  error = false,
  compact = false,
  className = '',
}: PhoneInputProps) {
  const parsed = React.useMemo(() => parsePhoneValue(value), [value]);
  const [selectedCountry, setSelectedCountry] = React.useState<CountryDialOption>(parsed.country);
  const [localNumber, setLocalNumber] = React.useState<string>(parsed.local);
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Sync if parent clears or sets value externally
  React.useEffect(() => {
    if (!value) {
      setLocalNumber('');
      return;
    }
    const next = parsePhoneValue(value);
    if (value.startsWith('+')) {
      setSelectedCountry(next.country);
      setLocalNumber(next.local);
    } else {
      setLocalNumber(value);
    }
  }, [value]);

  React.useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const filteredCountries = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRY_DIAL_OPTIONS;
    return COUNTRY_DIAL_OPTIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        c.dialCode.includes(q)
    );
  }, [search]);

  const emitChange = (country: CountryDialOption, local: string) => {
    const cleaned = local.trim();
    if (!cleaned) {
      onChange('');
      return;
    }
    onChange(`${country.dialCode} ${cleaned}`);
  };

  const handleLocalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextLocal = e.target.value;
    setLocalNumber(nextLocal);
    emitChange(selectedCountry, nextLocal);
  };

  const handleSelectCountry = (country: CountryDialOption) => {
    setSelectedCountry(country);
    setOpen(false);
    setSearch('');
    emitChange(country, localNumber);
  };

  const cleanPlaceholder = placeholder.replace(/^\+\d+\s*/, '');

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`flex items-stretch w-full overflow-hidden transition-all ${
          compact
            ? `h-8 sm:h-8.5 rounded-lg bg-[#f4f3ef] dark:bg-neutral-800/60 border ${
                error
                  ? 'border-rose-500'
                  : 'border-neutral-200/80 dark:border-neutral-700 focus-within:bg-white dark:focus-within:bg-neutral-900 focus-within:ring-1.5 focus-within:ring-[#d9287c]/50'
              }`
            : `rounded-xl bg-white dark:bg-neutral-900 border shadow-2xs ${
                error
                  ? 'border-rose-500'
                  : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 focus-within:border-[#d9287c] focus-within:ring-2 focus-within:ring-[#d9287c]/20'
              }`
        }`}
      >
        {/* Country Code Trigger */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={`Select country code (current: ${selectedCountry.name} ${selectedCountry.dialCode})`}
          aria-expanded={open}
          className={`inline-flex items-center gap-1.5 shrink-0 border-r border-neutral-200 dark:border-neutral-700 bg-neutral-50/90 dark:bg-neutral-800/80 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-100 transition-colors cursor-pointer ${
            compact ? 'px-2 text-[11px]' : 'px-2.5 sm:px-3 text-xs sm:text-sm'
          }`}
        >
          <span className="text-sm leading-none" aria-hidden="true">
            {selectedCountry.flag}
          </span>
          <span className="font-medium tabular-nums">{selectedCountry.dialCode}</span>
          <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {/* Local Phone Input */}
        <input
          id={id}
          type="tel"
          value={localNumber}
          onChange={handleLocalChange}
          placeholder={cleanPlaceholder || '000 000 0000'}
          className={`w-full min-w-0 bg-transparent text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none ${
            compact ? 'px-2.5 text-xs' : 'px-3 py-2.5 sm:py-3 text-xs sm:text-sm'
          }`}
        />
      </div>

      {/* Country Dropdown */}
      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-50 w-64 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country or code..."
              autoFocus
              className="w-full bg-transparent text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none"
            />
          </div>
          <div
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            className="max-h-52 overflow-y-auto overscroll-contain py-1"
          >
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-2 text-xs text-neutral-500">No country found</div>
            ) : (
              filteredCountries.map((c) => {
                const active = c.iso === selectedCountry.iso && c.dialCode === selectedCountry.dialCode;
                return (
                  <button
                    key={`${c.iso}-${c.dialCode}`}
                    type="button"
                    onClick={() => handleSelectCountry(c)}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#d9287c]/10 text-[#d9287c] font-semibold'
                        : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="text-sm leading-none shrink-0">{c.flag}</span>
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
                      {c.dialCode}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
