import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '../api/auth.api';
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '../schemas/auth.schema';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { extractErrorMessage } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const [success, setSuccess] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: initialToken },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setSubmitError(null);
    try {
      await authApi.resetPassword({
        token: values.token,
        newPassword: values.newPassword,
      });
      setSuccess(true);
    } catch (error) {
      setSubmitError(extractErrorMessage(error));
    }
  };

  return (
    <Card className="shadow-panel">
      <CardContent className="p-6 sm:p-8">
        <div className="mb-6">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <KeyRound className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Reset Password
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Choose a strong new password of at least 10 characters.
          </p>
        </div>

        {success ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
              <p>
                Your password has been updated and all prior sessions have been
                revoked. You may now sign in with your new password.
              </p>
            </div>
            <Link to={ROUTE_PATHS.LOGIN}>
              <Button className="w-full" size="lg">
                Proceed to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {submitError && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-status-danger"
              >
                {submitError}
              </div>
            )}

            <Input
              label="Reset Token"
              placeholder="Paste reset token"
              error={errors.token?.message}
              {...register('token')}
            />

            <Input
              label="New Password"
              type="password"
              autoComplete="new-password"
              helperText="Minimum 10 characters."
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />

            <Input
              label="Confirm New Password"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={isSubmitting}
            >
              Update Password
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
