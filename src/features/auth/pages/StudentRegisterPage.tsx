import * as React from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CalendarClock, Clock, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import {
  applicationsApi,
  type RegistrationWindowValidation,
} from '@/features/applications/api/applications.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function StudentRegisterPage() {
  const navigate = useNavigate();
  const params = useParams<{ windowPublicId?: string }>();
  const [searchParams] = useSearchParams();
  const windowPublicId =
    params.windowPublicId?.trim() || searchParams.get('window')?.trim() || undefined;

  const [windowChecking, setWindowChecking] = React.useState(Boolean(windowPublicId));
  const [windowValidation, setWindowValidation] =
    React.useState<RegistrationWindowValidation | null>(null);
  const [windowCheckError, setWindowCheckError] = React.useState<string | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    consentAccepted: false,
  });

  React.useEffect(() => {
    if (!windowPublicId) {
      setWindowChecking(false);
      setWindowValidation(null);
      setWindowCheckError(null);
      return;
    }

    let cancelled = false;
    setWindowChecking(true);
    setWindowCheckError(null);

    applicationsApi
      .getRegistrationWindow(windowPublicId)
      .then((res) => {
        if (!cancelled) {
          setWindowValidation(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setWindowCheckError(
            extractErrorMessage(err, 'Unable to validate this registration link.'),
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setWindowChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [windowPublicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.consentAccepted) {
      setError('Please accept the portal terms and privacy notice.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await applicationsApi.registerStudent({
        fullName: form.fullName,
        email: form.email,
        mobile: form.mobile,
        password: form.password,
        consentAccepted: true,
        ...(windowPublicId ? { windowPublicId } : {}),
      });
      toast.success(res.message);
      navigate(
        `${ROUTE_PATHS.VERIFY_CONTACT}?identifier=${encodeURIComponent(form.email)}`,
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (windowChecking) {
    return (
      <Card className="shadow-panel">
        <CardContent className="space-y-4 p-6 sm:p-8">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (windowPublicId && (windowCheckError || (windowValidation && !windowValidation.valid))) {
    const isExpired = windowValidation?.reasonCode === 'WINDOW_EXPIRED';
    const isNotOpenYet = windowValidation?.reasonCode === 'WINDOW_NOT_OPEN_YET';
    const winInfo = windowValidation?.window;

    return (
      <Card className="shadow-panel">
        <CardContent className="p-6 sm:p-8">
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-red-50 text-status-danger">
            {isNotOpenYet ? (
              <Clock className="h-5 w-5 text-amber-600" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            {isExpired
              ? 'Registration Link Expired'
              : isNotOpenYet
                ? 'Registration Window Not Open Yet'
                : 'Invalid Registration Link'}
          </h2>
          <p className="mt-1.5 text-sm text-foreground-muted">
            {windowCheckError || windowValidation?.message}
          </p>

          {winInfo && (
            <div className="mt-4 space-y-1.5 rounded-md border border-border bg-slate-50 p-3.5 text-xs">
              <p className="font-semibold text-foreground">
                {winInfo.routeName}
                {winInfo.academicYear ? ` (${winInfo.academicYear.name})` : ''}
              </p>
              <p className="text-foreground-muted">
                Opens: {formatDateTimeIST(winInfo.opensAt)}
              </p>
              <p className="text-foreground-muted">
                Closes:{' '}
                <strong className="text-foreground">
                  {formatDateTimeIST(winInfo.closesAt)}
                </strong>
              </p>
            </div>
          )}

          <div className="mt-6 space-y-3">
            <Link to={ROUTE_PATHS.LOGIN}>
              <Button className="w-full" size="lg">
                Already Registered? Sign In to Portal
              </Button>
            </Link>
            <p className="text-center text-xs text-foreground-muted">
              Contact the university admission office if you believe this link
              should still be active.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border-slate-200/80 shadow-xl shadow-slate-900/5">
      <CardContent className="p-6 sm:p-8">
        <div className="mb-5">
          <div className="mb-3.5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-teal-700 text-white shadow-sm">
            <UserPlus className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Student Primary Registration
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Complete your primary registration first. Once verified, sign in to
            apply for FYUGP admission.
          </p>
        </div>

        {windowValidation?.valid && windowValidation.window && (
          <div className="mb-4 flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
            <div>
              <p className="font-semibold">
                {windowValidation.window.routeName}
                {windowValidation.window.academicYear
                  ? ` · ${windowValidation.window.academicYear.name}`
                  : ''}
              </p>
              <p className="mt-0.5 text-emerald-800">
                Registration closes on{' '}
                <strong>
                  {formatDateTimeIST(windowValidation.window.closesAt)}
                </strong>
              </p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-status-danger"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label="Full Name (as per Plus Two / Qualifying Certificate)"
            placeholder="e.g., Ananya Krishnan"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="student@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label="Mobile Number"
            placeholder="9876543210"
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            required
          />
          <Input
            label="Password"
            type="password"
            helperText="Minimum 10 characters."
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
          />

          <label className="flex items-start gap-2.5 pt-1 text-xs text-foreground-muted">
            <input
              type="checkbox"
              checked={form.consentAccepted}
              onChange={(e) =>
                setForm({ ...form, consentAccepted: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-border"
            />
            <span>
              I agree to the Kannur University FYUGP Admission Portal terms of use
              and privacy notice.
            </span>
          </label>

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Create Account &amp; Send Verification Code
          </Button>

          <p className="pt-2 text-center text-xs text-foreground-muted">
            Already registered?{' '}
            <Link to={ROUTE_PATHS.LOGIN} className="font-medium text-primary hover:underline">
              Sign in here
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
