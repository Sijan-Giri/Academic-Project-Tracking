import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Button, Input, Label } from '@/components';
import { resetPassword } from '@/api';
import { ROUTES } from '@/constants';

const schema = z
  .object({
    newPassword: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const [isPending, setIsPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    if (!token) {
      toast.error('Reset token is missing from the link.');
      return;
    }
    setIsPending(true);
    try {
      const res = await resetPassword(token, values.newPassword);
      toast.success(res.message || 'Password reset successfully!');
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Reset link is invalid or expired.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white mb-2">Set new password</h2>
        <p className="text-dark-muted">Choose a strong password for your APTS account.</p>
      </div>

      {!token ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-danger-subtle border border-danger text-danger text-sm flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Missing or invalid reset token. Please request a new password reset link.</span>
          </div>
          <Link to={ROUTES.FORGOT_PASSWORD} className="block">
            <Button className="w-full gradient-brand gradient-brand-hover text-white border-0">
              Request New Reset Link
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="reset-new-pw" className="label-dark">New Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
              <Input
                id="reset-new-pw"
                {...register('newPassword')}
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="pl-10 pr-10 input-dark focus-visible:ring-brand"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-dark-muted hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            {errors.newPassword && <p className="text-danger text-xs">{errors.newPassword.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reset-confirm-pw" className="label-dark">Confirm New Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
              <Input
                id="reset-confirm-pw"
                {...register('confirmPassword')}
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="pl-10 input-dark focus-visible:ring-brand"
              />
            </div>
            {errors.confirmPassword && <p className="text-danger text-xs">{errors.confirmPassword.message}</p>}
          </div>

          <Button
            type="submit"
            size="lg"
            isLoading={isPending}
            loadingText="Updating Password..."
            className="w-full gradient-brand gradient-brand-hover text-white border-0"
          >
            Reset Password
          </Button>

          <p className="text-center text-sm text-dark-muted">
            <Link to={ROUTES.LOGIN} className="text-brand font-semibold underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
