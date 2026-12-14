'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Search,
  Award,
  Crown,
  X,
  Eye,
  EyeOff,
  Flame,
  Shield,
  Star,
  Coins,
  Save,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/lib/apiEndpoints';

type RelationType = 'cp' | 'bestfriend' | 'brother_sister';

interface RelationshipItem {
  _id: string;
  relationType: RelationType;
  user1Name: string;
  user1Avatar?: string;
  user1NumericId: string;
  user2Name: string;
  user2Avatar?: string;
  user2NumericId: string;
  intimacyScore: number;
  cpLevel: number;
  ringName: string;
  cpTitle: string;
  anniversaryDate: string;
  status: string;
  penaltyPaid?: number;
}

const RELATION_META: Record<
  RelationType,
  { label: string; emoji: string; badgeClass: string; defaultRing: string }
> = {
  cp: {
    label: 'CP',
    emoji: '❤️',
    badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
    defaultRing: 'Diamond Promise Ring',
  },
  bestfriend: {
    label: 'Best Friend',
    emoji: '⭐',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    defaultRing: 'Golden Friendship Star',
  },
  brother_sister: {
    label: 'Brother / Sister',
    emoji: '🛡️',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    defaultRing: 'Royal Sibling Crest',
  },
};

export default function CpManagementPage() {
  const [relationships, setRelationships] = useState<RelationshipItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | RelationType>('all');

  // Feature Flag: Hide/Show entire Relationship System in App (Rooms, Profile, Me)
  const [isCpEnabled, setIsCpEnabled] = useState(true);
  const [togglingConfig, setTogglingConfig] = useState(false);

  // Breakup Penalties & Max Slots
  const [penalties, setPenalties] = useState({ cp: 50000, bestfriend: 20000, brother_sister: 20000 });
  const [maxSlots, setMaxSlots] = useState({ cp: 1, bestfriend: 3, brother_sister: 5 });
  const [savingSettings, setSavingSettings] = useState(false);

  // Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RelationshipItem | null>(null);
  const [savingItem, setSavingItem] = useState(false);
  const [formData, setFormData] = useState({
    relationType: 'cp' as RelationType,
    user1NumericId: '',
    user2NumericId: '',
    intimacyScore: 0,
    cpLevel: 1,
    ringName: 'Diamond Promise Ring',
    cpTitle: 'Eternal Soulmates',
    anniversaryDate: new Date().toISOString().split('T')[0],
  });

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [cfgRes, listRes] = await Promise.all([
        apiClient.get(API_ENDPOINTS.SYSTEM_CONFIG.GET).catch(() => null),
        apiClient.get(API_ENDPOINTS.CP.ADMIN_ALL).catch(() => null),
      ]);

      const cfg: any = cfgRes?.data || (listRes as any)?.data;
      if (cfg && typeof cfg.isCpEnabled === 'boolean') {
        setIsCpEnabled(cfg.isCpEnabled);
      }
      if (cfg?.relationshipSettings?.penalties) {
        setPenalties({
          cp: Number(cfg.relationshipSettings.penalties.cp ?? 50000),
          bestfriend: Number(cfg.relationshipSettings.penalties.bestfriend ?? 20000),
          brother_sister: Number(cfg.relationshipSettings.penalties.brother_sister ?? 20000),
        });
      }
      if (cfg?.relationshipSettings?.maxSlots) {
        setMaxSlots({
          cp: Number(cfg.relationshipSettings.maxSlots.cp ?? 1),
          bestfriend: Number(cfg.relationshipSettings.maxSlots.bestfriend ?? 3),
          brother_sister: Number(cfg.relationshipSettings.maxSlots.brother_sister ?? 5),
        });
      }

      const rawList = Array.isArray((listRes as any)?.data?.couples)
        ? (listRes as any).data.couples
        : Array.isArray(listRes?.data)
        ? listRes.data
        : [];

      setRelationships(
        rawList.map((c: any) => ({
          _id: String(c._id),
          relationType: (c.relationType || 'cp') as RelationType,
          user1Name: c.user1?.name || c.user1?.userName || 'User 1',
          user1Avatar: c.user1?.avatar || c.user1?.image || '',
          user1NumericId: String(c.user1?.userId || ''),
          user2Name: c.user2?.name || c.user2?.userName || 'User 2',
          user2Avatar: c.user2?.avatar || c.user2?.image || '',
          user2NumericId: String(c.user2?.userId || ''),
          intimacyScore: Number(c.intimacyScore || 0),
          cpLevel: Number(c.cpLevel || 1),
          ringName: c.ringName || RELATION_META[(c.relationType || 'cp') as RelationType]?.defaultRing || '',
          cpTitle: c.cpTitle || '',
          anniversaryDate: c.anniversaryDate
            ? new Date(c.anniversaryDate).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
          status: c.status || 'active',
          penaltyPaid: Number(c.penaltyPaid || 0),
        }))
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load relationships');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const handleToggleCpFeature = async () => {
    try {
      setTogglingConfig(true);
      const nextState = !isCpEnabled;
      await apiClient.post(API_ENDPOINTS.SYSTEM_CONFIG.TOGGLE, {
        feature: 'isCpEnabled',
        enabled: nextState,
      });
      setIsCpEnabled(nextState);
      toast.success(
        nextState
          ? 'CP, Best Friend & Brother/Sister system is now VISIBLE in Yaro App!'
          : 'CP, Best Friend & Brother/Sister system is now HIDDEN from Yaro App!'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update visibility');
    } finally {
      setTogglingConfig(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      setSavingSettings(true);
      await apiClient.post(API_ENDPOINTS.SYSTEM_CONFIG.UPDATE, {
        isCpEnabled,
        relationshipSettings: {
          penalties: {
            cp: Math.max(0, Number(penalties.cp) || 0),
            bestfriend: Math.max(0, Number(penalties.bestfriend) || 0),
            brother_sister: Math.max(0, Number(penalties.brother_sister) || 0),
          },
          maxSlots: {
            cp: Math.max(1, Number(maxSlots.cp) || 1),
            bestfriend: Math.max(1, Number(maxSlots.bestfriend) || 3),
            brother_sister: Math.max(1, Number(maxSlots.brother_sister) || 5),
          },
        },
      });
      toast.success('Breakup penalties & slot limits saved!');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save relationship settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormData({
      relationType: 'cp',
      user1NumericId: '',
      user2NumericId: '',
      intimacyScore: 0,
      cpLevel: 1,
      ringName: RELATION_META.cp.defaultRing,
      cpTitle: 'Eternal Soulmates',
      anniversaryDate: new Date().toISOString().split('T')[0],
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: RelationshipItem) => {
    setEditingItem(item);
    setFormData({
      relationType: item.relationType,
      user1NumericId: item.user1NumericId,
      user2NumericId: item.user2NumericId,
      intimacyScore: item.intimacyScore,
      cpLevel: item.cpLevel,
      ringName: item.ringName,
      cpTitle: item.cpTitle,
      anniversaryDate: item.anniversaryDate,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingItem(true);
      if (editingItem) {
        const res = await apiClient.put(API_ENDPOINTS.CP.UPDATE(editingItem._id), {
          relationType: formData.relationType,
          intimacyScore: Number(formData.intimacyScore) || 0,
          cpLevel: Number(formData.cpLevel) || 1,
          ringName: formData.ringName,
          cpTitle: formData.cpTitle,
          anniversaryDate: formData.anniversaryDate,
        });
        if (!res?.success) throw new Error(res?.message || 'Update failed');
        toast.success('Relationship updated successfully!');
      } else {
        if (!formData.user1NumericId.trim() || !formData.user2NumericId.trim()) {
          toast.error('Both User 1 and User 2 Yaro IDs are required');
          return;
        }
        const res = await apiClient.post(API_ENDPOINTS.CP.CREATE, {
          user1NumericId: formData.user1NumericId.trim(),
          user2NumericId: formData.user2NumericId.trim(),
          relationType: formData.relationType,
          intimacyScore: Number(formData.intimacyScore) || 0,
          cpLevel: Number(formData.cpLevel) || 1,
          ringName: formData.ringName,
          cpTitle: formData.cpTitle,
          anniversaryDate: formData.anniversaryDate,
        });
        if (!res?.success) throw new Error(res?.message || 'Creation failed');
        toast.success('Relationship created successfully!');
      }
      setIsModalOpen(false);
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save relationship');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDissolve = async (id: string, name1: string, name2: string) => {
    if (!confirm(`Dissolve relationship between ${name1} and ${name2}?`)) return;
    try {
      await apiClient.delete(API_ENDPOINTS.CP.DELETE(id));
      setRelationships((prev) => prev.filter((c) => c._id !== id));
      toast.success(`Relationship between ${name1} and ${name2} dissolved`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to dissolve relationship');
    }
  };

  const filtered = relationships.filter((c) => {
    if (typeFilter !== 'all' && c.relationType !== typeFilter) return false;
    const q = searchQuery.toLowerCase().trim();
    return (
      !q ||
      c.user1Name.toLowerCase().includes(q) ||
      c.user2Name.toLowerCase().includes(q) ||
      c.user1NumericId.includes(q) ||
      c.user2NumericId.includes(q)
    );
  });

  const activeCount = relationships.filter((r) => r.status === 'active').length;
  const cpCount = relationships.filter((r) => r.status === 'active' && r.relationType === 'cp').length;
  const bffCount = relationships.filter((r) => r.status === 'active' && r.relationType === 'bestfriend').length;
  const sibCount = relationships.filter((r) => r.status === 'active' && r.relationType === 'brother_sister').length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Global Hide/Show Toggle */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-pink-950/40 via-purple-950/20 to-slate-900 border border-pink-500/30 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg">
              <Heart className="w-7 h-7 text-white fill-white/30" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white">
                CP, Best Friend &amp; Brother/Sister System
              </h1>
              <p className="text-sm text-slate-400">
                Manage room &amp; profile joint bonds, gift-based levels, breakup penalties, and App visibility.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleToggleCpFeature}
              disabled={togglingConfig}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border font-bold text-xs transition-all cursor-pointer ${
                isCpEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
              }`}
            >
              {isCpEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {isCpEnabled ? 'Visible in App (Click to Hide)' : 'Hidden in App (Click to Show)'}
            </button>

            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold text-xs shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Connect Bond
            </button>

            <button
              onClick={() => void fetchAll()}
              disabled={loading}
              className="p-2.5 rounded-2xl border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400 font-semibold">Total Active Bonds</div>
          <div className="text-2xl font-black text-white mt-1">{activeCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-pink-950/20 border border-pink-500/20">
          <div className="text-xs text-pink-300 font-semibold flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> Active CP</div>
          <div className="text-2xl font-black text-white mt-1">{cpCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20">
          <div className="text-xs text-amber-300 font-semibold flex items-center gap-1"><Star className="w-3.5 h-3.5" /> Active Best Friends</div>
          <div className="text-2xl font-black text-white mt-1">{bffCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-sky-950/20 border border-sky-500/20">
          <div className="text-xs text-sky-300 font-semibold flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> Active Brother / Sister</div>
          <div className="text-2xl font-black text-white mt-1">{sibCount}</div>
        </div>
      </div>

      {/* Breakup Penalties & Max Slots Configuration */}
      <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              Breakup Penalty (Coins) &amp; Max Slots Configuration
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Users must pay the configured Coin penalty to break an active relationship. Level-up requires sending matching relation gifts.
            </p>
          </div>
          <button
            onClick={handleSaveSettings}
            disabled={savingSettings}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> {savingSettings ? 'Saving...' : 'Save Rules'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['cp', 'bestfriend', 'brother_sister'] as RelationType[]).map((key) => {
            const meta = RELATION_META[key];
            return (
              <div key={key} className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="font-bold text-sm text-white flex items-center gap-2">
                  <span>{meta.emoji}</span> {meta.label}
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold block mb-1">Breakup Penalty (Coins)</label>
                  <input
                    type="number"
                    min={0}
                    value={penalties[key]}
                    onChange={(e) => setPenalties((p) => ({ ...p, [key]: Number(e.target.value) || 0 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold block mb-1">Max Slots / User</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxSlots[key]}
                    onChange={(e) => setMaxSlots((s) => ({ ...s, [key]: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-bold"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['all', 'cp', 'bestfriend', 'brother_sister'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                typeFilter === t
                  ? 'bg-pink-600 text-white border-pink-500'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
              }`}
            >
              {t === 'all' ? 'All Relations' : `${RELATION_META[t].emoji} ${RELATION_META[t].label}`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name or Yaro ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
          />
        </div>
      </div>

      {/* Relationships List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-3xl bg-slate-900/60 border border-slate-800 text-slate-400 text-sm">
            No relationships found.
          </div>
        ) : (
          filtered.map((item) => {
            const meta = RELATION_META[item.relationType] || RELATION_META.cp;
            return (
              <div
                key={item._id}
                className="p-5 rounded-3xl bg-slate-900 border border-slate-800 hover:border-pink-500/40 transition-all space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                    {meta.emoji} {meta.label} • Lv.{item.cpLevel}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      item.status === 'active'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {/* Joint Pair Visual */}
                <div className="flex items-center justify-between gap-2 bg-slate-950/70 rounded-2xl p-3 border border-slate-800/80">
                  <div className="text-center flex-1 min-w-0">
                    <div className="w-11 h-11 mx-auto rounded-full bg-slate-800 border-2 border-pink-500/50 overflow-hidden flex items-center justify-center text-white font-bold">
                      {item.user1Avatar ? (
                        <img src={item.user1Avatar} alt={item.user1Name} className="w-full h-full object-cover" />
                      ) : (
                        item.user1Name.charAt(0)
                      )}
                    </div>
                    <div className="text-xs font-bold text-white truncate mt-1">{item.user1Name}</div>
                    <div className="text-[10px] text-slate-400">ID: {item.user1NumericId || '—'}</div>
                  </div>

                  <div className="flex flex-col items-center px-1">
                    <span className="text-xl">{meta.emoji}</span>
                    <span className="text-[10px] font-black text-amber-400">Lv.{item.cpLevel}</span>
                  </div>

                  <div className="text-center flex-1 min-w-0">
                    <div className="w-11 h-11 mx-auto rounded-full bg-slate-800 border-2 border-purple-500/50 overflow-hidden flex items-center justify-center text-white font-bold">
                      {item.user2Avatar ? (
                        <img src={item.user2Avatar} alt={item.user2Name} className="w-full h-full object-cover" />
                      ) : (
                        item.user2Name.charAt(0)
                      )}
                    </div>
                    <div className="text-xs font-bold text-white truncate mt-1">{item.user2Name}</div>
                    <div className="text-[10px] text-slate-400">ID: {item.user2NumericId || '—'}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    EXP: <strong className="text-white">{item.intimacyScore.toLocaleString()}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" /> {item.anniversaryDate}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => handleOpenEditModal(item)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Level / EXP
                  </button>
                  <button
                    onClick={() => handleDissolve(item._id, item.user1Name, item.user2Name)}
                    className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 cursor-pointer"
                    title="Dissolve Relationship"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-pink-400" />
                {editingItem ? 'Edit Relationship' : 'Connect New Relationship'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Relation Type</label>
                <select
                  value={formData.relationType}
                  onChange={(e) => setFormData((f) => ({ ...f, relationType: e.target.value as RelationType }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                >
                  <option value="cp">❤️ CP (Couple)</option>
                  <option value="bestfriend">⭐ Best Friend</option>
                  <option value="brother_sister">🛡️ Brother / Sister</option>
                </select>
              </div>

              {!editingItem && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">User 1 Yaro ID</label>
                    <input
                      value={formData.user1NumericId}
                      onChange={(e) => setFormData((f) => ({ ...f, user1NumericId: e.target.value }))}
                      placeholder="e.g. 100001"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">User 2 Yaro ID</label>
                    <input
                      value={formData.user2NumericId}
                      onChange={(e) => setFormData((f) => ({ ...f, user2NumericId: e.target.value }))}
                      placeholder="e.g. 100002"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Level (1 - 10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formData.cpLevel}
                    onChange={(e) => setFormData((f) => ({ ...f, cpLevel: Number(e.target.value) || 1 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">EXP / Intimacy</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.intimacyScore}
                    onChange={(e) => setFormData((f) => ({ ...f, intimacyScore: Number(e.target.value) || 0 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Title / Crest Name</label>
                <input
                  value={formData.ringName}
                  onChange={(e) => setFormData((f) => ({ ...f, ringName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="flex-1 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {savingItem ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
