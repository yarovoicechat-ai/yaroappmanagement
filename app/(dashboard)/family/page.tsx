'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Search,
  Award,
  Crown,
  Check,
  X,
  Eye,
  EyeOff,
  Flame,
  Diamond,
  Shield,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/lib/apiEndpoints';

interface FamilyItem {
  _id: string;
  name: string;
  badge: string;
  badgeText?: string;
  badgeColor?: string;
  avatar?: string;
  cover?: string;
  coverImage?: string;
  slogan?: string;
  notice?: string;
  familyRoomId?: string;
  leader?: any;
  leaderId?: any;
  ranking?: number;
  level?: number;
  exp?: number;
  weeklyExp?: number;
  weeklyCoins?: number;
  lastWeekCoins?: number;
  diamondsEarned?: number;
  memberCount?: number;
  maxMembers?: number;
  approvalStatus?: 'pending' | 'approved' | 'rejected' | string;
  status?: string;
  rejectionReason?: string;
  createdAt?: string;
}

const FAMILY_LEVEL_PRESETS: Record<number, { exp: number; maxMembers: number }> = {
  1: { exp: 0, maxMembers: 50 },
  2: { exp: 1000, maxMembers: 100 },
  3: { exp: 3000, maxMembers: 150 },
  4: { exp: 6000, maxMembers: 200 },
  5: { exp: 12000, maxMembers: 300 },
  6: { exp: 22000, maxMembers: 400 },
  7: { exp: 38000, maxMembers: 500 },
  8: { exp: 60000, maxMembers: 600 },
  9: { exp: 95000, maxMembers: 750 },
  10: { exp: 145000, maxMembers: 900 },
  11: { exp: 215000, maxMembers: 1050 },
  12: { exp: 310000, maxMembers: 1200 },
  13: { exp: 440000, maxMembers: 1350 },
  14: { exp: 610000, maxMembers: 1500 },
  15: { exp: 830000, maxMembers: 1650 },
  16: { exp: 1100000, maxMembers: 1800 },
};

export default function FamilyManagementPage() {
  const [families, setFamilies] = useState<FamilyItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Feature Flag: Hide/Show Family in App
  const [isFamilyEnabled, setIsFamilyEnabled] = useState(true);
  const [togglingConfig, setTogglingConfig] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FamilyItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    badge: '',
    badgeColor: '#F59E0B',
    avatar: '',
    cover: '',
    slogan: '',
    notice: '',
    familyRoomId: '',
    leaderNumericId: '',
    ranking: 1,
    level: 1,
    exp: 0,
    weeklyExp: 0,
    weeklyCoins: 0,
    lastWeekCoins: 0,
    diamondsEarned: 0,
    maxMembers: 50,
    approvalStatus: 'approved',
  });

  const fetchConfig = async () => {
    try {
      const res = await apiClient.get(API_ENDPOINTS.SYSTEM_CONFIG.GET);
      if (res?.data && typeof res.data.isFamilyEnabled === 'boolean') {
        setIsFamilyEnabled(res.data.isFamilyEnabled);
      }
    } catch (_) {}
  };

  const fetchFamilies = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(API_ENDPOINTS.FAMILY.ADMIN_ALL);
      const list = Array.isArray(res?.data?.families)
        ? res.data.families
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setFamilies(list);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load families');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
    fetchFamilies();
  }, []);

  const handleToggleFamilyFeature = async () => {
    try {
      setTogglingConfig(true);
      const nextState = !isFamilyEnabled;
      const res = await apiClient.post(API_ENDPOINTS.SYSTEM_CONFIG.TOGGLE, {
        feature: 'family',
        isFamilyEnabled: nextState,
        enabled: nextState,
      });
      const confirmedState =
        typeof res?.data?.isFamilyEnabled === 'boolean' ? res.data.isFamilyEnabled : nextState;
      setIsFamilyEnabled(confirmedState);
      toast.success(
        confirmedState
          ? 'Family System is now visible in Yaro App!'
          : 'Family System has been HIDDEN from Yaro App!'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update App configuration');
    } finally {
      setTogglingConfig(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      badge: '',
      badgeColor: '#F59E0B',
      avatar: '',
      cover: '',
      slogan: '',
      notice: '',
      familyRoomId: '',
      leaderNumericId: '',
      ranking: families.length + 1,
      level: 1,
      exp: 0,
      weeklyExp: 0,
      weeklyCoins: 0,
      lastWeekCoins: 0,
      diamondsEarned: 0,
      maxMembers: 50,
      approvalStatus: 'approved',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: FamilyItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      badge: item.badge || item.badgeText || '',
      badgeColor: item.badgeColor || '#F59E0B',
      avatar: item.avatar || '',
      cover: item.cover || item.coverImage || '',
      slogan: item.slogan || '',
      notice: item.notice || '',
      familyRoomId: item.familyRoomId || '',
      leaderNumericId: item.leader?.userId ? String(item.leader.userId) : '',
      ranking: item.ranking || 1,
      level: item.level || 1,
      exp: Number(item.exp || 0),
      weeklyExp: Number(item.weeklyExp || 0),
      weeklyCoins: Number(item.weeklyCoins || 0),
      lastWeekCoins: Number(item.lastWeekCoins || 0),
      diamondsEarned: Number(item.diamondsEarned || 0),
      maxMembers: item.maxMembers || 50,
      approvalStatus: item.approvalStatus || 'approved',
    });
    setIsModalOpen(true);
  };

  const handleLevelPresetChange = (nextLvlRaw: number) => {
    const nextLvl = Math.max(1, Math.min(16, Number(nextLvlRaw) || 1));
    const preset = FAMILY_LEVEL_PRESETS[nextLvl] || FAMILY_LEVEL_PRESETS[1];
    setFormData(prev => ({
      ...prev,
      level: nextLvl,
      exp: preset.exp,
      maxMembers: preset.maxMembers,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Family name is required');
      return;
    }

    const payload: Record<string, any> = {
      name: formData.name.trim(),
      badge: formData.badge.trim(),
      badgeText: formData.badge.trim().toUpperCase(),
      badgeColor: formData.badgeColor,
      avatar: formData.avatar.trim(),
      cover: formData.cover.trim(),
      slogan: formData.slogan.trim(),
      notice: formData.notice.trim(),
      familyRoomId: formData.familyRoomId.trim(),
      maxMembers: Number(formData.maxMembers) || 50,
      level: Math.max(1, Math.min(16, Number(formData.level) || 1)),
      exp: Math.max(0, Number(formData.exp) || 0),
      weeklyExp: Math.max(0, Number(formData.weeklyExp) || 0),
      weeklyCoins: Math.max(0, Number(formData.weeklyCoins) || 0),
      lastWeekCoins: Math.max(0, Number(formData.lastWeekCoins) || 0),
      diamondsEarned: Math.max(0, Number(formData.diamondsEarned) || 0),
      ranking: Math.max(1, Number(formData.ranking) || 1),
      approvalStatus: formData.approvalStatus,
      isActive: formData.approvalStatus === 'approved',
    };
    if (formData.leaderNumericId.trim()) {
      payload.leaderNumericId = formData.leaderNumericId.trim();
    }

    try {
      if (editingItem) {
        const res = await apiClient.put(API_ENDPOINTS.FAMILY.UPDATE(editingItem._id), payload);
        const updated = res?.data;
        setFamilies(prev =>
          prev.map(f => (f._id === editingItem._id ? { ...f, ...(updated || payload) } : f))
        );
        toast.success(`Family "${formData.name}" updated!`);
      } else {
        const res = await apiClient.post(API_ENDPOINTS.FAMILY.ADMIN_CREATE, payload);
        const newItem: FamilyItem | undefined = res?.data?.family || res?.data;
        if (newItem?._id) {
          setFamilies(prev => [newItem, ...prev]);
        } else {
          await fetchFamilies();
        }
        toast.success(`Family "${formData.name}" created & activated!`);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save family');
    }
  };

  const handleApprove = async (item: FamilyItem) => {
    try {
      setActionLoadingId(item._id);
      await apiClient.post(API_ENDPOINTS.FAMILY.APPROVE(item._id), {});
      setFamilies(prev =>
        prev.map(f =>
          f._id === item._id ? { ...f, approvalStatus: 'approved', status: 'approved' } : f
        )
      );
      toast.success(`Clan "${item.name}" approved and activated!`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve clan');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (item: FamilyItem) => {
    const reason = window.prompt(
      `Enter rejection reason for "${item.name}" (creation fee paid, if any, will be refunded to applicant):`,
      'Family creation guidelines not met'
    );
    if (reason === null) return;
    try {
      setActionLoadingId(item._id);
      await apiClient.post(API_ENDPOINTS.FAMILY.REJECT(item._id), { reason });
      setFamilies(prev =>
        prev.map(f =>
          f._id === item._id
            ? { ...f, approvalStatus: 'rejected', status: 'rejected', rejectionReason: reason }
            : f
        )
      );
      toast.success(`Clan "${item.name}" rejected and Coins refunded.`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject clan');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Dissolve and permanently delete family "${name}"?`)) return;
    try {
      await apiClient.delete(API_ENDPOINTS.FAMILY.DELETE(id));
      setFamilies(prev => prev.filter(f => f._id !== id));
      toast.success(`Family "${name}" dissolved`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to dissolve family');
    }
  };

  const pendingCount = families.filter(f => (f.approvalStatus || f.status) === 'pending').length;
  const approvedCount = families.filter(f => {
    const st = f.approvalStatus || f.status || 'approved';
    return st === 'approved' || st === 'active';
  }).length;
  const rejectedCount = families.filter(f => (f.approvalStatus || f.status) === 'rejected').length;

  const filteredFamilies = families.filter(f => {
    const st = f.approvalStatus || f.status || 'approved';
    if (statusFilter === 'approved' && st !== 'approved' && st !== 'active') return false;
    if (statusFilter === 'pending' && st !== 'pending') return false;
    if (statusFilter === 'rejected' && st !== 'rejected') return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const badgeStr = (f.badge || f.badgeText || '').toLowerCase();
    const leaderStr = `${f.leader?.name || ''} ${f.leader?.userId || ''}`.toLowerCase();
    return f.name.toLowerCase().includes(q) || badgeStr.includes(q) || leaderStr.includes(q);
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Feature Toggle (Show/Hide in App) */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-violet-950/40 via-purple-950/20 to-slate-900 border border-violet-500/30 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-violet-500/20">
              <Users size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">Family System Console</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  COMMUNITY & GUILDS
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Manage clans, leader privileges, member rankings, and toggle Family visibility inside Yaro Mobile App.
              </p>
            </div>
          </div>

          {/* Toggle Control: Show/Hide in App */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/80 border border-slate-800">
              <div className="text-left">
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  {isFamilyEnabled ? (
                    <Eye size={14} className="text-emerald-400" />
                  ) : (
                    <EyeOff size={14} className="text-rose-400" />
                  )}
                  <span>App Visibility</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {isFamilyEnabled ? 'Visible in Mobile App' : 'Hidden from Mobile App'}
                </span>
              </div>

              <button
                onClick={handleToggleFamilyFeature}
                disabled={togglingConfig}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isFamilyEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    isFamilyEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <button
              onClick={fetchFamilies}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>

            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white font-semibold text-xs shadow-lg shadow-violet-500/20 transition"
            >
              <Plus size={16} />
              Create Family
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
          <span className="text-xs text-slate-400 font-medium">Total Families</span>
          <div className="text-2xl font-bold text-white mt-1">{families.length}</div>
          <span className="text-[10px] text-slate-500">Active clans on platform</span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
          <span className="text-xs text-slate-400 font-medium">Total Clan Members</span>
          <div className="text-2xl font-bold text-cyan-400 mt-1">
            {families.reduce((acc, f) => acc + (f.memberCount || 0), 0)}
          </div>
          <span className="text-[10px] text-slate-500">Across all families</span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
          <span className="text-xs text-slate-400 font-medium">Family Diamonds Pool</span>
          <div className="text-2xl font-bold text-amber-400 mt-1">
            {families.reduce((acc, f) => acc + (f.diamondsEarned || 0), 0).toLocaleString()} 💎
          </div>
          <span className="text-[10px] text-slate-500">Battle & gifting total</span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
          <span className="text-xs text-slate-400 font-medium">App Feature Status</span>
          <div
            className={`text-2xl font-bold mt-1 ${
              isFamilyEnabled ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isFamilyEnabled ? 'VISIBLE' : 'HIDDEN'}
          </div>
          <span className="text-[10px] text-slate-500">
            {isFamilyEnabled ? 'Users can join in App' : 'Family tabs hidden in App'}
          </span>
        </div>
      </div>

      {/* Families List */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search name, badge, or leader ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {([
              { id: 'all', label: `All (${families.length})` },
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'approved', label: `Approved (${approvedCount})` },
              { id: 'rejected', label: `Rejected (${rejectedCount})` },
            ] as const).map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                  statusFilter === tab.id
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3.5">Rank</th>
                <th className="p-3.5">Family</th>
                <th className="p-3.5">Badge & Level</th>
                <th className="p-3.5">Leader</th>
                <th className="p-3.5">Members</th>
                <th className="p-3.5">Coins / EXP</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredFamilies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    {loading ? 'Loading families...' : 'No families match this filter.'}
                  </td>
                </tr>
              ) : (
                filteredFamilies.map((f, i) => {
                  const status = f.approvalStatus || f.status || 'approved';
                  const badgeLabel = f.badge || f.badgeText || 'CLAN';
                  return (
                    <tr key={f._id} className="hover:bg-slate-800/30 transition">
                      <td className="p-3.5">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-violet-500/20 text-violet-300 font-bold">
                          #{f.ranking || i + 1}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0">
                            {f.avatar ? (
                              <img src={f.avatar} alt={f.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-violet-400 font-bold">
                                {f.name.slice(0, 1)}
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-white">{f.name}</div>
                            <div className="text-[11px] text-slate-400 max-w-[200px] truncate">
                              {f.slogan || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                            style={{
                              backgroundColor: `${f.badgeColor || '#8B5CF6'}22`,
                              color: f.badgeColor || '#C4B5FD',
                              borderColor: `${f.badgeColor || '#8B5CF6'}55`,
                            }}
                          >
                            {badgeLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                            Lv.{f.level || 1}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 text-xs">
                        {f.leader ? (
                          <div>
                            <div className="font-medium text-white">{f.leader.name || 'Leader'}</div>
                            <div className="text-[10px] text-slate-400">
                              ID: {f.leader.userId || '—'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className="text-slate-300 font-medium">
                          {f.memberCount || 1} / {f.maxMembers || 50}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono">
                        <div className="text-amber-400 font-bold">{(f.diamondsEarned || 0).toLocaleString()} Coins</div>
                        <div className="text-[10px] text-violet-300">{(f.exp || 0).toLocaleString()} EXP</div>
                        <div className="text-[10px] text-slate-400">Wk: {(f.weeklyCoins || 0).toLocaleString()}</div>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            status === 'pending'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : status === 'rejected'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        {status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(f)}
                              disabled={actionLoadingId === f._id}
                              title="Approve Clan"
                              className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 mr-1"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => handleReject(f)}
                              disabled={actionLoadingId === f._id}
                              title="Reject & Refund Creation Fee"
                              className="p-1.5 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 mr-1"
                            >
                              <X size={14} />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleOpenEditModal(f)}
                          title="Edit Family"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 mr-1"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(f._id, f.name)}
                          title="Delete Family"
                          className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-slate-900 border border-violet-500/30 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Users size={18} className="text-violet-400" />
              {editingItem ? `Edit Family "${editingItem.name}"` : 'Create New Family'}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Family Name</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Family ID / Code (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. FAM8888"
                    value={formData.familyRoomId}
                    onChange={e => setFormData(prev => ({ ...prev, familyRoomId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Badge Tag</label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    placeholder="e.g. LION"
                    value={formData.badge}
                    onChange={e => setFormData(prev => ({ ...prev, badge: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Badge Color</label>
                  <input
                    type="color"
                    value={formData.badgeColor}
                    onChange={e => setFormData(prev => ({ ...prev, badgeColor: e.target.value }))}
                    className="w-full h-9 px-2 py-1 bg-slate-950 border border-slate-800 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Approval Status</label>
                  <select
                    value={formData.approvalStatus}
                    onChange={e => setFormData(prev => ({ ...prev, approvalStatus: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Family Level (1 - 16)</label>
                  <select
                    value={formData.level}
                    onChange={e => handleLevelPresetChange(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  >
                    {Array.from({ length: 16 }, (_, idx) => idx + 1).map(lvl => (
                      <option key={lvl} value={lvl}>
                        Lv.{lvl} ({FAMILY_LEVEL_PRESETS[lvl].maxMembers} Members)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Total Family EXP</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.exp}
                    onChange={e => setFormData(prev => ({ ...prev, exp: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Max Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.maxMembers}
                    onChange={e => setFormData(prev => ({ ...prev, maxMembers: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Honor / Total Coins</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.diamondsEarned}
                    onChange={e => setFormData(prev => ({ ...prev, diamondsEarned: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">This Week Coins</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.weeklyCoins}
                    onChange={e => setFormData(prev => ({ ...prev, weeklyCoins: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Last Week Coins</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.lastWeekCoins}
                    onChange={e => setFormData(prev => ({ ...prev, lastWeekCoins: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Weekly EXP</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.weeklyExp}
                    onChange={e => setFormData(prev => ({ ...prev, weeklyExp: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Leader Yaro ID (Numeric)</label>
                  <input
                    type="text"
                    placeholder="Numeric User ID"
                    value={formData.leaderNumericId}
                    onChange={e => setFormData(prev => ({ ...prev, leaderNumericId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Ranking Position (#)</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.ranking}
                    onChange={e => setFormData(prev => ({ ...prev, ranking: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Avatar / Logo Image URL</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={formData.avatar}
                    onChange={e => setFormData(prev => ({ ...prev, avatar: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Cover Image URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={formData.cover}
                    onChange={e => setFormData(prev => ({ ...prev, cover: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Family Slogan / Motto</label>
                <input
                  type="text"
                  placeholder="Together we conquer..."
                  value={formData.slogan}
                  onChange={e => setFormData(prev => ({ ...prev, slogan: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Family Notification / Announcement</label>
                <textarea
                  rows={2}
                  placeholder="Welcome to our family!"
                  value={formData.notice}
                  onChange={e => setFormData(prev => ({ ...prev, notice: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold text-xs hover:bg-violet-500"
                >
                  Save Family
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
