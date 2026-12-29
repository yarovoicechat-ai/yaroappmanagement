'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PhoneCall,
  Power,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Video,
  XCircle,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';

type RtcProviderType = 'AGORA' | 'YARO_RTC' | 'NONE';
type RtcScope = 'voiceCalls' | 'videoCalls' | 'voiceRooms' | 'liveStreaming';

interface ProviderSettingsData {
  environment: 'production' | 'staging';
  activeProvider: RtcProviderType;
  agoraEnabled: boolean;
  yaroRtcEnabled: boolean;
  perServiceEnabled: boolean;
  serviceScopes: {
    voiceCalls: RtcProviderType;
    videoCalls: RtcProviderType;
    voiceRooms: RtcProviderType;
    liveStreaming: RtcProviderType;
  };
  health: {
    agora: {
      status: string;
      connectionStatus: string;
      appIdConfigured: boolean;
      appIdPreview?: string;
      tokenServiceStatus: string;
      lastCheckedAt: string | null;
      latencyMs?: number;
      message?: string;
    };
    yaroRtc: {
      status: string;
      signalingStatus: string;
      sfuStatus: string;
      mediaStatus: string;
      turnStatus: string;
      apiStatus?: string;
      databaseStatus?: string;
      redisStatus?: string;
      tokenServiceStatus?: string;
      transportTestStatus?: string;
      lastCheckedAt: string | null;
      latencyMs?: number;
      message?: string;
    };
  };
  version: number;
  lastSwitchedAt: string | null;
  lastSwitchReason: string;
  yaroRtcConfigured: boolean;
  servicePolicy?: {
    voiceRooms: RtcProviderType;
    liveStreaming: RtcProviderType;
    allRoomsYaroRtc: boolean;
    allLiveYaroRtc?: boolean;
    primaryProvider: RtcProviderType;
    backupProvider: RtcProviderType;
  };
  circuitBreaker?: {
    state: 'NORMAL' | 'DEGRADED' | 'PRIMARY_UNAVAILABLE';
    consecutiveFailures: number;
    fallbackActive: boolean;
    lastTransitionReason: string;
    lastTransitionAt: string | null;
  };
  liveStreamingSupport: {
    AGORA: boolean;
    YARO_RTC: boolean;
  };
}

interface AuditItem {
  _id: string;
  adminId?: { _id: string; name?: string; userId?: number; role?: string } | string;
  action: string;
  ipAddress?: string;
  device?: string;
  userAgent?: string;
  oldValue?: { activeProvider?: string; scope?: string; provider?: string };
  newValue?: { activeProvider?: string; scope?: string; provider?: string };
  reason?: string;
  details?: string;
  createdAt: string;
}

const SCOPE_META: Array<{ key: RtcScope; label: string; icon: React.ReactNode }> = [
  { key: 'voiceCalls', label: 'Voice Calls', icon: <PhoneCall className="w-4 h-4 text-emerald-400" /> },
  { key: 'videoCalls', label: 'Video Calls', icon: <Video className="w-4 h-4 text-sky-400" /> },
  { key: 'voiceRooms', label: 'Voice Rooms', icon: <Radio className="w-4 h-4 text-purple-400" /> },
  { key: 'liveStreaming', label: 'Live Streaming', icon: <Zap className="w-4 h-4 text-amber-400" /> },
];

export default function RtcProviderSettingsPage() {
  const [environment, setEnvironment] = useState<'production' | 'staging'>('production');
  const [settings, setSettings] = useState<ProviderSettingsData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingTarget, setCheckingTarget] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Confirmation modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<{
    mode: 'global' | 'scope';
    targetProvider: RtcProviderType;
    scope?: RtcScope;
    perServiceEnabled?: boolean;
  } | null>(null);
  const [switchReason, setSwitchReason] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setAuditError(null);
    try {
      const [settingsResult, logsResult] = await Promise.allSettled([
        apiClient.get<ProviderSettingsData>('/api/management/rtc/providers', { environment }),
        apiClient.get<AuditItem[]>('/api/management/rtc/providers/audit-logs', { limit: 25 }),
      ]);

      if (settingsResult.status === 'fulfilled') {
        const settingsRes = settingsResult.value;
        if (settingsRes?.success && settingsRes.data) {
          setSettings(settingsRes.data);
        }
      } else {
        const err: any = settingsResult.reason;
        toast.error(err?.message || 'Failed to load RTC provider settings');
      }

      if (logsResult.status === 'fulfilled') {
        const logsRes = logsResult.value;
        if (logsRes?.success) {
          setAuditLogs(logsRes.data || []);
        }
      } else {
        const err: any = logsResult.reason;
        setAuditError(err?.message || 'Failed to load RTC audit logs');
      }
    } catch (err: any) {
      toast.error(err?.message || err?.response?.data?.message || 'Failed to load RTC provider settings');
    } finally {
      setLoading(false);
    }
  }, [environment]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openGlobalSwitchModal = (targetProvider: RtcProviderType) => {
    const currentEffective = settings?.activeProvider || 'AGORA';
    if (targetProvider === currentEffective) {
      toast.info(`${targetProvider} is already active.`);
      return;
    }
    setPendingSwitch({ mode: 'global', targetProvider });
    setSwitchReason('');
    setConfirmOpen(true);
  };

  const openScopeSwitchModal = (scope: RtcScope, targetProvider: RtcProviderType, perServiceEnabled = true) => {
    const currentScopeProvider = (settings?.perServiceEnabled
      ? settings?.serviceScopes?.[scope]
      : settings?.activeProvider) || 'AGORA';
    if (targetProvider === currentScopeProvider) {
      toast.info(`${scope} is already using ${targetProvider}.`);
      return;
    }
    setPendingSwitch({ mode: 'scope', scope, targetProvider, perServiceEnabled });
    setSwitchReason('');
    setConfirmOpen(true);
  };

  const handleConfirmSwitch = async () => {
    if (!pendingSwitch) return;
    if (!switchReason.trim()) {
      toast.error('Please enter a reason for the audit log.');
      return;
    }

    setSubmitting(true);
    try {
      if (pendingSwitch.mode === 'global') {
        const res = await apiClient.post('/api/management/rtc/providers/switch', {
          environment,
          targetProvider: pendingSwitch.targetProvider,
          reason: switchReason.trim(),
          confirmed: true,
        });
        if (res?.success) {
          toast.success(`Active RTC provider switched to ${pendingSwitch.targetProvider}`);
        }
      } else if (pendingSwitch.scope) {
        const res = await apiClient.post('/api/management/rtc/providers/scope', {
          environment,
          scope: pendingSwitch.scope,
          provider: pendingSwitch.targetProvider,
          perServiceEnabled: pendingSwitch.perServiceEnabled,
          reason: switchReason.trim(),
          confirmed: true,
        });
        if (res?.success) {
          toast.success(`Updated ${pendingSwitch.scope} to ${pendingSwitch.targetProvider}`);
        }
      }
      setConfirmOpen(false);
      setPendingSwitch(null);
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || err?.response?.data?.message || 'Failed to switch RTC provider');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHealthCheck = async (provider: 'AGORA' | 'YARO_RTC' | 'ALL') => {
    setCheckingTarget(provider);
    try {
      const res = await apiClient.post('/api/management/rtc/providers/health-check', {
        environment,
        provider,
      });
      if (res?.success) {
        toast.success(`Health check completed for ${provider}`);
        await fetchAll();
      }
    } catch (err: any) {
      toast.error(err?.message || err?.response?.data?.message || 'Health check failed');
    } finally {
      setCheckingTarget(null);
    }
  };

  const formatTime = (val?: string | null) => {
    if (!val) return 'Never';
    try {
      return new Date(val).toLocaleString();
    } catch {
      return String(val);
    }
  };

  const renderHealthBadge = (status?: string) => {
    const s = String(status || 'UNKNOWN').toUpperCase();
    if (s === 'HEALTHY') return <Badge variant="success">{s}</Badge>;
    if (s === 'DEGRADED') return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">{s}</Badge>;
    if (s === 'UNREACHABLE' || s === 'UNCONFIGURED') return <Badge variant="destructive">{s}</Badge>;
    return <Badge variant="secondary">{s}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-pink-400 uppercase tracking-wider">
            <Radio className="w-4 h-4" />
            RTC Management / Provider Settings
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mt-1">
            RTC Provider Control
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Mutually exclusive control between Agora RTC and Yaro RTC (mediasoup). Changes apply to new sessions only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/rtc/infrastructure">
            <Button variant="outline" size="sm" className="border-purple-500/40 text-purple-200 hover:bg-purple-500/10">
              <Server className="w-4 h-4 mr-1.5" />
              Capacity & Alerts
            </Button>
          </Link>
          <Link href="/rtc/usage">
            <Button variant="outline" size="sm" className="border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10">
              <Clock className="w-4 h-4 mr-1.5" />
              Minute Analytics
            </Button>
          </Link>
          <div className="flex rounded-xl bg-slate-900/90 border border-slate-800 p-1">
            {(['production', 'staging'] as const).map((env) => (
              <button
                key={env}
                onClick={() => setEnvironment(env)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                  environment === env
                    ? 'bg-pink-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {env}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleHealthCheck('ALL')}
            disabled={checkingTarget !== null || loading}
            className="border-slate-700 text-slate-200"
          >
            <Activity className={`w-4 h-4 mr-1.5 ${checkingTarget === 'ALL' ? 'animate-spin' : ''}`} />
            Check All Health
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAll}
            disabled={loading}
            className="border-slate-700 text-slate-200"
          >
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Mutual Exclusion & Maintenance Banner */}
      {settings?.activeProvider === 'NONE' ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-200">All RTC Providers Disabled (Maintenance Mode)</h3>
            <p className="text-xs text-rose-300/80 mt-0.5">
              Both Agora RTC and Yaro RTC are OFF. New voice calls and voice room RTC sessions are being rejected with a maintenance error.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-bold text-white">
                Primary Provider:{' '}
                <span className="text-emerald-300">
                  {settings?.servicePolicy?.allRoomsYaroRtc && settings?.servicePolicy?.allLiveYaroRtc
                    ? 'Yaro RTC (mediasoup) — ACTIVE (Voice Rooms + Live Streaming)'
                    : settings?.servicePolicy?.allRoomsYaroRtc
                      ? 'Yaro RTC (Voice Rooms) · Agora (Live Streaming)'
                      : 'Agora RTC (Emergency Backup Active)'}
                </span>
              </p>
              <p className="text-xs text-slate-400">
                Emergency Backup: Agora RTC — {settings?.agoraEnabled ? 'READY' : 'DISABLED'}.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {settings?.circuitBreaker && (
              <Badge
                className={`text-xs ${
                  settings.circuitBreaker.state === 'NORMAL'
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                }`}
              >
                Circuit: {settings.circuitBreaker.state}
                {settings.circuitBreaker.fallbackActive ? ' (Auto-Fallback)' : ''}
              </Badge>
            )}
            <Badge variant="outline" className="border-slate-700 text-slate-300 text-xs">
              Config v{settings?.version || 1}
            </Badge>
          </div>
        </div>
      )}

      {/* Primary / Backup & Emergency Controls Card */}
      <Card className="glass-card border border-purple-500/30 bg-purple-950/15">
        <CardContent className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Service Routing Policy</span>
              <Badge variant={settings?.servicePolicy?.allRoomsYaroRtc ? 'success' : 'secondary'}>
                {settings?.servicePolicy?.allRoomsYaroRtc && settings?.servicePolicy?.allLiveYaroRtc
                  ? 'YARO RTC PRIMARY (ALL SERVICES)'
                  : settings?.servicePolicy?.allRoomsYaroRtc
                    ? 'YARO RTC PRIMARY (VOICE ROOMS)'
                    : 'AGORA EMERGENCY BACKUP'}
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Voice Rooms: <span className="text-slate-200 font-semibold">{settings?.servicePolicy?.voiceRooms === 'YARO_RTC' ? 'YARO_RTC — ALL ROOMS' : 'AGORA'}</span>
              {' · '}Live Streaming: <span className="text-emerald-300 font-semibold">{settings?.servicePolicy?.liveStreaming === 'YARO_RTC' ? 'YARO_RTC — ALL NEW STREAMS' : 'AGORA'}</span>
              {' · '}Emergency Backup: <span className="text-amber-300 font-semibold">Agora — READY</span>
            </p>
            {settings?.circuitBreaker?.lastTransitionReason && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                Fallback State: {settings.circuitBreaker.lastTransitionReason}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => openScopeSwitchModal('voiceRooms', 'YARO_RTC', true)}
              disabled={submitting || settings?.servicePolicy?.voiceRooms === 'YARO_RTC'}
              className="bg-purple-600 hover:bg-purple-500 text-white font-bold"
            >
              Restore Yaro RTC (Voice Rooms)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openScopeSwitchModal('voiceRooms', 'AGORA', true)}
              disabled={submitting || settings?.servicePolicy?.voiceRooms === 'AGORA'}
              className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10 font-bold"
            >
              Switch Voice Rooms to Agora Backup
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Two Separate Provider Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agora RTC Card */}
        <Card className={`glass-card border-2 transition-all ${
          settings?.agoraEnabled ? 'border-emerald-500/60 shadow-lg shadow-emerald-500/10' : 'border-slate-800'
        }`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <Radio className="w-6 h-6 text-sky-400" />
              </div>
              <div>
                <CardTitle className="text-lg font-extrabold text-white">Agora RTC</CardTitle>
                <p className="text-xs text-slate-400">Existing Agora RTC infrastructure</p>
              </div>
            </div>
            <Badge variant={settings?.agoraEnabled ? 'success' : 'secondary'}>
              {settings?.agoraEnabled ? 'ACTIVE' : 'INACTIVE'}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Connection Status</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.agora?.connectionStatus || 'Unknown'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">App ID Config</span>
                <span className="font-bold text-white mt-1 flex items-center gap-1.5">
                  {settings?.health?.agora?.appIdConfigured ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {settings.health.agora.appIdPreview || 'Configured'}
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-rose-400" />
                      Missing
                    </>
                  )}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Token Service</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.agora?.tokenServiceStatus || 'Unknown'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Health Status</span>
                <div className="mt-1">{renderHealthBadge(settings?.health?.agora?.status)}</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Last health check: {formatTime(settings?.health?.agora?.lastCheckedAt)}
              </span>
              <button
                onClick={() => handleHealthCheck('AGORA')}
                disabled={checkingTarget !== null}
                className="text-sky-400 hover:text-sky-300 font-semibold"
              >
                {checkingTarget === 'AGORA' ? 'Checking...' : 'Run Check'}
              </button>
            </div>

            <div className="pt-2 flex gap-2">
              {settings?.agoraEnabled ? (
                <Button
                  variant="outline"
                  onClick={() => openGlobalSwitchModal('NONE')}
                  disabled={submitting}
                  className="w-full border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-bold"
                >
                  <Power className="w-4 h-4 mr-2" />
                  Disable Agora RTC
                </Button>
              ) : (
                <Button
                  onClick={() => openGlobalSwitchModal('AGORA')}
                  disabled={submitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  <Power className="w-4 h-4 mr-2" />
                  Enable Agora RTC (Auto-Disables Yaro RTC)
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Yaro RTC Card */}
        <Card className={`glass-card border-2 transition-all ${
          settings?.yaroRtcEnabled ? 'border-emerald-500/60 shadow-lg shadow-emerald-500/10' : 'border-slate-800'
        }`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                <Server className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <CardTitle className="text-lg font-extrabold text-white">Yaro RTC</CardTitle>
                <p className="text-xs text-slate-400">Independent mediasoup-based RTC infrastructure</p>
              </div>
            </div>
            <Badge variant={settings?.yaroRtcEnabled ? 'success' : 'secondary'}>
              {settings?.yaroRtcEnabled ? 'ACTIVE' : 'INACTIVE'}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">API Service</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.apiStatus || 'Not Checked'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Signaling Server</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.signalingStatus || 'Not Configured'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">SFU Workers</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.sfuStatus || 'Not Configured'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Media / Router</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.mediaStatus || 'Not Configured'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">TURN Server</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.turnStatus || 'Not Configured'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Token Service</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.tokenServiceStatus || 'Not Checked'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Database (Mongo)</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.databaseStatus || 'Not Checked'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Redis State</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.redisStatus || 'Not Checked'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <span className="text-slate-400 block">Transport Test</span>
                <span className="font-bold text-white mt-1 block">
                  {settings?.health?.yaroRtc?.transportTestStatus || 'Not Run'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Last health check: {formatTime(settings?.health?.yaroRtc?.lastCheckedAt)}
              </span>
              <div className="flex items-center gap-3">
                {renderHealthBadge(settings?.health?.yaroRtc?.status)}
                <button
                  onClick={() => handleHealthCheck('YARO_RTC')}
                  disabled={checkingTarget !== null}
                  className="text-purple-400 hover:text-purple-300 font-semibold"
                >
                  {checkingTarget === 'YARO_RTC' ? 'Checking...' : 'Run Check'}
                </button>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              {settings?.yaroRtcEnabled ? (
                <Button
                  variant="outline"
                  onClick={() => openGlobalSwitchModal('NONE')}
                  disabled={submitting}
                  className="w-full border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-bold"
                >
                  <Power className="w-4 h-4 mr-2" />
                  Disable Yaro RTC
                </Button>
              ) : (
                <Button
                  onClick={() => openGlobalSwitchModal('YARO_RTC')}
                  disabled={submitting}
                  className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold"
                >
                  <Power className="w-4 h-4 mr-2" />
                  Enable Yaro RTC (Auto-Disables Agora)
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Service Scope Control */}
      <Card className="glass-card border-slate-800">
        <CardHeader>
          <CardTitle className="text-base font-bold text-white flex items-center justify-between">
            <span>Service Scope Routing</span>
            <Badge variant="outline" className="text-xs border-slate-700 text-slate-300">
              {settings?.perServiceEnabled ? 'Per-Service Overrides Enabled' : 'Global Provider Mode'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SCOPE_META.map((item) => {
              const current = settings?.perServiceEnabled
                ? settings?.serviceScopes?.[item.key] || settings?.activeProvider
                : settings?.activeProvider || 'AGORA';
              const yaroSupported = item.key !== 'liveStreaming' || settings?.liveStreamingSupport?.YARO_RTC;

              return (
                <div key={item.key} className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold text-white">
                      {item.icon}
                      {item.label}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {(['AGORA', 'YARO_RTC', 'NONE'] as RtcProviderType[]).map((prov) => {
                      const disabledOption = prov === 'YARO_RTC' && !yaroSupported;
                      const isSelected = current === prov;
                      return (
                        <button
                          key={prov}
                          disabled={disabledOption || submitting || isSelected}
                          onClick={() => openScopeSwitchModal(item.key, prov, true)}
                          className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                            isSelected
                              ? 'bg-pink-600/90 border-pink-400 text-white'
                              : disabledOption
                                ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {prov === 'YARO_RTC' ? 'YARO' : prov}
                        </button>
                      );
                    })}
                  </div>
                  {item.key === 'liveStreaming' && !yaroSupported ? (
                    <p className="text-[10px] text-amber-400/80">Live Streaming requires Agora unless Yaro RTC Live is enabled.</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs */}
      <Card className="glass-card border-slate-800">
        <CardHeader>
          <CardTitle className="text-base font-bold text-white">RTC Provider Audit Logs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {auditError ? (
            <div className="p-6 text-center text-amber-300 text-sm">{auditError}</div>
          ) : auditLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">No RTC provider switches logged yet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admin</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Previous</TableHead>
                  <TableHead>New</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>IP / Device</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log) => {
                  const adminObj = typeof log.adminId === 'object' && log.adminId ? log.adminId : null;
                  return (
                    <TableRow key={log._id}>
                      <TableCell className="text-xs font-semibold text-white">
                        {adminObj?.name || 'Admin'} {adminObj?.userId ? `(${adminObj.userId})` : ''}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{log.action}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-400">
                        {log.oldValue?.activeProvider || log.oldValue?.provider || '—'}
                      </TableCell>
                      <TableCell className="text-xs font-bold text-emerald-400">
                        {log.newValue?.activeProvider || log.newValue?.provider || '—'}
                      </TableCell>
                      <TableCell className="text-xs text-slate-300 max-w-xs break-words">
                        {log.reason || log.details || '—'}
                      </TableCell>
                      <TableCell className="text-xs text-slate-400 font-mono">
                        {log.ipAddress || '127.0.0.1'}
                      </TableCell>
                      <TableCell className="text-xs text-slate-400">
                        {formatTime(log.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Switch Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
              Confirm RTC Provider Switch
            </DialogTitle>
            <DialogDescription className="text-slate-300 pt-2 space-y-2">
              {(() => {
                const currentInContext =
                  pendingSwitch?.mode === 'scope' && pendingSwitch.scope
                    ? (settings?.perServiceEnabled
                        ? settings?.serviceScopes?.[pendingSwitch.scope]
                        : settings?.activeProvider) || 'AGORA'
                    : settings?.servicePolicy?.primaryProvider || settings?.activeProvider || 'AGORA';
                const isSame = pendingSwitch?.targetProvider === currentInContext;
                return (
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 text-xs space-y-1.5">
                    <p>
                      <span className="text-slate-400">
                        {pendingSwitch?.mode === 'scope'
                          ? `Currently Active (${pendingSwitch.scope}):`
                          : 'Currently Active Primary Provider:'}
                      </span>{' '}
                      <strong className="text-white">{currentInContext}</strong>
                    </p>
                    <p>
                      <span className="text-slate-400">
                        {pendingSwitch?.mode === 'scope' ? `Target (${pendingSwitch.scope}):` : 'Provider Being Activated:'}
                      </span>{' '}
                      <strong className="text-emerald-400">{pendingSwitch?.targetProvider}</strong>
                    </p>
                    {pendingSwitch?.targetProvider === 'AGORA' && (
                      <p className="text-[11px] text-amber-300/90 pt-1">
                        Temporary emergency backup switch to Agora. Yaro RTC remains installed and can be restored anytime.
                      </p>
                    )}
                    {isSame && (
                      <p className="text-[11px] text-rose-400 pt-1">
                        Target provider matches current provider — no switch needed.
                      </p>
                    )}
                  </div>
                );
              })()}
              <p className="text-xs text-amber-300/90">
                New sessions will use the selected provider. Existing active calls, live streams, and voice rooms will continue with their original provider.
              </p>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label className="text-xs font-semibold text-slate-300">Audit Reason (Required)</label>
            <Input
              value={switchReason}
              onChange={(e) => setSwitchReason(e.target.value)}
              placeholder="e.g., Switching to Yaro RTC for scheduled test or Agora maintenance"
              className="bg-slate-900 border-slate-700 text-white"
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSwitch}
              disabled={submitting || !switchReason.trim()}
              className="bg-pink-600 hover:bg-pink-500 text-white font-bold"
            >
              {submitting ? 'Switching...' : 'Confirm Switch'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
