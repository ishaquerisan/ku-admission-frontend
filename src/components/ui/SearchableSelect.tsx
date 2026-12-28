import * as React from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchableSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  searchText?: string;
}

interface SearchableSelectProps {
  label?: string;
  placeholder?: string;
  emptyText?: string;
  options: SearchableSelectOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function SearchableSelect({
  label,
  placeholder = 'Search and select...',
  emptyText = 'No matching results found.',
  options,
  value,
  onChange,
  disabled = false,
  className,
}: SearchableSelectProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const selectedOption = React.useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value],
  );

  // Close dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = `${o.label} ${o.sublabel || ''} ${o.searchText || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  const displayValue = open ? query : selectedOption?.label || '';

  return (
    <div ref={containerRef} className={cn('relative w-full space-y-1.5', className)}>
      {label && (
        <label className="block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
        <input
          ref={inputRef}
          type="text"
          disabled={disabled}
          value={displayValue}
          placeholder={
            open && selectedOption ? selectedOption.label : placeholder
          }
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
            }
          }}
          onClick={() => {
            if (!disabled && !open) {
              setOpen(true);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              setQuery('');
              inputRef.current?.blur();
            } else if (e.key === 'Enter' && open && filtered.length > 0) {
              e.preventDefault();
              onChange(filtered[0].value);
              setQuery('');
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          className="flex h-10 w-full rounded-md border border-border bg-surface pl-9 pr-14 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {(value || query) && !disabled && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange('');
                setQuery('');
                setOpen(true);
                inputRef.current?.focus();
              }}
              aria-label="Clear selection"
              className="rounded p-1 text-foreground-muted hover:bg-slate-100 hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (disabled) return;
              if (open) {
                setOpen(false);
                setQuery('');
              } else {
                setOpen(true);
                inputRef.current?.focus();
              }
            }}
            aria-label="Toggle options"
            className="rounded p-1 text-foreground-muted hover:bg-slate-100 hover:text-foreground"
          >
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform',
                open && 'rotate-180',
              )}
            />
          </button>
        </div>
      </div>

      {open && !disabled && (
        <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-lg">
          {filtered.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-foreground-muted">
              {emptyText}
            </p>
          ) : (
            filtered.map((opt) => {
              const isSelected = opt.value === value;
              const selectOption = () => {
                onChange(opt.value);
                setQuery('');
                setOpen(false);
                inputRef.current?.blur();
              };
              return (
                <button
                  key={opt.value}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    selectOption();
                  }}
                  onClick={selectOption}
                  className={cn(
                    'flex w-full items-start justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50',
                    isSelected && 'bg-primary/5',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {opt.label}
                    </p>
                    {opt.sublabel && (
                      <p className="truncate text-xs text-foreground-muted">
                        {opt.sublabel}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
