import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PERMISSIONS } from '@/constants/permissions';
import {
  getPortalHomePath,
  getPortalKind,
  hasPermission,
  isPathAllowedForPortal,
} from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { loginSchema, type LoginFormValues } from '../schemas/auth.schema';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.fullName}`);
      const portal = getPortalKind(user);
      const from = (location.state as { from?: string } | null)?.from;
      const canAccessFrom =
        Boolean(from) &&
        from !== ROUTE_PATHS.LOGIN &&
        isPathAllowedForPortal(from!, portal) &&
        !(
          from === `${ROUTE_PATHS.COLLEGE_HOME}/staff` &&
          !hasPermission(user, PERMISSIONS.COLLEGE_STAFF_MANAGE)
        );
      if (canAccessFrom && from) {
        navigate(from, { replace: true });
        return;
      }
      navigate(getPortalHomePath(user), { replace: true });
    } catch (error) {
      setSubmitError(extractErrorMessage(error, 'Invalid credentials.'));
    }
  };

  return (
    <Card className="rounded-2xl border-slate-200/80 shadow-xl shadow-slate-900/5">
      <CardContent className="p-6 sm:p-8">
        <div className="mb-6">
          <div className="mb-3.5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Sign in to Portal
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Enter your registered email or mobile number and password.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-status-danger"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email or Mobile Number"
            type="text"
            autoComplete="username"
            placeholder="admin@kannuruniversity.ac.in"
            error={errors.identifier?.message}
            {...register('identifier')}
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-foreground"
              >
                Password
              </label>
              <Link
                to={ROUTE_PATHS.FORGOT_PASSWORD}
                className="text-xs font-medium text-accent hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password)}
                className="flex h-9 w-full rounded-md border border-border bg-surface px-3 py-1.5 pr-10 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-status-danger" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={isSubmitting}
          >
            Sign In
          </Button>

          <p className="pt-2 text-center text-xs text-foreground-muted">
            New student applicant?{' '}
            <Link
              to="/register"
              className="font-medium text-accent hover:underline"
            >
              Register for FYUGP Admission
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
