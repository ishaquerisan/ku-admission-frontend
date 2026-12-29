import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-slate-100 text-slate-700 border-slate-200/90',
  primary: 'bg-[#0F2942]/10 text-[#0F2942] border-[#0F2942]/20',
  accent: 'bg-teal-50 text-teal-800 border-teal-200/90',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/90',
  danger: 'bg-red-50 text-red-700 border-red-200/90',
  muted: 'bg-slate-50 text-slate-500 border-slate-200/80',
};

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
