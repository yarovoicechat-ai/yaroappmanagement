'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function RouteRoleGuard({ children }: { children: React.ReactNode }) {
    const pathname = usePathname() || '/';
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
                <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-medium">Checking workspace permissions...</p>
            </div>
        );
    }

    const role = String(user?.role || 'user').toLowerCase().replace(/[-_\s]/g, '');
    const isOfficialPowersRoute = pathname === '/official-id-powers' || pathname.startsWith('/official-id-powers/');
    const isBanRoute = pathname === '/bans' || pathname.startsWith('/bans/') || pathname === '/device-limits' || pathname.startsWith('/device-limits/');

    const blocked =
        (isOfficialPowersRoute && role !== 'owner') ||
        (isBanRoute && role !== 'owner' && role !== 'operator');

    if (blocked) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-6">
                <div className="w-24 h-24 rounded-3xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shadow-2xl text-rose-500">
                    <ShieldAlert className="w-12 h-12 animate-pulse" />
                </div>
                <div className="max-w-md space-y-2">
                    <span className="px-3 py-1 text-xs font-semibold tracking-wider text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-full uppercase">
                        HTTP 403 Forbidden
                    </span>
                    <h1 className="text-3xl font-extrabold text-white">Access Restricted</h1>
                    <p className="text-slate-400 text-sm leading-relaxed">
                        {isOfficialPowersRoute
                            ? 'Official ID Powers can only be managed by Platform Owner.'
                            : 'ID Bans and Device Limits & Bans are restricted to Platform Owner and Operator only.'}
                    </p>
                </div>
                <Link
                    href="/"
                    className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-all flex items-center gap-2 border border-slate-700"
                >
                    <ArrowLeft className="w-4 h-4" /> Return to Dashboard
                </Link>
            </div>
        );
    }

    return <>{children}</>;
}
