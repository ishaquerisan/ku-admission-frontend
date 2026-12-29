import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { systemSettingsApi } from '@/features/system-settings/api/system-settings.api';

export function AuthLayout() {
  const { data: publicSettings } = useQuery({
    queryKey: ['system-settings', 'public'],
    queryFn: systemSettingsApi.getPublic,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const universityName = String(
    publicSettings?.university_display_name || 'Kannur University',
  );
  const portalTitle = String(
    publicSettings?.portal_title || 'FYUGP Admission Portal',
  );
  const helpText = String(
    publicSettings?.public_help_text ||
      'For portal assistance, contact the Kannur University Admission Helpdesk.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-100 via-background to-teal-50/40 lg:flex-row">
      {/* Branded Hero Panel (compact header on mobile, rich split panel on desktop) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0D2136] via-[#17324D] to-[#0E5961] px-6 py-7 text-primary-foreground lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:px-12 lg:py-14">
        {/* Decorative subtle glow orbs */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative flex items-center gap-3.5">
          <img
            src="/assets/ku-crest.svg"
            alt="Kannur University Emblem"
            className="h-11 w-11 rounded-xl bg-white/10 p-1.5 ring-1 ring-white/20 backdrop-blur-xs"
          />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-200">
              {universityName}
            </p>
            <h1 className="text-base font-semibold leading-tight text-white sm:text-lg">
              {portalTitle}
            </h1>
          </div>
        </div>

        <div className="relative mt-6 hidden space-y-6 lg:my-0 lg:block">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/25 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            Centralised Allotment Process (CAP · FYUGP)
          </span>
          <h2 className="text-3xl font-bold leading-snug tracking-tight text-white">
            Your gateway to Kannur University undergraduate admissions.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-slate-200/90">
            Apply online, select eligible college &amp; programme preferences,
            track your published rank list, and complete fee confirmation from
            any device.
          </p>

          <ul className="space-y-2.5 pt-2 text-xs text-slate-200">
            {[
              'Automatic eligibility & index mark calculation',
              'Real-time published rank lists & seat allotment tracking',
              'Secure SBI e-Pay fee confirmation & digital receipts',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-5 hidden items-center gap-2 border-t border-white/15 pt-5 text-xs text-slate-300 lg:flex">
          <ShieldCheck className="h-4 w-4 shrink-0 text-teal-300" />
          <p>{helpText}</p>
        </div>
      </div>

      {/* Form Panel */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8 lg:py-12">
        <div className="w-full max-w-md">
          <Outlet />
          <p className="mt-6 text-center text-xs text-foreground-muted lg:hidden">
            {helpText}
          </p>
        </div>
      </main>
    </div>
  );
}
