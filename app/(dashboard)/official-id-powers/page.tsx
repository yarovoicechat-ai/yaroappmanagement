'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/Table";
import {
    ShieldAlert,
    ShieldBan,
    EyeOff,
    UserX,
    VolumeX,
    Lock,
    Crown,
    Search,
    RefreshCw,
    CheckSquare,
    Square,
    CheckCircle2,
    Trash2,
    Sparkles,
    Zap,
    ShieldCheck,
    SlidersHorizontal,
    Key,
    Gift,
    Award,
    Boxes
} from "lucide-react";
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

interface OfficialPowers {
    canBanRoom: boolean;
    canBanUser: boolean;
    canAssignRoomAdmin: boolean;
    canGhostEntry: boolean;
    canBypassRoomLock: boolean;
    canKickAnyUser: boolean;
    canMuteAnyUser: boolean;
    canLockAnySeat: boolean;
    isGlobalRoomManager: boolean;
    isFullPower: boolean;
    roomScope: 'all' | 'selected';
    allowedRoomIds: string[];
    canGrantAssets: boolean;
    assetGrantMode: 'none' | 'quota' | 'full';
    canManageVip: boolean;
}

interface EmpoweredUser {
    userId: number;
    name: string;
    userName?: string;
    image?: string;
    role: string;
    isGlobalRoomManager: boolean;
    officialPowers: OfficialPowers;
    isBlocked?: boolean;
    status?: string;
}

const DEFAULT_POWERS: OfficialPowers = {
    canBanRoom: false,
    canBanUser: false,
    canAssignRoomAdmin: false,
    canGhostEntry: false,
    canBypassRoomLock: false,
    canKickAnyUser: false,
    canMuteAnyUser: false,
    canLockAnySeat: false,
    isGlobalRoomManager: false,
    isFullPower: false,
    roomScope: 'all',
    allowedRoomIds: [],
    canGrantAssets: false,
    assetGrantMode: 'none',
    canManageVip: false,
};

const BOOLEAN_POWER_DEFINITIONS = [
    {
        key: 'isFullPower' as const,
        title: 'Full Supreme Power ⚡',
        hindi: 'सभी कमरे, सभी एसेट्स, VIP व पूर्ण शक्ति',
        description: 'Grants ALL room powers across ALL rooms, Full Store Asset Gifting, VIP/SVIP control, Lock bypass & 100% immunity.',
        color: 'border-amber-400/50 text-amber-300 bg-amber-950/30',
        icon: Crown,
    },
    {
        key: 'canGhostEntry' as const,
        title: 'Ghost Invisible Mode 👻',
        hindi: 'अदृश्य प्रवेश (काउंट व फ्रेम/एंट्री छुपाएं)',
        description: 'Enters rooms invisibly via Me -> Power Manage, hides entry effect & frame, never increments room user count.',
        color: 'border-purple-500/30 text-purple-400 bg-purple-950/20',
        icon: EyeOff,
    },
    {
        key: 'canBypassRoomLock' as const,
        title: 'Bypass Locked Room PIN 🔑',
        hindi: 'लॉक रूम में बिना पिन प्रवेश',
        description: 'Enter any PIN-locked room inside allowed scope without entering PIN.',
        color: 'border-cyan-500/30 text-cyan-400 bg-cyan-950/20',
        icon: Key,
    },
    {
        key: 'canKickAnyUser' as const,
        title: 'Kick / Remove Immunity 🛡️',
        hindi: 'किसी को भी बाहर करें + खुद सुरक्षित रहें',
        description: 'Kick or remove users from seats & grants total immunity against kick, mute, remove, or chat ban.',
        color: 'border-amber-500/30 text-amber-400 bg-amber-950/20',
        icon: UserX,
    },
    {
        key: 'canMuteAnyUser' as const,
        title: 'Mute & Chat Mod 🔇',
        hindi: 'माइक म्यूट और चैट नियंत्रण',
        description: 'Mute any speaker or manage room chat restrictions; protected from being muted or chat-banned.',
        color: 'border-sky-500/30 text-sky-400 bg-sky-950/20',
        icon: VolumeX,
    },
    {
        key: 'canLockAnySeat' as const,
        title: 'Seat Lock Control 🔒',
        hindi: 'सीट लॉक / अनलॉक नियंत्रण',
        description: 'Lock or unlock guest seats in allowed rooms.',
        color: 'border-emerald-500/30 text-emerald-400 bg-emerald-950/20',
        icon: Lock,
    },
    {
        key: 'canBanRoom' as const,
        title: 'Room Ban & Terminate 🚫',
        hindi: 'कमरा बैन और बंद करने का अधिकार',
        description: 'Allows banning and closing any room directly from the app.',
        color: 'border-red-500/30 text-red-400 bg-red-950/20',
        icon: ShieldAlert,
    },
    {
        key: 'canBanUser' as const,
        title: 'User Ban Control 🔨',
        hindi: 'यूज़र आईडी बैन करने का अधिकार',
        description: 'Suspend abusive user accounts from inside voice rooms.',
        color: 'border-orange-500/30 text-orange-400 bg-orange-950/20',
        icon: ShieldBan,
    },
    {
        key: 'isGlobalRoomManager' as const,
        title: 'Global Room Manager 👑',
        hindi: 'मास्टर रूम कंट्रोल व सुरक्षा',
        description: 'Master room moderation & full room shield inside allowed scope.',
        color: 'border-yellow-500/30 text-yellow-400 bg-yellow-950/20',
        icon: ShieldCheck,
    },
    {
        key: 'canAssignRoomAdmin' as const,
        title: 'Appoint Room Admins 👑',
        hindi: 'वॉइस रूम में किसी को भी एडमिन बनाने/हटाने का अधिकार',
        description: 'Allows this ID to make or remove Room Admins inside voice rooms (within allowed Room Scope).',
        color: 'border-amber-500/30 text-amber-300 bg-amber-950/20',
        icon: Crown,
    },
    {
        key: 'canGrantAssets' as const,
        title: 'App Asset Gifting 🎁',
        hindi: 'ऐप से फ्रेम/एसेट्स देने का विकल्प',
        description: 'Unlocks Gift Assets tab inside Me -> Power Manage (uses Quota Stock OR Full Catalog below).',
        color: 'border-pink-500/30 text-pink-400 bg-pink-950/20',
        icon: Gift,
    },
    {
        key: 'canManageVip' as const,
        title: 'App VIP / SVIP Control 💎',
        hindi: 'ऐप से VIP व SVIP देने/हटाने का अधिकार',
        description: 'Unlocks VIP Control tab inside Me -> Power Manage to grant or remove VIP & SVIP.',
        color: 'border-indigo-500/30 text-indigo-400 bg-indigo-950/20',
        icon: Award,
    },
];

export default function OfficialIdPowersPage() {
    const [empoweredUsers, setEmpoweredUsers] = useState<EmpoweredUser[]>([]);
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState('');
    const [searching, setSearching] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any | null>(null);
    const [currentPowers, setCurrentPowers] = useState<OfficialPowers>(DEFAULT_POWERS);
    const [allowedRoomsText, setAllowedRoomsText] = useState('');
    const [saving, setSaving] = useState(false);
    const [tableFilter, setTableFilter] = useState('');

    const [storeAssets, setStoreAssets] = useState<any[]>([]);
    const [userQuotas, setUserQuotas] = useState<any[]>([]);
    const [selectedAssetQuery, setSelectedAssetQuery] = useState('');
    const [quotaDays, setQuotaDays] = useState(7);
    const [quotaQty, setQuotaQty] = useState(5);
    const [allocatingQuota, setAllocatingQuota] = useState(false);

    const [vipPackages, setVipPackages] = useState<any[]>([]);
    const [svipTiers, setSvipTiers] = useState<any[]>([]);
    const [vipType, setVipType] = useState<'vip' | 'svip'>('vip');
    const [vipPlanId, setVipPlanId] = useState('');
    const [vipDays, setVipDays] = useState(30);
    const [processingVip, setProcessingVip] = useState(false);

    useEffect(() => {
        fetchEmpoweredUsers();
        fetchCatalogAndVip();
    }, []);

    const fetchCatalogAndVip = async () => {
        try {
            const [catRes, vipRes, svipRes] = await Promise.all([
                apiClient.get<any>('/api/store/asset-catalog'),
                apiClient.get<any>('/api/vip/admin/all'),
                apiClient.get<any>('/api/vip/admin/svip/all'),
            ]);
            if (catRes?.success && catRes?.data?.assets) setStoreAssets(catRes.data.assets);
            if (vipRes?.success && vipRes?.data?.packages) setVipPackages(vipRes.data.packages);
            if (svipRes?.success && svipRes?.data?.tiers) setSvipTiers(svipRes.data.tiers);
        } catch {
            // silent fallback
        }
    };

    const fetchUserQuotas = async (userId: number) => {
        try {
            const res = await apiClient.get<any>(`/api/admin/asset-quota?operatorId=${userId}`);
            if (res?.success && Array.isArray(res.data)) {
                setUserQuotas(res.data);
            } else {
                setUserQuotas([]);
            }
        } catch {
            setUserQuotas([]);
        }
    };

    const fetchEmpoweredUsers = async () => {
        try {
            setLoading(true);
            const res = await apiClient.get<any>('/api/admin/official-powers');
            if (res.success && Array.isArray(res.data)) {
                setEmpoweredUsers(res.data);
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to fetch empowered IDs list');
        } finally {
            setLoading(false);
        }
    };

    const applySelectedUser = (u: any) => {
        const powers = { ...DEFAULT_POWERS, ...(u?.officialPowers || {}) };
        setSelectedUser(u);
        setCurrentPowers(powers);
        setAllowedRoomsText((powers.allowedRoomIds || []).join(', '));
        if (u?.userId) fetchUserQuotas(u.userId);
    };

    const handleSearchUser = async () => {
        const query = searchTerm.trim();
        if (!query) {
            toast.error('Please enter a User ID, Name, or Phone to search');
            return;
        }
        try {
            setSearching(true);
            const res = await apiClient.get<any>(`/api/admin/official-powers/search?q=${encodeURIComponent(query)}&query=${encodeURIComponent(query)}`);
            if (res.success && Array.isArray(res.data) && res.data.length > 0) {
                const found = res.data[0];
                applySelectedUser(found);
                toast.success(`Found User ID #${found.userId} (${found.name})`);
            } else {
                toast.error(`No user found matching "${query}"`);
                setSelectedUser(null);
                setCurrentPowers(DEFAULT_POWERS);
                setAllowedRoomsText('');
                setUserQuotas([]);
            }
        } catch (err: any) {
            toast.error(err?.message || 'Search failed');
        } finally {
            setSearching(false);
        }
    };

    const togglePower = (key: keyof OfficialPowers) => {
        setCurrentPowers(prev => {
            const nextVal = !prev[key];
            const next: OfficialPowers = { ...prev, [key]: nextVal };
            if (key === 'canGrantAssets' && nextVal && prev.assetGrantMode === 'none') {
                next.assetGrantMode = 'quota';
            }
            if (key === 'isFullPower' && nextVal) {
                next.canBanRoom = true;
                next.canBanUser = true;
                next.canAssignRoomAdmin = true;
                next.canGhostEntry = true;
                next.canBypassRoomLock = true;
                next.canKickAnyUser = true;
                next.canMuteAnyUser = true;
                next.canLockAnySeat = true;
                next.isGlobalRoomManager = true;
                next.canGrantAssets = true;
                next.assetGrantMode = 'full';
                next.canManageVip = true;
                next.roomScope = 'all';
            }
            return next;
        });
    };

    const handleSavePowers = async () => {
        if (!selectedUser?.userId) {
            toast.error('Please search and select a User ID first');
            return;
        }

        const parsedRoomIds = allowedRoomsText
            .split(/[\s,;]+/)
            .map(s => s.trim().replace(/^room_/i, ''))
            .filter(Boolean);

        if (currentPowers.roomScope === 'selected' && !currentPowers.isFullPower && parsedRoomIds.length === 0) {
            toast.error('Enter at least one Room ID for Selected Rooms scope');
            return;
        }

        try {
            setSaving(true);
            const res = await apiClient.post<any>('/api/admin/official-powers', {
                userId: selectedUser.userId,
                powers: {
                    ...currentPowers,
                    allowedRoomIds: parsedRoomIds,
                },
            });

            if (res.success) {
                toast.success(`Official powers applied to ID #${selectedUser.userId}!`);
                fetchEmpoweredUsers();
            } else {
                toast.error(res.message || 'Failed to save powers');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error updating powers');
        } finally {
            setSaving(false);
        }
    };

    const handleAllocateAssetQuota = async () => {
        if (!selectedUser?.userId) {
            toast.error('Select a User ID first');
            return;
        }
        if (!selectedAssetQuery) {
            toast.error('Choose an asset (Frame / Entry Effect / Theme)');
            return;
        }
        try {
            setAllocatingQuota(true);
            const res = await apiClient.post<any>('/api/admin/asset-quota/allocate', {
                operatorId: String(selectedUser.userId),
                items: [{
                    assetQuery: selectedAssetQuery,
                    packages: [{ days: Number(quotaDays), quantity: Math.max(1, Number(quotaQty) || 1) }],
                }],
                notes: 'Allocated via Management Official ID Powers Panel',
            });
            if (res?.success) {
                toast.success(res.message || 'Asset quota allocated!');
                setCurrentPowers(prev => ({
                    ...prev,
                    canGrantAssets: true,
                    assetGrantMode: prev.assetGrantMode === 'full' ? 'full' : 'quota',
                }));
                fetchUserQuotas(selectedUser.userId);
                fetchEmpoweredUsers();
            } else {
                toast.error(res?.message || 'Could not allocate quota');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to allocate quota');
        } finally {
            setAllocatingQuota(false);
        }
    };

    const handleDeleteQuota = async (quotaId: string) => {
        try {
            const res = await apiClient.delete<any>(`/api/admin/asset-quota/${quotaId}`);
            if (res?.success && selectedUser?.userId) {
                toast.success('Quota removed');
                fetchUserQuotas(selectedUser.userId);
            }
        } catch (err: any) {
            toast.error(err?.message || 'Could not delete quota');
        }
    };

    const handleQuickVipAction = async (action: 'grant' | 'revoke', revokeMode: 'vip' | 'svip' | 'all' = 'all') => {
        if (!selectedUser?.userId) {
            toast.error('Select a User ID first');
            return;
        }
        if (action === 'grant' && !vipPlanId) {
            toast.error('Choose a VIP or SVIP tier first');
            return;
        }
        try {
            setProcessingVip(true);
            const res = action === 'grant'
                ? await apiClient.post<any>('/api/vip/admin/grant', {
                    userIdentifier: String(selectedUser.userId),
                    planType: vipType,
                    planId: vipPlanId,
                    durationDays: Number(vipDays) || 30,
                })
                : await apiClient.post<any>('/api/vip/admin/revoke', {
                    userIdentifier: String(selectedUser.userId),
                    planType: revokeMode,
                });
            if (res?.success) {
                toast.success(res.message || 'VIP updated');
            } else {
                toast.error(res?.message || 'VIP update failed');
            }
        } catch (err: any) {
            toast.error(err?.message || 'VIP error');
        } finally {
            setProcessingVip(false);
        }
    };

    const handleRevokePowers = async (userId: number, name: string) => {
        if (!confirm(`Revoke ALL official powers from ID #${userId} (${name})?`)) return;
        try {
            const res = await apiClient.delete<any>(`/api/admin/official-powers/${userId}`);
            if (res.success) {
                toast.success(`Revoked all official powers from ID #${userId}`);
                if (selectedUser?.userId === userId) {
                    setCurrentPowers(DEFAULT_POWERS);
                    setAllowedRoomsText('');
                    setSelectedUser(null);
                }
                fetchEmpoweredUsers();
            } else {
                toast.error(res.message || 'Failed to revoke powers');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error revoking powers');
        }
    };

    const filteredUsers = empoweredUsers.filter(u => {
        if (!tableFilter) return true;
        const q = tableFilter.toLowerCase();
        return (
            String(u.userId).includes(q) ||
            (u.name && u.name.toLowerCase().includes(q)) ||
            (u.userName && u.userName.toLowerCase().includes(q))
        );
    });

    return (
        <div className="space-y-8 pb-16">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 p-0.5">
                        <div className="h-full w-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                            <Zap className="h-6 w-6 text-amber-400" />
                        </div>
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-amber-300">
                            Official ID Powers, Room Scope & Assets
                        </h1>
                        <p className="text-sm text-slate-400">
                            Assign full or selected-room powers, invisible ghost mode, lock bypass, asset quotas (e.g. 5 frames x 7 days), and VIP/SVIP controls.
                        </p>
                    </div>
                </div>
                <Button variant="outline" onClick={fetchEmpoweredUsers} disabled={loading} className="border-slate-800 bg-slate-900/60 text-slate-300">
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <Card className="bg-slate-900/60 border-purple-500/30 shadow-2xl overflow-hidden relative">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600" />
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle className="text-xl font-black text-white flex items-center gap-2">
                                <Sparkles className="h-5 w-5 text-amber-400" />
                                Search User ID & Configure Powers
                            </CardTitle>
                            <CardDescription className="text-slate-400">
                                Choose All Rooms or Specific Room IDs, toggle individual powers or Full Power, then save.
                            </CardDescription>
                        </div>

                        <div className="flex items-center gap-2 max-w-md w-full">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                                <Input
                                    placeholder="Enter User ID (e.g. 10001) or Phone..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSearchUser()}
                                    className="pl-9 bg-slate-950/80 border-slate-700 text-white rounded-xl"
                                />
                            </div>
                            <Button onClick={handleSearchUser} disabled={searching} className="bg-gradient-to-r from-amber-500 to-pink-600 text-white font-bold rounded-xl px-5">
                                {searching ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Search ID'}
                            </Button>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="space-y-6">
                    {selectedUser ? (
                        <div className="p-4 rounded-2xl bg-slate-950/70 border border-amber-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <img
                                    src={selectedUser.image || 'https://api.yaroapp.in/uploads/avatars/female_default.webp'}
                                    alt={selectedUser.name}
                                    className="h-14 w-14 rounded-2xl object-cover border-2 border-amber-500/50"
                                />
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-black text-white">{selectedUser.name}</h3>
                                        <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-300 font-mono">
                                            ID: {selectedUser.userId}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">Role: {selectedUser.role || 'user'}</p>
                                </div>
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => { setCurrentPowers(DEFAULT_POWERS); setAllowedRoomsText(''); }} className="text-slate-400 hover:text-white text-xs">
                                Reset All Toggles
                            </Button>
                        </div>
                    ) : (
                        <div className="p-5 rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                            <SlidersHorizontal className="h-7 w-7 mx-auto text-slate-600 mb-2" />
                            <p className="text-sm font-bold text-slate-300">Search a User ID above or click Edit Powers in the list below</p>
                        </div>
                    )}

                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h4 className="text-sm font-bold text-white">Room Power Scope (कहाँ पावर काम करे)</h4>
                                <p className="text-xs text-slate-400">Apply room powers to ALL rooms or ONLY selected Room IDs.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPowers(p => ({ ...p, roomScope: 'all' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${currentPowers.roomScope !== 'selected' ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-400 border-slate-700'}`}
                                >
                                    All Rooms
                                </button>
                                <button
                                    type="button"
                                    disabled={currentPowers.isFullPower}
                                    onClick={() => setCurrentPowers(p => ({ ...p, roomScope: 'selected' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${currentPowers.roomScope === 'selected' && !currentPowers.isFullPower ? 'bg-purple-600 text-white border-purple-400' : 'bg-slate-900 text-slate-400 border-slate-700'}`}
                                >
                                    Selected Rooms Only
                                </button>
                            </div>
                        </div>

                        {currentPowers.roomScope === 'selected' && !currentPowers.isFullPower && (
                            <div>
                                <label className="text-xs font-semibold text-purple-300 block mb-1">
                                    Allowed Room IDs (comma or space separated, e.g. 10055, 20088)
                                </label>
                                <Input
                                    value={allowedRoomsText}
                                    onChange={(e) => setAllowedRoomsText(e.target.value)}
                                    placeholder="e.g. 530015240, 100000012"
                                    className="bg-slate-900 border-purple-500/40 text-white font-mono text-xs"
                                />
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {BOOLEAN_POWER_DEFINITIONS.map(def => {
                            const isChecked = Boolean(currentPowers[def.key]);
                            const IconComponent = def.icon;
                            return (
                                <div
                                    key={def.key}
                                    onClick={() => togglePower(def.key)}
                                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                                        isChecked
                                            ? `${def.color} shadow-lg`
                                            : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700 text-slate-400 opacity-75 hover:opacity-100'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <div className={`p-2 rounded-xl ${isChecked ? 'bg-white/10' : 'bg-slate-900 border border-slate-800'}`}>
                                                <IconComponent className={`h-5 w-5 ${isChecked ? 'text-white' : 'text-slate-500'}`} />
                                            </div>
                                            <div>
                                                <h4 className={`text-sm font-black ${isChecked ? 'text-white' : 'text-slate-300'}`}>{def.title}</h4>
                                                <p className="text-[11px] text-amber-300/80 font-medium">{def.hindi}</p>
                                            </div>
                                        </div>
                                        {isChecked ? <CheckSquare className="h-5 w-5 text-emerald-400" /> : <Square className="h-5 w-5 text-slate-600" />}
                                    </div>
                                    <p className="text-xs text-slate-400 mt-2.5">{def.description}</p>
                                </div>
                            );
                        })}
                    </div>

                    {currentPowers.canGrantAssets && (
                        <div className="p-4 rounded-2xl bg-pink-950/20 border border-pink-500/30 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h4 className="text-sm font-bold text-pink-300">App Asset Gifting Mode</h4>
                                <p className="text-xs text-slate-400">Choose whether this ID can only gift allocated quota stock or ALL store assets.</p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPowers(p => ({ ...p, assetGrantMode: 'quota', isFullPower: false }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${currentPowers.assetGrantMode === 'quota' ? 'bg-pink-600 text-white border-pink-400' : 'bg-slate-900 text-slate-400 border-slate-700'}`}
                                >
                                    Allocated Quota Stock Only
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPowers(p => ({ ...p, assetGrantMode: 'full' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${currentPowers.assetGrantMode === 'full' ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-400 border-slate-700'}`}
                                >
                                    All Store Assets (Unlimited)
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-end pt-2 border-t border-slate-800/60">
                        <Button
                            onClick={handleSavePowers}
                            disabled={saving || !selectedUser}
                            className="bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-600 text-white font-black px-8 py-2.5 rounded-xl"
                        >
                            {saving ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                            Save Powers for ID #{selectedUser?.userId || '...'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {selectedUser && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-slate-900/60 border-slate-800">
                        <CardHeader>
                            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                                <Boxes className="h-5 w-5 text-amber-400" />
                                Allocate Asset Stock to ID #{selectedUser.userId} (e.g. 5 Frames · 7 Days)
                            </CardTitle>
                            <CardDescription className="text-xs text-slate-400">
                                User can gift these assets from App -&gt; Me -&gt; Power Manage.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-300 block">Select Store Asset (Frames, Entry, Theme, etc.)</label>
                                <select
                                    value={selectedAssetQuery}
                                    onChange={(e) => setSelectedAssetQuery(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white"
                                >
                                    <option value="">-- Select Asset --</option>
                                    {storeAssets.map(a => (
                                        <option key={a._id} value={a._id}>
                                            {a.name} [{a.category}]
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-semibold text-slate-300 block mb-1">Validity Days (0 = Lifetime)</label>
                                    <Input type="number" min={0} value={quotaDays} onChange={(e) => setQuotaDays(Number(e.target.value))} className="bg-slate-950 border-slate-800 text-white" />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-slate-300 block mb-1">Quantity (Count)</label>
                                    <Input type="number" min={1} value={quotaQty} onChange={(e) => setQuotaQty(Number(e.target.value))} className="bg-slate-950 border-slate-800 text-white" />
                                </div>
                            </div>
                            <Button onClick={handleAllocateAssetQuota} disabled={allocatingQuota} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold">
                                {allocatingQuota ? 'Allocating...' : `Give ${quotaQty}x Asset (${quotaDays} Days) Quota`}
                            </Button>

                            {userQuotas.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-slate-800">
                                    <p className="text-xs font-bold text-slate-300">Active Stock on ID #{selectedUser.userId}:</p>
                                    {userQuotas.map(q => (
                                        <div key={q._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                                            <div>
                                                <span className="font-bold text-white">{q.assetName}</span>{' '}
                                                <span className="text-slate-400">({q.assetCategory})</span>
                                                <div className="text-emerald-400 mt-0.5">
                                                    {(q.packages || []).map((p: any) => `${p.days}d: ${p.remainingQuantity}/${p.allocatedQuantity} left`).join(' · ')}
                                                </div>
                                            </div>
                                            <Button size="sm" variant="ghost" onClick={() => handleDeleteQuota(q._id)} className="text-rose-400">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-900/60 border-slate-800">
                        <CardHeader>
                            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                                <Crown className="h-5 w-5 text-purple-400" />
                                Direct VIP / SVIP Grant &amp; Remove for ID #{selectedUser.userId}
                            </CardTitle>
                            <CardDescription className="text-xs text-slate-400">
                                Activate or remove VIP / SVIP immediately.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-semibold text-slate-300 block mb-1">Type</label>
                                    <select
                                        value={vipType}
                                        onChange={(e) => { setVipType(e.target.value as any); setVipPlanId(''); }}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white"
                                    >
                                        <option value="vip">VIP Package</option>
                                        <option value="svip">SVIP Tier</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-slate-300 block mb-1">Days</label>
                                    <Input type="number" min={1} value={vipDays} onChange={(e) => setVipDays(Number(e.target.value))} className="bg-slate-950 border-slate-800 text-white" />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-slate-300 block mb-1">Plan / Tier</label>
                                <select
                                    value={vipPlanId}
                                    onChange={(e) => setVipPlanId(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white"
                                >
                                    <option value="">-- Select Plan --</option>
                                    {(vipType === 'vip' ? vipPackages : svipTiers).map((p: any) => (
                                        <option key={p._id} value={p._id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>
                            <Button onClick={() => handleQuickVipAction('grant')} disabled={processingVip} className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold">
                                Grant {vipType.toUpperCase()} Now
                            </Button>
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                                <Button size="sm" variant="outline" disabled={processingVip} onClick={() => handleQuickVipAction('revoke', 'vip')} className="border-rose-500/40 text-rose-300 text-xs">
                                    Remove VIP
                                </Button>
                                <Button size="sm" variant="outline" disabled={processingVip} onClick={() => handleQuickVipAction('revoke', 'svip')} className="border-rose-500/40 text-rose-300 text-xs">
                                    Remove SVIP
                                </Button>
                                <Button size="sm" disabled={processingVip} onClick={() => handleQuickVipAction('revoke', 'all')} className="bg-rose-600 hover:bg-rose-700 text-white text-xs">
                                    Remove Both
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <Card className="bg-slate-900/60 border-slate-800 shadow-xl">
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <CardTitle className="text-lg font-black text-white flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5 text-emerald-400" />
                            Active Empowered IDs List
                        </CardTitle>
                        <Input
                            placeholder="Filter by ID or Name..."
                            value={tableFilter}
                            onChange={(e) => setTableFilter(e.target.value)}
                            className="max-w-xs bg-slate-950/80 border-slate-800 text-xs rounded-xl"
                        />
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="border-slate-800/80 bg-slate-950/50">
                                <TableHead className="text-slate-400 font-bold">User / ID</TableHead>
                                <TableHead className="text-slate-400 font-bold">Room Scope</TableHead>
                                <TableHead className="text-slate-400 font-bold">Active Powers</TableHead>
                                <TableHead className="text-slate-400 font-bold text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredUsers.map(u => {
                                const p = u.officialPowers || DEFAULT_POWERS;
                                return (
                                    <TableRow key={u.userId} className="border-slate-800/60">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <img src={u.image || 'https://api.yaroapp.in/uploads/avatars/female_default.webp'} alt={u.name} className="h-9 w-9 rounded-xl object-cover" />
                                                <div>
                                                    <p className="font-bold text-white text-sm">{u.name}</p>
                                                    <p className="text-xs font-mono text-amber-400">ID: {u.userId}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {p.isFullPower ? (
                                                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[10px]">FULL POWER</Badge>
                                            ) : p.roomScope === 'selected' ? (
                                                <span className="text-xs text-purple-300 font-mono">Rooms: {(p.allowedRoomIds || []).join(', ') || 'None'}</span>
                                            ) : (
                                                <span className="text-xs text-slate-300">All Rooms</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {p.canGhostEntry && <Badge className="bg-purple-500/15 text-purple-300 text-[10px]">Ghost</Badge>}
                                                {p.canBypassRoomLock && <Badge className="bg-cyan-500/15 text-cyan-300 text-[10px]">Lock Bypass</Badge>}
                                                {p.canKickAnyUser && <Badge className="bg-amber-500/15 text-amber-300 text-[10px]">Kick</Badge>}
                                                {p.canMuteAnyUser && <Badge className="bg-sky-500/15 text-sky-300 text-[10px]">Mute</Badge>}
                                                {p.canBanRoom && <Badge className="bg-red-500/15 text-red-300 text-[10px]">Ban Room</Badge>}
                                                {p.canAssignRoomAdmin && <Badge className="bg-amber-500/15 text-amber-300 text-[10px]">Room Admin</Badge>}
                                                {p.canGrantAssets && <Badge className="bg-pink-500/15 text-pink-300 text-[10px]">Assets ({p.assetGrantMode})</Badge>}
                                                {p.canManageVip && <Badge className="bg-indigo-500/15 text-indigo-300 text-[10px]">VIP Control</Badge>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button size="sm" variant="ghost" onClick={() => { applySelectedUser(u); setSearchTerm(String(u.userId)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-amber-400 text-xs">
                                                    Edit
                                                </Button>
                                                <Button size="sm" variant="ghost" onClick={() => handleRevokePowers(u.userId, u.name)} className="text-rose-400">
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
