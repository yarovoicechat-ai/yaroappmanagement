'use client';

import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Save, PhoneCall, Gift, Radio, Shield, ShieldCheck, WalletCards, Settings, Zap, Upload, Image as ImageIcon, CheckCircle2, Mic, Lock, Palette, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

interface AppSettings {
  commissionRate: number;
  giftCommissionPercent: number;
  withdrawalPlatformFeePercent: number;
  callRatePerMinute: number;
  chatMessageCost: number;
  coinPrice: number;
  minPayout: number;
  agoraAppId: string;
  agoraCertificateConfigured: boolean;
  maintenanceMode: boolean;
  emailAlerts: boolean;
  userNotifications: boolean;
  systemDigest: boolean;
  welcomeRewardDiamonds?: number;
  referralRewardDiamonds?: number;
  defaultMaxAccountsPerDevice?: number;
}

const defaults: AppSettings = {
  commissionRate: 20,
  giftCommissionPercent: 20,
  withdrawalPlatformFeePercent: 5,
  callRatePerMinute: 100,
  chatMessageCost: 10,
  coinPrice: 0.1,
  minPayout: 50,
  agoraAppId: '',
  agoraCertificateConfigured: false,
  maintenanceMode: false,
  emailAlerts: true,
  userNotifications: true,
  systemDigest: true,
  welcomeRewardDiamonds: 100,
  referralRewardDiamonds: 50,
  defaultMaxAccountsPerDevice: 1,
};

export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<AppSettings>(defaults);
  const [sysConfig, setSysConfig] = useState({
    isFamilyEnabled: true,
    isCpEnabled: false,
    isInviteEarnEnabled: false,
    isDailyTaskEnabled: true,
    isOfflineCoinEnabled: true,
    maintenanceMode: false,
    maintenanceMessage: 'Yaro is currently undergoing scheduled maintenance. We will be back shortly!',
    maintenanceResumeAt: '',
    defaultSeatMicImage: '',
    defaultSeatLockImage: '',
    defaultRoomThemeImage: '',
    seatMicOptions: [] as string[],
    seatLockOptions: [] as string[],
    roomThemeOptions: [] as string[],
  });
  const [agoraCertificate, setAgoraCertificate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<'mic' | 'lock' | 'theme' | null>(null);
  const micFileInputRef = useRef<HTMLInputElement>(null);
  const lockFileInputRef = useRef<HTMLInputElement>(null);
  const themeFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.allSettled([
      apiClient.get<AppSettings>('/api/admin/settings'),
      apiClient.get<any>('/api/system-config/public')
    ]).then(([settingsRes, sysRes]) => {
      if (settingsRes.status === 'fulfilled' && settingsRes.value.data) {
        setSettings({ ...defaults, ...(settingsRes.value.data || {}) });
      }
      if (sysRes.status === 'fulfilled' && sysRes.value.data) {
        const d = sysRes.value.data;
        setSysConfig({
          isFamilyEnabled: Boolean(d.isFamilyEnabled),
          isCpEnabled: Boolean(d.isCpEnabled),
          isInviteEarnEnabled: Boolean(d.isInviteEarnEnabled),
          isDailyTaskEnabled: d.isDailyTaskEnabled !== undefined ? Boolean(d.isDailyTaskEnabled) : true,
          isOfflineCoinEnabled: d.isOfflineCoinEnabled !== undefined ? Boolean(d.isOfflineCoinEnabled) : true,
          maintenanceMode: Boolean(d.maintenanceMode),
          maintenanceMessage: d.maintenanceMessage || 'Yaro is currently undergoing scheduled maintenance. We will be back shortly!',
          maintenanceResumeAt: d.maintenanceResumeAt || '',
          defaultSeatMicImage: d.defaultSeatMicImage || '',
          defaultSeatLockImage: d.defaultSeatLockImage || '',
          defaultRoomThemeImage: d.defaultRoomThemeImage || '',
          seatMicOptions: Array.isArray(d.seatMicOptions) ? d.seatMicOptions : [],
          seatLockOptions: Array.isArray(d.seatLockOptions) ? d.seatLockOptions : [],
          roomThemeOptions: Array.isArray(d.roomThemeOptions) ? d.roomThemeOptions : [],
        });
      }
    })
    .catch((error: any) => toast.error(error?.message || 'Settings load nahi hue'))
    .finally(() => setLoading(false));
  }, []);

  const toggleFeature = async (feature: string, current: boolean) => {
    try {
      const next = !current;
      await apiClient.post('/api/system-config/toggle', { feature, enabled: next });
      setSysConfig(prev => ({
        ...prev,
        [feature === 'family'
          ? 'isFamilyEnabled'
          : feature === 'cp'
            ? 'isCpEnabled'
            : feature === 'inviteEarn'
              ? 'isInviteEarnEnabled'
              : feature === 'offlineCoin'
                ? 'isOfflineCoinEnabled'
                : 'isDailyTaskEnabled']: next,
      }));
      toast.success(`${feature === 'family' ? 'Family Guild' : feature === 'cp' ? 'CP Space' : feature === 'inviteEarn' ? 'Invite & Earn' : feature === 'offlineCoin' ? 'Offline Coin Option' : 'Daily Task'} visibility updated`);
    } catch (err: any) {
      toast.error(err?.message || 'Feature toggle failed');
    }
  };

  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'mic' | 'lock' | 'theme') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAsset(type);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.uploadFile<{ url: string }>('/api/upload/file', formData);
      const uploadedUrl = res.data?.url || (res as any)?.url;
      if (!uploadedUrl) throw new Error('File URL not received from upload service');

      const payload: any = {};
      if (type === 'mic') {
        const updatedOptions = Array.from(new Set([...sysConfig.seatMicOptions, uploadedUrl]));
        payload.defaultSeatMicImage = uploadedUrl;
        payload.seatMicOptions = updatedOptions;
      } else if (type === 'lock') {
        const updatedOptions = Array.from(new Set([...sysConfig.seatLockOptions, uploadedUrl]));
        payload.defaultSeatLockImage = uploadedUrl;
        payload.seatLockOptions = updatedOptions;
      } else {
        const updatedOptions = Array.from(new Set([...sysConfig.roomThemeOptions, uploadedUrl]));
        payload.defaultRoomThemeImage = uploadedUrl;
        payload.roomThemeOptions = updatedOptions;
      }

      await apiClient.post('/api/system-config/toggle', payload);
      setSysConfig(prev => ({ ...prev, ...payload }));
      toast.success(`${type === 'mic' ? 'Seat Mic' : type === 'lock' ? 'Seat Lock' : 'Room Theme'} uploaded & set as default!`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload asset');
    } finally {
      setUploadingAsset(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleSetDefaultAsset = async (type: 'mic' | 'lock' | 'theme', url: string) => {
    try {
      const payload: any = {};
      if (type === 'mic') payload.defaultSeatMicImage = url;
      else if (type === 'lock') payload.defaultSeatLockImage = url;
      else payload.defaultRoomThemeImage = url;

      await apiClient.post('/api/system-config/toggle', payload);
      setSysConfig(prev => ({ ...prev, ...payload }));
      toast.success(`${type === 'mic' ? 'Seat Mic' : type === 'lock' ? 'Seat Lock' : 'Room Theme'} default updated!`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update default asset');
    }
  };

  const numberField = (key: keyof AppSettings, value: string) => {
    setSettings(current => ({ ...current, [key]: Number(value) }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload: any = { ...settings };
      delete payload.agoraCertificateConfigured;
      if (agoraCertificate.trim()) payload.agoraAppCertificate = agoraCertificate.trim();
      const res = await apiClient.patch<AppSettings>('/api/admin/settings', payload);
      await apiClient.post('/api/system-config/update', {
        maintenanceMode: sysConfig.maintenanceMode,
        maintenanceMessage: sysConfig.maintenanceMessage,
        maintenanceResumeAt: sysConfig.maintenanceResumeAt || null,
      });
      setSettings({ ...defaults, ...(res.data || {}) });
      setAgoraCertificate('');
      toast.success('App configuration saved and active');
    } catch (error: any) {
      toast.error(error?.message || 'Settings save nahi hue');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading app configuration…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">App Control Settings</h2>
          <p className="text-muted-foreground mt-1">Live rooms, commission, economy, Agora and app behavior controls.</p>
        </div>
        <Button onClick={() => void save()} disabled={saving}><Save className="h-4 w-4 mr-2" />{saving ? 'Saving…' : 'Save All'}</Button>
      </div>

      {user?.role === 'owner' && <Link href="/settings/economy" className="block border rounded-xl p-4 hover:bg-muted">Manage versioned Beans, gifts, salary and agency economy</Link>}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="glass-card">
          <CardHeader><CardTitle className="flex gap-2"><PhoneCall className="h-5 w-5" />Chat Configuration</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Chat message cost" help="Diamonds charged for configured paid chat messages.">
              <Input type="number" min="0" value={settings.chatMessageCost} onChange={e => numberField('chatMessageCost', e.target.value)} />
            </Field>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="flex gap-2"><Gift className="h-5 w-5" />Gift & Withdrawal Commission</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Gift commission (%)" help="Platform share from every gift; remaining coins go to the host.">
              <Input type="number" min="0" max="100" value={settings.giftCommissionPercent} onChange={e => numberField('giftCommissionPercent', e.target.value)} />
            </Field>
            <Field label="Withdrawal fee (%)" help="Platform fee deducted from each withdrawal payout.">
              <Input type="number" min="0" max="100" value={settings.withdrawalPlatformFeePercent} onChange={e => numberField('withdrawalPlatformFeePercent', e.target.value)} />
            </Field>
            <Field label="Coin price" help="Public coin price displayed by app services.">
              <Input type="number" min="0" step="0.01" value={settings.coinPrice} onChange={e => numberField('coinPrice', e.target.value)} />
            </Field>
            <Field label="Minimum payout" help="Configured operational payout threshold.">
              <Input type="number" min="0" value={settings.minPayout} onChange={e => numberField('minPayout', e.target.value)} />
            </Field>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="flex gap-2"><Radio className="h-5 w-5" />Agora Calling Configuration</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Agora App ID" help="32-character Agora project App ID. New calls use it immediately after save.">
              <Input maxLength={32} value={settings.agoraAppId} onChange={e => setSettings({ ...settings, agoraAppId: e.target.value.trim() })} />
            </Field>
            <Field label="Agora App Certificate" help={settings.agoraCertificateConfigured ? 'Certificate is configured. Leave blank to keep the existing encrypted value.' : 'Certificate is not configured.'}>
              <Input type="password" maxLength={32} autoComplete="new-password" placeholder={settings.agoraCertificateConfigured ? '••••••••••••••••••••••••••••••••' : 'Enter 32-character certificate'} value={agoraCertificate} onChange={e => setAgoraCertificate(e.target.value.trim())} />
            </Field>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5 text-xs">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span className="text-muted-foreground">Certificate AES-256 encrypted at rest.</span>
              </div>
              <Link
                href="/settings/communication/agora"
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-bold transition flex items-center gap-1.5"
              >
                <Zap className="h-3.5 w-3.5" />
                Multi-Project Failover Manager →
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex gap-2">
              <Zap className="h-5 w-5 text-amber-400" />
              App Features Live Visibility (CP, Family, Invite & Daily Task)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <Toggle
              label="CP Space Feature"
              help="Mobile app me CP Center & CP Profile card ko LIVE ya HIDE karta hai."
              checked={sysConfig.isCpEnabled}
              onChange={() => toggleFeature('cp', sysConfig.isCpEnabled)}
            />
            <Toggle
              label="Family Guild Feature"
              help="Mobile app me Family Guild & Club cards ko LIVE ya HIDE karta hai."
              checked={sysConfig.isFamilyEnabled}
              onChange={() => toggleFeature('family', sysConfig.isFamilyEnabled)}
            />
            <Toggle
              label="Invite & Earn Feature"
              help="Mobile app me Invite & Earn hero banner & service entry ko LIVE ya HIDE karta hai."
              checked={sysConfig.isInviteEarnEnabled}
              onChange={() => toggleFeature('inviteEarn', sysConfig.isInviteEarnEnabled)}
            />
            <Toggle
              label="Daily Task Feature"
              help="Mobile app me Daily Task floating button & pop-up entrance ko LIVE ya HIDE karta hai."
              checked={sysConfig.isDailyTaskEnabled}
              onChange={() => toggleFeature('dailyTask', sysConfig.isDailyTaskEnabled)}
            />
            <Toggle
              label="Offline Coin Sellers Visibility (Hide / Show in App)"
              help="Turn OFF to hide the Offline Coin option in Mobile App (Me screen & Offline Seller directory). Wallet keeps Coins & Beans only."
              checked={sysConfig.isOfflineCoinEnabled}
              onChange={() => toggleFeature('offlineCoin', sysConfig.isOfflineCoinEnabled)}
            />
          </CardContent>
        </Card>

        {/* Room & Seat Default Assets Management Card */}
        <Card className="glass-card xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-purple-400" />
              Room & Seat Default Assets (Mic, Lock & Room Theme)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-6">
              Upload custom Seat Mic icons, Seat Lock icons, or Room Themes, and set any uploaded asset as the global default for all rooms in the mobile app.
            </p>

            <div className="grid gap-6 md:grid-cols-3">
              {/* 1. Seat Mic Asset */}
              <div className="border border-white/10 rounded-xl p-4 bg-slate-900/40 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-emerald-400" />
                    <span className="font-semibold text-sm">Seat Mic Icon</span>
                  </div>
                  <span className="text-[11px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">Empty Seat</span>
                </div>

                <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-black/40 border border-white/5 min-h-[120px]">
                  {sysConfig.defaultSeatMicImage ? (
                    <img src={sysConfig.defaultSeatMicImage} alt="Seat Mic" className="w-16 h-16 object-contain rounded-full bg-slate-800/60 p-1" />
                  ) : (
                    <img src="/assets/seats/default_seat.png" alt="Seat Mic" className="w-16 h-16 object-contain rounded-full bg-slate-800/60 p-1" />
                  )}
                  <span className="text-xs text-muted-foreground mt-2 font-mono truncate max-w-[200px]">
                    {sysConfig.defaultSeatMicImage ? 'Custom Default' : 'App Default (Mic)'}
                  </span>
                </div>

                <input type="file" ref={micFileInputRef} accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'mic')} />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-xs font-semibold gap-1.5"
                  disabled={uploadingAsset === 'mic'}
                  onClick={() => micFileInputRef.current?.click()}
                >
                  {uploadingAsset === 'mic' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  {uploadingAsset === 'mic' ? 'Uploading…' : 'Upload New Mic Icon'}
                </Button>

                {sysConfig.seatMicOptions.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/5">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Available Options</span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      <div className="flex items-center justify-between p-2 rounded bg-white/5 text-xs">
                        <div className="flex items-center gap-2">
                          <img src="/assets/seats/default_seat.png" className="w-6 h-6 object-contain rounded-full bg-slate-800" alt="Built-in" />
                          <span className="truncate max-w-[130px]">Built-in Default (Mic)</span>
                        </div>
                        {!sysConfig.defaultSeatMicImage ? (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> ACTIVE</span>
                        ) : (
                          <Button size="sm" variant="ghost" className="h-6 text-[11px] px-2" onClick={() => handleSetDefaultAsset('mic', '')}>Set Default</Button>
                        )}
                      </div>
                      {sysConfig.seatMicOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-white/5 text-xs">
                          <img src={opt} className="w-6 h-6 object-contain rounded-full bg-slate-800" alt="Option" />
                          <span className="truncate max-w-[90px] font-mono text-[10px] text-muted-foreground">{opt.split('/').pop()}</span>
                          {sysConfig.defaultSeatMicImage === opt ? (
                            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> ACTIVE</span>
                          ) : (
                            <Button size="sm" variant="ghost" className="h-6 text-[11px] px-2" onClick={() => handleSetDefaultAsset('mic', opt)}>Set Default</Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Seat Lock Asset */}
              <div className="border border-white/10 rounded-xl p-4 bg-slate-900/40 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-amber-400" />
                    <span className="font-semibold text-sm">Seat Lock Icon</span>
                  </div>
                  <span className="text-[11px] font-mono uppercase bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20">Locked Seat</span>
                </div>

                <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-black/40 border border-white/5 min-h-[120px]">
                  {sysConfig.defaultSeatLockImage ? (
                    <img src={sysConfig.defaultSeatLockImage} alt="Seat Lock" className="w-16 h-16 object-contain rounded-full bg-slate-800/60 p-1" />
                  ) : (
                    <img src="/assets/seats/lock_seat.png" alt="Seat Lock" className="w-16 h-16 object-contain rounded-full bg-slate-800/60 p-1" />
                  )}
                  <span className="text-xs text-muted-foreground mt-2 font-mono truncate max-w-[200px]">
                    {sysConfig.defaultSeatLockImage ? 'Custom Default' : 'App Default (Lock)'}
                  </span>
                </div>

                <input type="file" ref={lockFileInputRef} accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'lock')} />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-xs font-semibold gap-1.5"
                  disabled={uploadingAsset === 'lock'}
                  onClick={() => lockFileInputRef.current?.click()}
                >
                  {uploadingAsset === 'lock' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  {uploadingAsset === 'lock' ? 'Uploading…' : 'Upload New Lock Icon'}
                </Button>

                {sysConfig.seatLockOptions.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/5">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Available Options</span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      <div className="flex items-center justify-between p-2 rounded bg-white/5 text-xs">
                        <div className="flex items-center gap-2">
                          <img src="/assets/seats/lock_seat.png" className="w-6 h-6 object-contain rounded-full bg-slate-800" alt="Built-in" />
                          <span className="truncate max-w-[130px]">Built-in Default (Lock)</span>
                        </div>
                        {!sysConfig.defaultSeatLockImage ? (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> ACTIVE</span>
                        ) : (
                          <Button size="sm" variant="ghost" className="h-6 text-[11px] px-2" onClick={() => handleSetDefaultAsset('lock', '')}>Set Default</Button>
                        )}
                      </div>
                      {sysConfig.seatLockOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-white/5 text-xs">
                          <img src={opt} className="w-6 h-6 object-contain rounded-full bg-slate-800" alt="Option" />
                          <span className="truncate max-w-[90px] font-mono text-[10px] text-muted-foreground">{opt.split('/').pop()}</span>
                          {sysConfig.defaultSeatLockImage === opt ? (
                            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> ACTIVE</span>
                          ) : (
                            <Button size="sm" variant="ghost" className="h-6 text-[11px] px-2" onClick={() => handleSetDefaultAsset('lock', opt)}>Set Default</Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Room Theme Asset */}
              <div className="border border-white/10 rounded-xl p-4 bg-slate-900/40 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Palette className="h-4 w-4 text-purple-400" />
                    <span className="font-semibold text-sm">Room Theme</span>
                  </div>
                  <span className="text-[11px] font-mono uppercase bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/20">Default BG</span>
                </div>

                <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-black/40 border border-white/5 min-h-[120px]">
                  {sysConfig.defaultRoomThemeImage ? (
                    <img src={sysConfig.defaultRoomThemeImage} alt="Room Theme" className="w-16 h-24 object-cover rounded-md border border-white/10" />
                  ) : (
                    <div className="w-16 h-24 rounded-md bg-slate-800 flex items-center justify-center text-xs text-muted-foreground text-center p-1">Night Sky</div>
                  )}
                  <span className="text-xs text-muted-foreground mt-2 font-mono truncate max-w-[200px]">
                    {sysConfig.defaultRoomThemeImage ? 'Custom Default' : 'App Default'}
                  </span>
                </div>

                <input type="file" ref={themeFileInputRef} accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'theme')} />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-xs font-semibold gap-1.5"
                  disabled={uploadingAsset === 'theme'}
                  onClick={() => themeFileInputRef.current?.click()}
                >
                  {uploadingAsset === 'theme' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  {uploadingAsset === 'theme' ? 'Uploading…' : 'Upload New Theme'}
                </Button>

                {sysConfig.roomThemeOptions.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/5">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Available Options</span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      <div className="flex items-center justify-between p-2 rounded bg-white/5 text-xs">
                        <span className="truncate max-w-[130px]">Built-in Default</span>
                        {!sysConfig.defaultRoomThemeImage ? (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> ACTIVE</span>
                        ) : (
                          <Button size="sm" variant="ghost" className="h-6 text-[11px] px-2" onClick={() => handleSetDefaultAsset('theme', '')}>Set Default</Button>
                        )}
                      </div>
                      {sysConfig.roomThemeOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-white/5 text-xs">
                          <img src={opt} className="w-6 h-8 object-cover rounded border border-white/10" alt="Option" />
                          <span className="truncate max-w-[90px] font-mono text-[10px] text-muted-foreground">{opt.split('/').pop()}</span>
                          {sysConfig.defaultRoomThemeImage === opt ? (
                            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> ACTIVE</span>
                          ) : (
                            <Button size="sm" variant="ghost" className="h-6 text-[11px] px-2" onClick={() => handleSetDefaultAsset('theme', opt)}>Set Default</Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="flex gap-2"><Settings className="h-5 w-5" />App Behavior &amp; Maintenance Mode</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <Toggle
              label="Maintenance mode"
              help="App ko maintenance mode me dalne par users ko maintenance screen aur start/resume time dikhega."
              checked={sysConfig.maintenanceMode}
              onChange={value => {
                setSysConfig(prev => ({ ...prev, maintenanceMode: value }));
                setSettings(prev => ({ ...prev, maintenanceMode: value }));
              }}
            />
            {sysConfig.maintenanceMode && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-3">
                <Field label="Maintenance Message" help="Message shown to users inside the mobile app.">
                  <Input
                    value={sysConfig.maintenanceMessage}
                    onChange={e => setSysConfig(prev => ({ ...prev, maintenanceMessage: e.target.value }))}
                    placeholder="We are upgrading Yaro servers. Back soon!"
                  />
                </Field>
                <Field label="Expected Start / Back Online Time" help="Set exact date & time when the app will start back up.">
                  <Input
                    type="datetime-local"
                    value={sysConfig.maintenanceResumeAt ? sysConfig.maintenanceResumeAt.slice(0, 16) : ''}
                    onChange={e => {
                      const val = e.target.value;
                      setSysConfig(prev => ({
                        ...prev,
                        maintenanceResumeAt: val ? new Date(val).toISOString() : '',
                      }));
                    }}
                  />
                </Field>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '+30 Min', mins: 30 },
                    { label: '+1 Hour', mins: 60 },
                    { label: '+2 Hours', mins: 120 },
                    { label: '+6 Hours', mins: 360 },
                  ].map((p) => (
                    <Button
                      key={p.label}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const iso = new Date(Date.now() + p.mins * 60000).toISOString();
                        setSysConfig(prev => ({ ...prev, maintenanceResumeAt: iso }));
                      }}
                    >
                      {p.label}
                    </Button>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSysConfig(prev => ({ ...prev, maintenanceResumeAt: '' }))}
                  >
                    Clear Time
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={async () => {
                      try {
                        await apiClient.post('/api/system-config/update', {
                          maintenanceMode: sysConfig.maintenanceMode,
                          maintenanceMessage: sysConfig.maintenanceMessage,
                          maintenanceResumeAt: sysConfig.maintenanceResumeAt || null,
                        });
                        toast.success('Maintenance settings saved!');
                      } catch (err: any) {
                        toast.error(err?.message || 'Failed to save maintenance settings');
                      }
                    }}
                  >
                    Save Maintenance
                  </Button>
                </div>
              </div>
            )}
            <Toggle label="User notifications" help="Global user notification setting." checked={settings.userNotifications} onChange={value => setSettings({ ...settings, userNotifications: value })} />
            <Toggle label="Email alerts" help="Operational email alerts." checked={settings.emailAlerts} onChange={value => setSettings({ ...settings, emailAlerts: value })} />
            <Toggle label="System digest" help="Periodic system digest." checked={settings.systemDigest} onChange={value => setSettings({ ...settings, systemDigest: value })} />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="flex gap-2"><Shield className="h-5 w-5" />Onboarding Rewards & Device Limits</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Welcome Bonus (Diamonds 💎)" help="Granted to new user on mandatory profile completion.">
              <Input type="number" min="0" value={settings.welcomeRewardDiamonds ?? 100} onChange={e => numberField('welcomeRewardDiamonds', e.target.value)} />
            </Field>
            <Field label="Referral Reward (Diamonds 💎)" help="Granted to referrer when referee claims code.">
              <Input type="number" min="0" value={settings.referralRewardDiamonds ?? 50} onChange={e => numberField('referralRewardDiamonds', e.target.value)} />
            </Field>
            <Field label="Max Accounts Allowed Per Device" help="Default registration limit per physical device ID (default: 1).">
              <Input type="number" min="1" value={settings.defaultMaxAccountsPerDevice ?? 1} onChange={e => numberField('defaultMaxAccountsPerDevice', e.target.value)} />
            </Field>
          </CardContent>
        </Card>
      </div>

      <Card className="border-amber-500/20 bg-amber-500/5">
        <CardContent className="p-4 flex gap-3 text-sm text-muted-foreground">
          <WalletCards className="h-5 w-5 text-amber-400 shrink-0" />
          <p>Host call earning level ke Coin/Min aur exact connected seconds se hi calculate hoti rahegi. Caller rate aur gift/withdrawal commissions yahan se runtime manage honge.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, help, children }: { label: string; help: string; children: React.ReactNode }) {
  return <div className="space-y-2"><label className="text-sm font-semibold">{label}</label>{children}<p className="text-xs text-muted-foreground">{help}</p></div>;
}

function Toggle({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-semibold">{label}</p><p className="text-xs text-muted-foreground">{help}</p></div><Switch checked={checked} onCheckedChange={onChange} /></div>;
}
