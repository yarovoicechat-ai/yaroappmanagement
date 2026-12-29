'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Radio, RefreshCw, Users, Video } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';

interface UsageAnalyticsData {
  range: string;
  generatedAt: string;
  quotaPolicy: string;
  totals: {
    voiceRoomMinutes: number;
    liveStreamMinutes: number;
    totalParticipantMinutes: number;
    activeVoiceParticipants: number;
    activeLiveParticipants: number;
  };
  activeSessions: Array<{
    sessionId: string;
    sessionType: string;
    roomId: string;
    roomName: string;
    provider: string;
    startedAt: string;
    participantCount: number;
    elapsedMinutes: number;
  }>;
  dailyBreakdown: Array<{
    date: string;
    voiceRoomMinutes: number;
    liveStreamMinutes: number;
    totalMinutes: number;
  }>;
  recentRecords: Array<{
    _id: string;
    sessionType: string;
    sessionId: string;
    roomId: string;
    roomName: string;
    userId: string;
    role: string;
    provider: string;
    joinedAt: string;
    leftAt: string | null;
    durationMinutes: number;
    reconnectCount: number;
    status: string;
  }>;
}

export default function RtcUsageAnalyticsPage() {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('7d');
  const [providerFilter, setProviderFilter] = useState<'ALL' | 'YARO_RTC' | 'AGORA'>('ALL');
  const [data, setData] = useState<UsageAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const filteredRecords = (data?.recentRecords || []).filter(
    (r) => providerFilter === 'ALL' || r.provider === providerFilter
  );

  const exportCsv = () => {
    if (!filteredRecords.length) return;
    const header = 'SessionId,Type,RoomId,UserId,Role,Provider,JoinedAt,LeftAt,DurationMinutes,Reconnects,Status\n';
    const rows = filteredRecords
      .map((r) =>
        [
          r.sessionId,
          r.sessionType,
          r.roomId,
          r.userId,
          r.role,
          r.provider,
          r.joinedAt,
          r.leftAt || '',
          r.durationMinutes,
          r.reconnectCount,
          r.status,
        ]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yaro-rtc-usage-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportExcel = () => {
    if (!filteredRecords.length) return;
    const esc = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const rowsHtml = filteredRecords
      .map(
        (r) =>
          `<tr><td>${esc(r.sessionId)}</td><td>${esc(r.sessionType)}</td><td>${esc(r.roomId)}</td><td>${esc(
            r.userId
          )}</td><td>${esc(r.role)}</td><td>${esc(r.provider)}</td><td>${esc(r.joinedAt)}</td><td>${esc(
            r.leftAt || ''
          )}</td><td>${esc(r.durationMinutes)}</td><td>${esc(r.reconnectCount)}</td><td>${esc(r.status)}</td></tr>`
      )
      .join('');
    const html = `<html><head><meta charset="utf-8" /></head><body><table border="1"><thead><tr><th>SessionId</th><th>Type</th><th>RoomId</th><th>UserId</th><th>Role</th><th>Provider</th><th>JoinedAt</th><th>LeftAt</th><th>DurationMinutes</th><th>Reconnects</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yaro-rtc-usage-${range}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadUsage = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<UsageAnalyticsData>('/api/management/rtc/monitoring/usage-analytics', { range });
      if (res?.success && res.data) {
        setData(res.data);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load RTC usage analytics');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadUsage();
    const t = setInterval(loadUsage, 15000);
    return () => clearInterval(t);
  }, [loadUsage]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link href="/rtc/provider-settings" className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-400 hover:text-pink-300">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to RTC Provider Control
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mt-1 flex items-center gap-3">
            <Clock className="w-7 h-7 text-emerald-400" />
            RTC Minute Tracking & Usage Analytics
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Informational server-timestamped usage analytics. Never restricts Yaro sessions or disconnects on wallet/quota.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-slate-900/90 border border-slate-800 p-1">
            {(['today', '7d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${
                  range === r ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl bg-slate-900/90 border border-slate-800 p-1">
            {(['ALL', 'YARO_RTC', 'AGORA'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setProviderFilter(p)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                  providerFilter === p ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!filteredRecords.length} className="border-slate-700 text-slate-200">
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportExcel} disabled={!filteredRecords.length} className="border-slate-700 text-slate-200">
            Export Excel
          </Button>
          <Button variant="outline" size="sm" onClick={loadUsage} disabled={loading} className="border-slate-700 text-slate-200">
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400 flex items-center gap-1.5"><Radio className="w-3.5 h-3.5 text-purple-400" /> Voice Room Minutes</span>
            <p className="text-2xl font-extrabold text-white mt-1">{data?.totals?.voiceRoomMinutes ?? 0} min</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400 flex items-center gap-1.5"><Video className="w-3.5 h-3.5 text-amber-400" /> Live Stream Minutes</span>
            <p className="text-2xl font-extrabold text-white mt-1">{data?.totals?.liveStreamMinutes ?? 0} min</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400 flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-sky-400" /> Total Participant-Minutes</span>
            <p className="text-2xl font-extrabold text-emerald-300 mt-1">{data?.totals?.totalParticipantMinutes ?? 0} min</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-slate-800">
          <CardContent className="pt-4">
            <span className="text-xs text-slate-400">Active Participants</span>
            <p className="text-2xl font-extrabold text-white mt-1">
              {(data?.totals?.activeVoiceParticipants ?? 0) + (data?.totals?.activeLiveParticipants ?? 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card className="glass-card border-slate-800">
        <CardHeader>
          <CardTitle className="text-base font-bold text-white">Active RTC Sessions (Real-Time Elapsed)</CardTitle>
        </CardHeader>
        <CardContent>
          {!data?.activeSessions?.length ? (
            <p className="text-xs text-slate-400">No active sessions recorded yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-800">
                  <TableHead>Room / Session</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead>Elapsed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.activeSessions.map((s) => (
                  <TableRow key={s.sessionId} className="border-slate-800/60 text-xs">
                    <TableCell className="text-white font-semibold">{s.roomName || s.roomId}</TableCell>
                    <TableCell>{s.sessionType}</TableCell>
                    <TableCell><Badge variant="outline">{s.provider}</Badge></TableCell>
                    <TableCell>{s.participantCount}</TableCell>
                    <TableCell className="text-emerald-300 font-bold">{s.elapsedMinutes} min</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Historical Participant Records */}
      <Card className="glass-card border-slate-800">
        <CardHeader>
          <CardTitle className="text-base font-bold text-white">Recent Participant Minute Records</CardTitle>
        </CardHeader>
        <CardContent>
          {!filteredRecords.length ? (
            <p className="text-xs text-slate-400">No historical records in the selected range.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-800">
                  <TableHead>User</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((r) => (
                  <TableRow key={r._id} className="border-slate-800/60 text-xs">
                    <TableCell className="text-white">{r.userId}</TableCell>
                    <TableCell>{r.roomName || r.roomId}</TableCell>
                    <TableCell>{r.role}</TableCell>
                    <TableCell><Badge variant="outline">{r.provider}</Badge></TableCell>
                    <TableCell className="font-bold text-white">{r.durationMinutes} min</TableCell>
                    <TableCell><Badge variant={r.status === 'active' ? 'success' : 'secondary'}>{r.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
