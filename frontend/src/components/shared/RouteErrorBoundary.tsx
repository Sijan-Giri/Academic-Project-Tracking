import { useRouteError, isRouteErrorResponse, useNavigate } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui';

export default function RouteErrorBoundary() {
  const error = useRouteError() as any;
  const navigate = useNavigate();

  const title = isRouteErrorResponse(error)
    ? `${error.status} — ${error.statusText || 'Error'}`
    : 'Something went wrong';

  const message = isRouteErrorResponse(error)
    ? error.data?.message || 'We could not load this page.'
    : error?.message || 'An unexpected error occurred. Try reloading the page.';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-lg space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-danger-subtle border border-danger text-danger flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            <Home className="w-4 h-4 mr-2" /> Dashboard
          </Button>
          <Button className="btn-primary" onClick={() => window.location.reload()}>
            <RefreshCw className="w-4 h-4 mr-2" /> Reload Page
          </Button>
        </div>
      </div>
    </div>
  );
}
