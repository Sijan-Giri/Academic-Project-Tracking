import { useState, createContext, useContext } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock } from 'lucide-react';
import Sidebar from '@/components/shared/Sidebar';
import Header from '@/components/shared/Header';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/store';
import { ROUTES } from '@/constants';
import { cn } from '@/lib';

interface SidebarContextType {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
}

const SidebarContext = createContext<SidebarContextType>({ isOpen: false, toggle: () => {}, close: () => {} });
export const useSidebar = () => useContext(SidebarContext);

export default function DashboardLayout() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const inst = user?.institution;

  const now = Date.now();
  const trialEndMs = inst?.trialEndsAt ? new Date(inst.trialEndsAt).getTime() : null;
  const billingEndMs = inst?.billingCycleEndsAt ? new Date(inst.billingCycleEndsAt).getTime() : null;
  const isTrialExpired = inst?.status === 'TRIAL' && trialEndMs !== null && trialEndMs < now;
  const isCycleExpired = inst?.status === 'ACTIVE' && billingEndMs !== null && billingEndMs < now;
  const isExpired = isTrialExpired || isCycleExpired;
  const trialDaysLeft =
    inst?.status === 'TRIAL' && trialEndMs !== null && trialEndMs >= now
      ? Math.ceil((trialEndMs - now) / (24 * 60 * 60 * 1000))
      : null;

  return (
    <SidebarContext.Provider value={{ isOpen, toggle: () => setIsOpen(!isOpen), close: () => setIsOpen(false) }}>
      <div className="min-h-screen dark:bg-[#0f1117] dark:text-white bg-slate-50 text-slate-900 transition-colors duration-200">
        {}
        {isOpen && (
          <div className="fixed inset-0 z-40 overlay-dark lg:hidden" onClick={() => setIsOpen(false)} />
        )}
        
        <Sidebar className={cn("fixed bottom-0 top-0 z-50 transition-all duration-300 lg:left-0", isOpen ? "left-0 w-64" : "-left-64 w-64 lg:left-0 lg:w-20 lg:hover:w-64 group")} />
        
        <div className={cn("flex min-h-screen flex-col transition-all duration-300", "lg:pl-20")}>
          <Header className="fixed top-0 z-30 w-full header-border header-bg border-b backdrop-blur-md lg:w-[calc(100%-5rem)] shadow-sm" />
          <main className="mt-16 flex-1 p-6 lg:p-8 space-y-5">
            {isExpired && user?.role !== 'SUPER_ADMIN' && (
              <div className="rounded-xl bg-danger-subtle border border-danger px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-danger">
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Your {isTrialExpired ? 'free pilot' : 'annual subscription'} has expired. This workspace is in <strong>read-only mode</strong> until renewed.
                  </span>
                </div>
                {user?.role === 'ADMIN' && (
                  <Button size="sm" className="btn-primary h-7 text-xs" onClick={() => navigate(ROUTES.ADMIN_BILLING)}>
                    Renew Now
                  </Button>
                )}
              </div>
            )}

            {!isExpired && trialDaysLeft !== null && trialDaysLeft <= 7 && user?.role === 'ADMIN' && (
              <div className="rounded-xl bg-warning-subtle border border-warning px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-warning">
                <div className="flex items-center gap-2 font-medium">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>
                    Your 30-day free pilot ends in <strong>{trialDaysLeft} {trialDaysLeft === 1 ? 'day' : 'days'}</strong>. Upgrade anytime to avoid read-only interruption.
                  </span>
                </div>
                <Button size="sm" variant="outline" className="h-7 text-xs border-warning text-warning" onClick={() => navigate(ROUTES.ADMIN_BILLING)}>
                  View Plans
                </Button>
              </div>
            )}

            <Outlet />
          </main>
        </div>
      </div>
    </SidebarContext.Provider>
  );
}
