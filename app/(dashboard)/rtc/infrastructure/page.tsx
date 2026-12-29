'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Cpu,
  Database,
  HardDrive,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface InfraAlertItem {
  _id: string;
  dedupeKey: string;
  title: string;
  severity: 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';
  service: string;
  metricValue: string;
  threshold: string;
  affectedWorker?: string;
  affectedSessions: number;
  recommendedAction: string;
  providerState: string;
  status: 'active' | 'acknowledged' | 'resolved';
  firstDetectedAt: string;
  lastUpdatedAt: string;
}

interface MonitoringSummary {
  snapshot: {
    environment: string;
    collectedAt: string;
    host: {
      cpuCount: number;
      loadAvg1m: number;
      cpuPercent: number;
      totalMemMb: number;
      usedMemMb: number;
      freeMemMb: number;
      ramPercent: number;
      diskPercent: number;
      diskFreeGb: number;
      uptimeSeconds: number;
      processRssMb: number;
    };
    dependencies: {
      mongodb: { up: boolean; latencyMs: number };
      redis: { up: boolean; latencyMs: number };
    };
    rtc: {
      voiceRoomsProvider: string;
      liveStreamingProvider: string;
      agoraBackupHealthy: boolean;
      circuitBreaker: {
        state: string;
        fallbackActive: boolean;
        lastTransitionReason: string;
      };
    };
    usage: {
      activeVoiceRooms: number;
      activeLiveStreams: number;
      quotaPolicy: string;
    };
  };
  activeAlerts: InfraAlertItem[];
  counts: { critical: number; warning: number; healthy: number };
  overallSeverity: 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';
}

export default function RtcInfrastructurePage() {
  const [data, setData] = useState<MonitoringSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    try {
      const res = await apiClient.get<MonitoringSummary>('/api/management/rtc/monitoring/summary', {
        environment: 'production',
      });
      if (res?.success && res.data) {
        setData(res.data);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load infrastructure capacity');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
    const timer = setInterval(loadSummary, 15000);
    return () => clearInterval(timer);
  }, [loadSummary]);

  const handleAction = async (id: string, action: 'acknowledge' | 'resolve') => {
    try {
      const res = await apiClient.post(`/api/management/rtc/monitoring/alerts/${id}/${action}`, {});
      if (res?.success) {
        toast.success(`Alert ${action}d`);
        await loadSummary();
      }
    } catch (err: any) {
      toast.error(err?.message || `Failed to ${action} alert`);
    }
  };

  const severityBadge = (sev?: string) => {
    if (sev === 'RED') return <Badge variant="destructive">RED · CRITICAL</Badge>;
    if (sev === 'ORANGE') return <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/40">ORANGE · HIGH</Badge>;
    if (sev === 'YELLOW') return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40">YELLOW · WARNING</Badge>;
    return <Badge variant="success">GREEN · HEALTHY</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href="/rtc/provider-settings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-400 hover:text-pink-300"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to RTC Provider Control
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mt-1 flex items-center gap-3">
            <Activity className="w-7 h-7 text-pink-400" />
            Infrastructure Capacity & Alert Center
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time host, SFU, dependency, and unrestricted-usage monitoring (auto-refreshes every 15s).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {severityBadge(data?.overallSeverity)}
          <Button variant="outline" size="sm" onClick={loadSummary} disabled={loading} className="border-slate-700 text-slate-200">
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Alert Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400">Critical Alerts</span>
            <p className="text-2xl font-extrabold text-rose-400 mt-1">{data?.counts?.critical ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400">Warning Alerts</span>
            <p className="text-2xl font-extrabold text-amber-300 mt-1">{data?.counts?.warning ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400">Active Voice Rooms</span>
            <p className="text-2xl font-extrabold text-white mt-1">{data?.snapshot?.usage?.activeVoiceRooms ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400">Owner Quota Policy</span>
            <p className="text-sm font-extrabold text-emerald-300 mt-2">UNLIMITED (No Wallet/Minute Gate)</p>
          </CardContent>
        </Card>
      </div>

      {/* Host & Dependency Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              Host CPU & Memory
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">CPU Utilization</span>
              <span className="font-bold text-white">{data?.snapshot?.host?.cpuPercent ?? 0}% ({data?.snapshot?.host?.cpuCount ?? 0} cores)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">RAM Utilization</span>
              <span className="font-bold text-white">{data?.snapshot?.host?.ramPercent ?? 0}% ({data?.snapshot?.host?.usedMemMb ?? 0} / {data?.snapshot?.host?.totalMemMb ?? 0} MB)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Node RSS</span>
              <span className="font-bold text-white">{data?.snapshot?.host?.processRssMb ?? 0} MB</span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-purple-400" />
              Storage & Dependencies
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Disk Used</span>
              <span className="font-bold text-white">{data?.snapshot?.host?.diskPercent ?? 0}% ({data?.snapshot?.host?.diskFreeGb ?? 0} GB free)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">MongoDB</span>
              <span className="font-bold text-emerald-300">{data?.snapshot?.dependencies?.mongodb?.up ? `Up (${data.snapshot.dependencies.mongodb.latencyMs}ms)` : 'Down'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Redis</span>
              <span className="font-bold text-emerald-300">{data?.snapshot?.dependencies?.redis?.up ? `Up (${data.snapshot.dependencies.redis.latencyMs}ms)` : 'Down'}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              RTC Routing & Backup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Voice Rooms</span>
              <span className="font-bold text-white">{data?.snapshot?.rtc?.voiceRoomsProvider || 'YARO_RTC'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Live Streaming</span>
              <span className="font-bold text-amber-300">{data?.snapshot?.rtc?.liveStreamingProvider || 'AGORA'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Agora Backup</span>
              <span className="font-bold text-emerald-300">{data?.snapshot?.rtc?.agoraBackupHealthy ? 'READY' : 'CHECK'}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Alerts */}
      <Card className="glass-card border-slate-800">
        <CardHeader>
          <CardTitle className="text-base font-bold text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-400" />
            Active Infrastructure Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!data?.activeAlerts?.length ? (
            <div className="flex items-center gap-2 text-sm text-emerald-300 py-4">
              <CheckCircle2 className="w-4 h-4" />
              All monitored host, SFU, and dependency thresholds are within healthy limits.
            </div>
          ) : (
            <div className="space-y-3">
              {data.activeAlerts.map((a) => (
                <div key={a._id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {severityBadge(a.severity)}
                      <span className="text-sm font-bold text-white">{a.title}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Service: <span className="text-slate-200">{a.service}</span>
                      {' · '}Value: <span className="text-slate-200">{a.metricValue}</span>
                      {' · '}Threshold: <span className="text-slate-200">{a.threshold}</span>
                      {' · '}Provider: <span className="text-slate-200">{a.providerState}</span>
                    </p>
                    <p className="text-xs text-slate-300">{a.recommendedAction}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {a.status === 'active' && (
                      <Button size="sm" variant="outline" onClick={() => handleAction(a._id, 'acknowledge')} className="border-slate-700 text-slate-200">
                        Acknowledge
                      </Button>
                    )}
                    <Button size="sm" onClick={() => handleAction(a._id, 'resolve')} className="bg-emerald-600 hover:bg-emerald-500 text-white">
                      Resolve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
