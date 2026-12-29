import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { applicationsApi } from '@/features/applications/api/applications.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { extractErrorMessage } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function VerifyContactPage() {
  const [searchParams] = useSearchParams();
  const [identifier, setIdentifier] = React.useState(
    searchParams.get('identifier') || '',
  );
  const [otp, setOtp] = React.useState('');
  const [verified, setVerified] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [resending, setResending] = React.useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await applicationsApi.verifyContact({ identifier, otp });
      toast.success(res.message);
      setVerified(true);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!identifier.trim()) {
      toast.error('Enter your registered email or mobile number first.');
      return;
    }
    setResending(true);
    try {
      const res = await applicationsApi.resendVerification({ identifier });
      toast.success(res.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <Card className="rounded-2xl border-slate-200/80 shadow-xl shadow-slate-900/5">
      <CardContent className="p-6 sm:p-8">
        <div className="mb-5">
          <div className="mb-3.5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Verify Contact
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Enter the 6-digit verification code sent to your registered email or
            mobile number.
          </p>
        </div>

        {verified ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
              <p>
                Your contact has been verified and your student account is now
                active.
              </p>
            </div>
            <Link to={ROUTE_PATHS.LOGIN}>
              <Button className="w-full" size="lg">
                Sign In to Student Portal
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <Input
              label="Registered Email or Mobile"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <Input
              label="6-Digit Verification Code"
              placeholder="123456"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              required
            />
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Verify &amp; Activate Account
            </Button>
            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="font-medium text-accent hover:underline disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend Code'}
              </button>
              <Link to={ROUTE_PATHS.LOGIN} className="text-foreground-muted hover:text-foreground">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
