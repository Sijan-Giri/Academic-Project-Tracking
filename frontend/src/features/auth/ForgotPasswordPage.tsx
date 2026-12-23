import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, CheckCircle2, ExternalLink } from 'lucide-react';
import { Button, Input, Label } from '@/components';
import { forgotPassword } from '@/api';
import { ROUTES } from '@/constants';

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [isPending, setIsPending] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    setIsPending(true);
    try {
      const res = await forgotPassword(values.email);
      setSubmittedMsg(res.message);
      if (res.devResetUrl) setDevResetUrl(res.devResetUrl);
      toast.success('Reset instructions sent!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to process request');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white mb-2">Forgot password?</h2>
        <p className="text-dark-muted">Enter your account email and we will send you a password reset link.</p>
      </div>

      {submittedMsg ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-success-subtle border border-success text-success text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-medium">{submittedMsg}</p>
              {devResetUrl && (
                <a
                  href={devResetUrl}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold underline text-indigo-300 hover:text-indigo-200"
                >
                  Open Dev Reset Link <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <Link to={ROUTES.LOGIN} className="block">
            <Button variant="outline" className="w-full border-white/15 text-white bg-white/5 hover:bg-white/10">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="forgot-email" className="label-dark">Email address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
              <Input
                id="forgot-email"
                {...register('email')}
                type="email"
                placeholder="you@institution.edu"
                className="pl-10 input-dark focus-visible:ring-brand"
              />
            </div>
            {errors.email && <p className="text-danger text-xs">{errors.email.message}</p>}
          </div>

          <Button
            type="submit"
            size="lg"
            isLoading={isPending}
            loadingText="Sending Reset Link..."
            className="w-full gradient-brand gradient-brand-hover text-white border-0"
          >
            Send Reset Link
          </Button>

          <p className="text-center text-sm text-dark-muted">
            Remembered your password?{' '}
            <Link to={ROUTES.LOGIN} className="text-brand font-semibold underline">
              Sign In
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
