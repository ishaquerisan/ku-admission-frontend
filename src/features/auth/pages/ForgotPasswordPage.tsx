import * as React from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { authApi } from '../api/auth.api';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../schemas/auth.schema';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { extractErrorMessage } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function ForgotPasswordPage() {
  const [submittedMessage, setSubmittedMessage] = React.useState<string | null>(
    null,
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitError(null);
    try {
      const res = await authApi.forgotPassword(values);
      setSubmittedMessage(res.message);
    } catch (error) {
      setSubmitError(extractErrorMessage(error));
    }
  };

  return (
    <Card className="shadow-panel">
      <CardContent className="p-6 sm:p-8">
        <div className="mb-6">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Mail className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Forgot Password
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Enter your account email or mobile number to request a password reset
            link.
          </p>
        </div>

        {submittedMessage ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
              <p>{submittedMessage}</p>
            </div>
            <Link
              to={ROUTE_PATHS.LOGIN}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to sign in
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
              label="Email or Mobile Number"
              placeholder="admin@kannuruniversity.ac.in"
              error={errors.identifier?.message}
              {...register('identifier')}
            />

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={isSubmitting}
            >
              Send Reset Instructions
            </Button>

            <div className="pt-2 text-center">
              <Link
                to={ROUTE_PATHS.LOGIN}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
