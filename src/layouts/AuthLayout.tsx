import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { systemSettingsApi } from '@/features/system-settings/api/system-settings.api';

export function AuthLayout() {
  const { data: publicSettings } = useQuery({
    queryKey: ['system-settings', 'public'],
    queryFn: systemSettingsApi.getPublic,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const universityName =
    String(publicSettings?.university_display_name || 'Kannur University');
  const portalTitle =
    String(publicSettings?.portal_title || 'FYUGP Admission Management Portal');
  const helpText = String(
    publicSettings?.public_help_text ||
      'For portal assistance, contact the Kannur University Admission Helpdesk.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      <div className="flex flex-col justify-between bg-primary px-8 py-10 text-primary-foreground lg:w-[42%] lg:px-12 lg:py-14">
        <div className="flex items-center gap-3">
          <img
            src="/assets/ku-crest.svg"
            alt="Kannur University Emblem"
            className="h-11 w-11 rounded-lg bg-white/10 p-1"
          />
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              {universityName}
            </p>
            <h1 className="text-lg font-semibold leading-tight text-white">
              {portalTitle}
            </h1>
          </div>
        </div>

        <div className="my-10 space-y-4 lg:my-0">
          <p className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-200">
            Centralized Admission Administration
          </p>
          <h2 className="text-2xl font-semibold leading-snug text-white lg:text-3xl">
            Secure foundation for FYUGP admission governance.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Manage authorized personnel, role-based permissions, academic-year
            lifecycles, and audited institutional settings from one unified
            workspace.
          </p>
        </div>

        <div className="border-t border-white/15 pt-5 text-xs text-slate-300">
          <p>{helpText}</p>
        </div>
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
