import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { normalizePlate } from '../lib/format.js';

export default function SearchableSelect({
  options = [],
  value = '',
  onSelect,
  onInputChange,
  onClear,
  placeholder = 'Select...',
  allowCustom = true,
  required = false,
  uppercase = false,
  mono = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const containerRef = useRef(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qNorm = normalizePlate(query);
    if (!q) return options;
    return options.filter(
      (opt) =>
        normalizePlate(opt.searchText || opt.label).includes(qNorm) ||
        (opt.searchText || opt.label).toLowerCase().includes(q)
    );
  }, [options, query]);

  function handleClear() {
    setQuery('');
    setOpen(false);
    if (onClear) {
      onClear();
    } else if (onInputChange) {
      onInputChange('');
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          type="text"
          required={required}
          value={query}
          aria-expanded={open}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setOpen(true);
            if (allowCustom && onInputChange) {
              onInputChange(val);
            }
          }}
          placeholder={placeholder}
          className={`w-full min-h-11 sm:min-h-0 rounded-[14px] border border-[#16161d]/10 bg-white/90 pl-9 ${
            query ? 'pr-16' : 'pr-10'
          } py-2.5 text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition ${
            uppercase ? 'uppercase' : ''
          } ${mono ? 'font-mono font-medium' : ''}`}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Clear field"
              onClick={handleClear}
              className="text-[#64748B] hover:text-[#0F172A] p-1.5 rounded"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle options"
            onClick={() => setOpen((o) => !o)}
            className="text-[#64748B] hover:text-[#0F172A] p-1.5 rounded"
          >
            <ChevronDown
              aria-hidden="true"
              className={`w-4 h-4 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {open && filtered.length > 0 && (
        <ul className="absolute z-30 w-full mt-1.5 bg-white/95 backdrop-blur-xl border border-[#16161d]/10 rounded-[16px] shadow-xl max-h-52 overflow-y-auto divide-y divide-[#16161d]/[0.06] animate-banner-enter">
          {filtered.map((opt) => (
            <li key={opt.key}>
              <button
                type="button"
                onClick={() => {
                  onSelect(opt);
                  setOpen(false);
                }}
                className="w-full min-h-11 sm:min-h-0 px-3 py-2.5 text-left hover:bg-[#EFF6FF] transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-[#0F172A] font-mono truncate">
                  {opt.label}
                </span>
                {opt.sublabel && (
                  <span className="text-[11px] text-[#64748B] shrink-0">
                    {opt.sublabel}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
