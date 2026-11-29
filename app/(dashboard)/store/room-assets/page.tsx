'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Palette, Mic, Lock, Upload, CheckCircle2, Loader2, Sparkles, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

export default function RoomAssetsManagementPage() {
  const [sysConfig, setSysConfig] = useState({
    defaultSeatMicImage: '',
    defaultSeatLockImage: '',
    defaultRoomThemeImage: '',
    seatMicOptions: [] as string[],
    seatLockOptions: [] as string[],
    roomThemeOptions: [] as string[],
  });
  const [loading, setLoading] = useState(true);
  const [uploadingAsset, setUploadingAsset] = useState<'mic' | 'lock' | 'theme' | null>(null);

  const micFileInputRef = useRef<HTMLInputElement>(null);
  const lockFileInputRef = useRef<HTMLInputElement>(null);
  const themeFileInputRef = useRef<HTMLInputElement>(null);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/api/system-config/public');
      if (res?.data) {
        const d = res.data;
        setSysConfig({
          defaultSeatMicImage: d.defaultSeatMicImage || '',
          defaultSeatLockImage: d.defaultSeatLockImage || '',
          defaultRoomThemeImage: d.defaultRoomThemeImage || '',
          seatMicOptions: Array.isArray(d.seatMicOptions) ? d.seatMicOptions : [],
          seatLockOptions: Array.isArray(d.seatLockOptions) ? d.seatLockOptions : [],
          roomThemeOptions: Array.isArray(d.roomThemeOptions) ? d.roomThemeOptions : [],
        });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load room assets configuration');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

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

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
        <p className="font-medium">Loading Room & Seat Default Assets...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
            Room & Seat Default Assets
          </h2>
          <p className="text-muted-foreground mt-1 font-medium font-sans">
            Manage global default Empty Seat Mic, Locked Seat Icon, and Room Theme Wallpaper across all mobile app voice rooms.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchConfig} className="gap-2">
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* 1. Seat Mic Icon */}
        <Card className="border-border/60 bg-slate-900/60 backdrop-blur-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mic className="h-5 w-5 text-emerald-400" />
                Empty Seat Mic Icon
              </CardTitle>
              <Badge variant="outline" className="text-[10px] uppercase font-mono border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                Live Mic
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Displayed when a voice room seat is empty and available for speaking.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center justify-center p-6 rounded-xl bg-black/50 border border-white/5 min-h-[140px]">
              {sysConfig.defaultSeatMicImage ? (
                <img
                  src={sysConfig.defaultSeatMicImage}
                  alt="Seat Mic"
                  className="w-20 h-20 object-contain rounded-full bg-slate-800/80 p-1.5 shadow-lg shadow-emerald-500/10"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-slate-800/80 flex items-center justify-center text-xs text-muted-foreground font-semibold border border-white/10">
                  Built-in Mic
                </div>
              )}
              <span className="text-xs text-muted-foreground mt-3 font-mono truncate max-w-[220px]">
                {sysConfig.defaultSeatMicImage ? 'Custom Active' : 'App Built-in Active'}
              </span>
            </div>

            <input
              type="file"
              ref={micFileInputRef}
              accept="image/*"
              className="hidden"
              onChange={e => handleAssetUpload(e, 'mic')}
            />
            <Button
              type="button"
              className="w-full text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={uploadingAsset === 'mic'}
              onClick={() => micFileInputRef.current?.click()}
            >
              {uploadingAsset === 'mic' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploadingAsset === 'mic' ? 'Uploading…' : 'Upload New Mic Icon'}
            </Button>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                Available Mic Icons
              </span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-xs">
                  <span className="font-medium">Built-in Default Mic</span>
                  {!sysConfig.defaultSeatMicImage ? (
                    <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> ACTIVE
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2.5 text-muted-foreground hover:text-white"
                      onClick={() => handleSetDefaultAsset('mic', '')}
                    >
                      Set Default
                    </Button>
                  )}
                </div>
                {sysConfig.seatMicOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-xs">
                    <img src={opt} className="w-8 h-8 object-contain rounded-full bg-slate-800" alt="Option" />
                    <span className="truncate max-w-[110px] font-mono text-[11px] text-muted-foreground">
                      {opt.split('/').pop()}
                    </span>
                    {sysConfig.defaultSeatMicImage === opt ? (
                      <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> ACTIVE
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs px-2.5 text-muted-foreground hover:text-white"
                        onClick={() => handleSetDefaultAsset('mic', opt)}
                      >
                        Set Default
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Seat Lock Icon */}
        <Card className="border-border/60 bg-slate-900/60 backdrop-blur-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-5 w-5 text-amber-400" />
                Locked Seat Icon
              </CardTitle>
              <Badge variant="outline" className="text-[10px] uppercase font-mono border-amber-500/30 text-amber-400 bg-amber-500/10">
                Lock State
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Displayed when a room seat is locked by room owner or admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center justify-center p-6 rounded-xl bg-black/50 border border-white/5 min-h-[140px]">
              {sysConfig.defaultSeatLockImage ? (
                <img
                  src={sysConfig.defaultSeatLockImage}
                  alt="Seat Lock"
                  className="w-20 h-20 object-contain rounded-full bg-slate-800/80 p-1.5 shadow-lg shadow-amber-500/10"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-slate-800/80 flex items-center justify-center text-xs text-muted-foreground font-semibold border border-white/10">
                  Built-in Lock
                </div>
              )}
              <span className="text-xs text-muted-foreground mt-3 font-mono truncate max-w-[220px]">
                {sysConfig.defaultSeatLockImage ? 'Custom Active' : 'App Built-in Active'}
              </span>
            </div>

            <input
              type="file"
              ref={lockFileInputRef}
              accept="image/*"
              className="hidden"
              onChange={e => handleAssetUpload(e, 'lock')}
            />
            <Button
              type="button"
              className="w-full text-xs font-semibold gap-1.5 bg-amber-600 hover:bg-amber-700 text-white"
              disabled={uploadingAsset === 'lock'}
              onClick={() => lockFileInputRef.current?.click()}
            >
              {uploadingAsset === 'lock' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploadingAsset === 'lock' ? 'Uploading…' : 'Upload New Lock Icon'}
            </Button>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                Available Lock Icons
              </span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-xs">
                  <span className="font-medium">Built-in Default Lock</span>
                  {!sysConfig.defaultSeatLockImage ? (
                    <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> ACTIVE
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2.5 text-muted-foreground hover:text-white"
                      onClick={() => handleSetDefaultAsset('lock', '')}
                    >
                      Set Default
                    </Button>
                  )}
                </div>
                {sysConfig.seatLockOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-xs">
                    <img src={opt} className="w-8 h-8 object-contain rounded-full bg-slate-800" alt="Option" />
                    <span className="truncate max-w-[110px] font-mono text-[11px] text-muted-foreground">
                      {opt.split('/').pop()}
                    </span>
                    {sysConfig.defaultSeatLockImage === opt ? (
                      <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> ACTIVE
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs px-2.5 text-muted-foreground hover:text-white"
                        onClick={() => handleSetDefaultAsset('lock', opt)}
                      >
                        Set Default
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Room Theme Wallpaper */}
        <Card className="border-border/60 bg-slate-900/60 backdrop-blur-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="h-5 w-5 text-purple-400" />
                Default Room Theme
              </CardTitle>
              <Badge variant="outline" className="text-[10px] uppercase font-mono border-purple-500/30 text-purple-400 bg-purple-500/10">
                Wallpaper
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Default starry night dunes background rendered across all voice rooms.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-black/50 border border-white/5 min-h-[140px]">
              {sysConfig.defaultRoomThemeImage ? (
                <img
                  src={sysConfig.defaultRoomThemeImage}
                  alt="Room Theme"
                  className="w-20 h-28 object-cover rounded-lg border border-white/10 shadow-lg shadow-purple-500/10"
                />
              ) : (
                <div className="w-20 h-28 rounded-lg bg-slate-800/80 flex items-center justify-center text-xs text-muted-foreground font-semibold border border-white/10 text-center p-2">
                  Night Sky Dunes
                </div>
              )}
              <span className="text-xs text-muted-foreground mt-3 font-mono truncate max-w-[220px]">
                {sysConfig.defaultRoomThemeImage ? 'Custom Active' : 'App Night Sky Active'}
              </span>
            </div>

            <input
              type="file"
              ref={themeFileInputRef}
              accept="image/*"
              className="hidden"
              onChange={e => handleAssetUpload(e, 'theme')}
            />
            <Button
              type="button"
              className="w-full text-xs font-semibold gap-1.5 bg-purple-600 hover:bg-purple-700 text-white"
              disabled={uploadingAsset === 'theme'}
              onClick={() => themeFileInputRef.current?.click()}
            >
              {uploadingAsset === 'theme' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploadingAsset === 'theme' ? 'Uploading…' : 'Upload New Room Theme'}
            </Button>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                Available Themes
              </span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-xs">
                  <span className="font-medium">Night Sky Built-in</span>
                  {!sysConfig.defaultRoomThemeImage ? (
                    <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> ACTIVE
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2.5 text-muted-foreground hover:text-white"
                      onClick={() => handleSetDefaultAsset('theme', '')}
                    >
                      Set Default
                    </Button>
                  )}
                </div>
                {sysConfig.roomThemeOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-xs">
                    <img src={opt} className="w-8 h-11 object-cover rounded border border-white/10" alt="Option" />
                    <span className="truncate max-w-[110px] font-mono text-[11px] text-muted-foreground">
                      {opt.split('/').pop()}
                    </span>
                    {sysConfig.defaultRoomThemeImage === opt ? (
                      <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> ACTIVE
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs px-2.5 text-muted-foreground hover:text-white"
                        onClick={() => handleSetDefaultAsset('theme', opt)}
                      >
                        Set Default
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
