'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  Upload,
  X,
  Trophy,
  Sparkles,
  Eye,
  Coins,
  Calendar,
  Gift,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { uploadToCloudinary } from '@/lib/cloudinary';

export type VolunteerRewardType =
  | 'frame'
  | 'tag'
  | 'entry'
  | 'badge'
  | 'chat_bubble'
  | 'unique_id'
  | 'coins';

export interface VolunteerRewardItem {
  _id?: string;
  rewardType: VolunteerRewardType;
  name: string;
  storeItemId?: string;
  previewUrl?: string;
  mediaUrl?: string;
  mediaFormat?: 'png' | 'gif' | 'svga' | 'webp' | 'jpg' | '';
  uniqueIdValue?: string;
  durationDays: number;
  quantity: number;
  autoEquip?: boolean;
}

export interface VolunteerTask {
  _id: string;
  tab: 'basic' | 'advance';
  level: number;
  title: string;
  description: string;
  requiredEvents: number;
  minCoinsPerEvent: number;
  minUniqueSenders: number;
  rewards: VolunteerRewardItem[];
  isActive: boolean;
  sortOrder: number;
}

interface StoreItemOption {
  _id: string;
  name: string;
  category: string;
  imageUrl?: string;
  animationUrl?: string;
  uniqueId?: string;
}

const REWARD_TYPE_OPTIONS: Array<{ value: VolunteerRewardType; label: string; color: string }> = [
  { value: 'frame', label: 'Frame', color: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  { value: 'tag', label: 'Tag', color: 'bg-pink-500/15 text-pink-400 border-pink-500/30' },
  { value: 'entry', label: 'Entry Effect', color: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  { value: 'badge', label: 'Badge', color: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  { value: 'chat_bubble', label: 'Chat Bubble', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { value: 'unique_id', label: 'Unique ID', color: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' },
  { value: 'coins', label: 'Coins', color: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
];

const createEmptyReward = (type: VolunteerRewardType = 'frame'): VolunteerRewardItem => ({
  rewardType: type,
  name: type === 'coins' ? 'Bonus Coins' : '',
  storeItemId: '',
  previewUrl: '',
  mediaUrl: '',
  mediaFormat: '',
  uniqueIdValue: '',
  durationDays: type === 'coins' ? 0 : 7,
  quantity: type === 'coins' ? 500 : 1,
  autoEquip: false,
});

const detectMediaFormat = (filenameOrUrl: string): VolunteerRewardItem['mediaFormat'] => {
  const m = String(filenameOrUrl || '').match(/\.(svga|gif|webp|png|jpg|jpeg)(?:[?#]|$)/i);
  if (!m) return '';
  const ext = m[1].toLowerCase().replace('jpeg', 'jpg');
  return ext as VolunteerRewardItem['mediaFormat'];
};

export default function EventVolunteerManager() {
  const [tasks, setTasks] = useState<VolunteerTask[]>([]);
  const [storeItems, setStoreItems] = useState<StoreItemOption[]>([]);
  const [totalClaims, setTotalClaims] = useState(0);
  const [activeTab, setActiveTab] = useState<'basic' | 'advance'>('basic');
  const [loading, setLoading] = useState(true);
  const [visuals, setVisuals] = useState({
    thumbImageUrl: '',
    heroBgImageUrl: '',
    basicTaskBgImageUrl: '',
  });
  const [savingVisuals, setSavingVisuals] = useState(false);
  const [uploadingVisualKey, setUploadingVisualKey] = useState<string | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<string | null>(null);

  const [formTab, setFormTab] = useState<'basic' | 'advance'>('basic');
  const [formLevel, setFormLevel] = useState('1');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formRequiredEvents, setFormRequiredEvents] = useState('1');
  const [formMinCoins, setFormMinCoins] = useState('300000');
  const [formMinSenders, setFormMinSenders] = useState('0');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formRewards, setFormRewards] = useState<VolunteerRewardItem[]>([createEmptyReward('frame')]);

  // Preview Lightbox
  const [previewReward, setPreviewReward] = useState<VolunteerRewardItem | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<any>('/api/admin/event-volunteer/tasks');
      const data = res?.data || {};
      setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      setStoreItems(Array.isArray(data.storeItems) ? data.storeItems : []);
      setTotalClaims(Number(data.totalClaims || 0));
      if (data.visuals) {
        setVisuals({
          thumbImageUrl: data.visuals.thumbImageUrl || '',
          heroBgImageUrl: data.visuals.heroBgImageUrl || '',
          basicTaskBgImageUrl: data.visuals.basicTaskBgImageUrl || '',
        });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load Event Volunteer tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const openCreateModal = () => {
    const tabTasks = tasks.filter((t) => t.tab === activeTab);
    const nextLv = tabTasks.length ? Math.max(...tabTasks.map((t) => t.level)) + 1 : 1;
    setEditingId(null);
    setFormTab(activeTab);
    setFormLevel(String(nextLv));
    setFormTitle(`${activeTab === 'basic' ? 'Basic' : 'Advance'} Task Lv${nextLv}`);
    setFormDescription(
      activeTab === 'basic'
        ? `3 events kare 500000 coins sending ke`
        : `1 event mein 300000 coins sending se jyada kare`
    );
    setFormRequiredEvents(activeTab === 'basic' ? '3' : '1');
    setFormMinCoins('500000');
    setFormMinSenders('0');
    setFormIsActive(true);
    setFormRewards([createEmptyReward('frame'), createEmptyReward('coins')]);
    setModalOpen(true);
  };

  const openEditModal = (task: VolunteerTask) => {
    setEditingId(task._id);
    setFormTab(task.tab);
    setFormLevel(String(task.level));
    setFormTitle(task.title);
    setFormDescription(task.description);
    setFormRequiredEvents(String(task.requiredEvents));
    setFormMinCoins(String(task.minCoinsPerEvent));
    setFormMinSenders(String(task.minUniqueSenders || 0));
    setFormIsActive(task.isActive !== false);
    setFormRewards(
      task.rewards?.length
        ? task.rewards.map((r) => ({ ...r }))
        : [createEmptyReward('frame')]
    );
    setModalOpen(true);
  };

  const updateReward = (index: number, patch: Partial<VolunteerRewardItem>) => {
    setFormRewards((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleUploadRewardFile = async (
    index: number,
    field: 'previewUrl' | 'mediaUrl',
    file: File
  ) => {
    const key = `${index}:${field}`;
    setUploadingIdx(key);
    try {
      const isSvga = /\.svga$/i.test(file.name);
      const folder = isSvga ? 'raw' : 'banners';
      let url = '';
      try {
        url = await uploadToCloudinary(file, folder);
      } catch (err) {
        if (isSvga) throw err;
        url = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
      }
      const fmt = detectMediaFormat(file.name) || detectMediaFormat(url);
      const patch: Partial<VolunteerRewardItem> = { [field]: url };
      if (field === 'mediaUrl') {
        patch.mediaFormat = fmt;
        // If uploading a PNG/GIF/WebP as media and no preview is set yet, mirror as preview too
        if (!isSvga && !formRewards[index]?.previewUrl) {
          patch.previewUrl = url;
        }
      } else if (!formRewards[index]?.mediaFormat && fmt) {
        patch.mediaFormat = fmt;
      }
      updateReward(index, patch);
      toast.success(`${field === 'previewUrl' ? 'Preview' : 'Asset'} uploaded (${(fmt || 'file').toUpperCase()})`);
    } catch (err: any) {
      toast.error(err?.message || 'File upload failed');
    } finally {
      setUploadingIdx(null);
    }
  };

  const handlePickStoreItem = (index: number, storeItemId: string) => {
    const item = storeItems.find((s) => s._id === storeItemId);
    if (!item) {
      updateReward(index, { storeItemId: '' });
      return;
    }
    const mediaUrl = item.animationUrl || item.imageUrl || '';
    updateReward(index, {
      storeItemId: item._id,
      name: item.name,
      previewUrl: item.imageUrl || '',
      mediaUrl,
      mediaFormat: detectMediaFormat(mediaUrl) || detectMediaFormat(item.imageUrl || ''),
      uniqueIdValue: item.uniqueId || '',
    });
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        tab: formTab,
        level: Number(formLevel) || 1,
        title: formTitle.trim() || `${formTab === 'basic' ? 'Basic' : 'Advance'} Task Lv${formLevel}`,
        description: formDescription.trim(),
        requiredEvents: Math.max(1, Number(formRequiredEvents) || 1),
        minCoinsPerEvent: Math.max(0, Number(formMinCoins) || 0),
        minUniqueSenders: Math.max(0, Number(formMinSenders) || 0),
        isActive: formIsActive,
        sortOrder: Number(formLevel) || 1,
        rewards: formRewards.filter((r) => r.name.trim() || r.rewardType === 'coins'),
      };

      if (editingId) {
        await apiClient.patch(`/api/admin/event-volunteer/tasks/${editingId}`, payload);
        toast.success('Task & rewards updated!');
      } else {
        await apiClient.post('/api/admin/event-volunteer/tasks', payload);
        toast.success('New Event Volunteer task created!');
      }
      setModalOpen(false);
      await loadTasks();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!confirm('Is Event Volunteer task ko delete karna hai?')) return;
    try {
      await apiClient.delete(`/api/admin/event-volunteer/tasks/${id}`);
      toast.success('Task deleted');
      await loadTasks();
    } catch (err: any) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  const handleSaveVisuals = async () => {
    setSavingVisuals(true);
    try {
      await apiClient.post('/api/system-config/update', {
        eventVolunteerThumbImage: visuals.thumbImageUrl.trim(),
        eventVolunteerHeroBgImage: visuals.heroBgImageUrl.trim(),
        eventVolunteerBasicTaskBgImage: visuals.basicTaskBgImageUrl.trim(),
      });
      toast.success('Event images & Basic Task background saved!');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save event images');
    } finally {
      setSavingVisuals(false);
    }
  };

  const handleUploadVisualFile = async (
    key: 'thumbImageUrl' | 'heroBgImageUrl' | 'basicTaskBgImageUrl',
    file: File
  ) => {
    setUploadingVisualKey(key);
    try {
      let url = '';
      try {
        const fd = new FormData();
        fd.append('file', file);
        const directRes = await apiClient.uploadFile<{ url?: string }>('/api/upload/file', fd);
        url = directRes?.data?.url || '';
      } catch (_) {}
      if (!url) {
        url = await uploadToCloudinary(file, 'banners');
      }
      if (!url) throw new Error('Image upload failed');
      setVisuals((prev) => ({ ...prev, [key]: url }));
      toast.success('Image uploaded! Click Save Event Images to publish.');
    } catch (err: any) {
      toast.error(err?.message || 'Image upload failed');
    } finally {
      setUploadingVisualKey(null);
    }
  };

  const filteredTasks = tasks.filter((t) => t.tab === activeTab);

  return (
    <div className="space-y-5">
      {/* Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-pink-500/10 p-4">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            Become the Event Volunteer — Task &amp; Rewards Manager
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Event Creation Fee: <strong>50 Coins</strong> (Owner &amp; Room Admin only) • Rewards delivered <strong>strictly to the Event Creator</strong> upon task completion • Supports Frame, Tag, Entry (SVGA/GIF/WebP/PNG + Preview), Badge, Chat Bubble, Unique ID &amp; Coins with custom validity days.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-3 py-1">
            Total Claims: {totalClaims}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => void loadTasks()}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4 mr-1.5" />
            Add Task Level
          </Button>
        </div>
      </div>

      {/* Event Strip Image, Hero Banner & Basic Task Background Config */}
      <Card className="glass-card border-amber-500/20">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Event Strip Image &amp; Basic Task Background Image
            </CardTitle>
            <Button size="sm" onClick={() => void handleSaveVisuals()} disabled={savingVisuals}>
              {savingVisuals ? 'Saving...' : 'Save Event Images'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {[
            {
              key: 'thumbImageUrl' as const,
              label: 'Event Strip Card Image',
              sizeHint: 'Recommended: 640 × 280 px (Ratio 2.3:1)',
            },
            {
              key: 'heroBgImageUrl' as const,
              label: 'Event Header Banner Background',
              sizeHint: 'Recommended: 1080 × 540 px (Ratio 2:1)',
            },
            {
              key: 'basicTaskBgImageUrl' as const,
              label: 'Basic Task Section Background',
              sizeHint: 'Recommended: 1080 × 1350 px (Portrait 4:5 / Cover)',
            },
          ].map((cfg) => (
            <div key={cfg.key} className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-2.5">
              <div>
                <p className="text-xs font-bold text-foreground">{cfg.label}</p>
                <p className="text-[11px] text-cyan-400 font-medium">{cfg.sizeHint}</p>
              </div>
              {visuals[cfg.key] ? (
                <img
                  src={visuals[cfg.key]}
                  alt={cfg.label}
                  className="w-full h-24 rounded-lg object-cover border border-border"
                />
              ) : (
                <div className="w-full h-24 rounded-lg border border-dashed border-border flex items-center justify-center text-[11px] text-muted-foreground">
                  No custom image set
                </div>
              )}
              <div className="flex items-center gap-2">
                <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-input bg-background text-xs font-medium hover:bg-muted">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingVisualKey === cfg.key ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/*,.png,.jpg,.jpeg,.webp,.gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadVisualFile(cfg.key, f);
                    }}
                  />
                </label>
                {visuals[cfg.key] ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-rose-400"
                    onClick={() => setVisuals((prev) => ({ ...prev, [cfg.key]: '' }))}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
              <Input
                placeholder="Or paste Image URL..."
                value={visuals[cfg.key]}
                onChange={(e) => setVisuals((prev) => ({ ...prev, [cfg.key]: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Basic vs Advance Tab Toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('basic')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all border ${
            activeTab === 'basic'
              ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
              : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
          }`}
        >
          Basic Task ({tasks.filter((t) => t.tab === 'basic').length}) — Weekly Refresh
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('advance')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all border ${
            activeTab === 'advance'
              ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
              : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
          }`}
        >
          Advance Task ({tasks.filter((t) => t.tab === 'advance').length}) — Instant Refresh
        </button>
      </div>

      {/* Task Cards Grid */}
      {loading ? (
        <Card>
          <CardContent className="p-8 text-center">Loading Event Volunteer tasks…</CardContent>
        </Card>
      ) : filteredTasks.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No {activeTab} tasks configured yet. Click &quot;Add Task Level&quot; to create one.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredTasks.map((task) => (
            <Card key={task._id} className="glass-card border-border/80">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{task.title}</CardTitle>
                      <Badge variant={task.isActive ? 'success' : 'secondary'}>
                        {task.isActive ? 'Active' : 'Hidden'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
                    <div className="flex flex-wrap gap-2 mt-2 text-[11px] text-muted-foreground">
                      <span className="px-2 py-0.5 rounded bg-muted">
                        Events: <strong>{task.requiredEvents}</strong>
                      </span>
                      <span className="px-2 py-0.5 rounded bg-muted">
                        Sending: <strong>{Number(task.minCoinsPerEvent || 0).toLocaleString()} Coins</strong>
                      </span>
                      {task.minUniqueSenders > 0 ? (
                        <span className="px-2 py-0.5 rounded bg-muted">
                          Min Senders: <strong>{task.minUniqueSenders}</strong>
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => openEditModal(task)}>
                      <Edit className="h-3.5 w-3.5 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-rose-500 hover:text-rose-600"
                      onClick={() => void handleDeleteTask(task._id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(task.rewards || []).map((rw, idx) => {
                    const typeMeta = REWARD_TYPE_OPTIONS.find((o) => o.value === rw.rewardType);
                    const thumb = rw.previewUrl || (rw.mediaFormat !== 'svga' ? rw.mediaUrl : '');
                    return (
                      <div
                        key={rw._id || idx}
                        className="rounded-xl border border-border bg-muted/30 p-2 flex flex-col items-center text-center relative"
                      >
                        {rw.mediaFormat ? (
                          <span className="absolute top-1 right-1 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-black/70 text-white">
                            {rw.mediaFormat}
                          </span>
                        ) : null}
                        <div className="w-12 h-12 rounded-lg bg-background/80 border border-border flex items-center justify-center overflow-hidden mb-1.5">
                          {rw.rewardType === 'coins' ? (
                            <Coins className="h-6 w-6 text-amber-500" />
                          ) : thumb ? (
                            <img src={thumb} alt={rw.name} className="w-full h-full object-contain" />
                          ) : (
                            <Gift className="h-5 w-5 text-purple-400" />
                          )}
                        </div>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold ${typeMeta?.color || ''}`}>
                          {typeMeta?.label || rw.rewardType}
                        </span>
                        <p className="text-[11px] font-semibold truncate w-full mt-1" title={rw.name}>
                          {rw.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {rw.rewardType === 'coins'
                            ? `+ ${Number(rw.quantity || 0).toLocaleString()} Coins`
                            : `${rw.durationDays > 0 ? `${rw.durationDays} Days` : 'Permanent'} × ${rw.quantity || 1}`}
                        </p>
                        {(rw.previewUrl || rw.mediaUrl) ? (
                          <button
                            type="button"
                            onClick={() => setPreviewReward(rw)}
                            className="mt-1 inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Task & Rewards Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                {editingId ? 'Edit Event Volunteer Task & Rewards' : 'Create Event Volunteer Task'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Task Category</label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                    value={formTab}
                    onChange={(e) => setFormTab(e.target.value as 'basic' | 'advance')}
                  >
                    <option value="basic">Basic Task (Weekly)</option>
                    <option value="advance">Advance Task (Instant)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Level Number</label>
                  <Input type="number" min="1" value={formLevel} onChange={(e) => setFormLevel(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Required Events</label>
                  <Input
                    type="number"
                    min="1"
                    value={formRequiredEvents}
                    onChange={(e) => setFormRequiredEvents(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Min Unique Senders</label>
                  <Input
                    type="number"
                    min="0"
                    value={formMinSenders}
                    onChange={(e) => setFormMinSenders(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Task Title</label>
                  <Input
                    placeholder="e.g. Basic Task Lv1"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Min Coins Sending Per Event</label>
                  <Input
                    type="number"
                    min="0"
                    value={formMinCoins}
                    onChange={(e) => setFormMinCoins(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Task Description (shown in app)</label>
                <Textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  required
                />
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                />
                Active (visible to users in Event Volunteer screen)
              </label>

              {/* REWARDS BUILDER */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm">Task Rewards (Frame, Tag, Entry, Badge, Chat Bubble, Unique ID, Coins)</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Supports PNG, GIF, SVGA, WebP + separate Preview image + validity in Days.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setFormRewards((prev) => [...prev, createEmptyReward('frame')])}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Reward
                  </Button>
                </div>

                {formRewards.map((rw, idx) => (
                  <div key={idx} className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">Reward #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setFormRewards((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-500 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">Reward Type</label>
                        <select
                          className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                          value={rw.rewardType}
                          onChange={(e) => {
                            const nextType = e.target.value as VolunteerRewardType;
                            updateReward(idx, {
                              rewardType: nextType,
                              durationDays: nextType === 'coins' ? 0 : rw.durationDays || 7,
                              name: nextType === 'coins' ? 'Bonus Coins' : rw.name,
                            });
                          }}
                        >
                          {REWARD_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">Reward Name</label>
                        <Input
                          className="h-9 text-xs"
                          placeholder="e.g. Royal Entry Effect"
                          value={rw.name}
                          onChange={(e) => updateReward(idx, { name: e.target.value })}
                          required
                        />
                      </div>

                      {rw.rewardType !== 'coins' ? (
                        <div>
                          <label className="block text-[11px] text-muted-foreground mb-1">
                            Pick Existing Store Item (optional)
                          </label>
                          <select
                            className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
                            value={rw.storeItemId || ''}
                            onChange={(e) => handlePickStoreItem(idx, e.target.value)}
                          >
                            <option value="">— Custom Upload / Manual —</option>
                            {storeItems.map((si) => (
                              <option key={si._id} value={si._id}>
                                [{si.category}] {si.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] text-muted-foreground mb-1">Coin Amount</label>
                          <Input
                            className="h-9 text-xs"
                            type="number"
                            min="1"
                            value={String(rw.quantity)}
                            onChange={(e) => updateReward(idx, { quantity: Number(e.target.value) || 1 })}
                          />
                        </div>
                      )}
                    </div>

                    {rw.rewardType !== 'coins' ? (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-muted-foreground mb-1">
                              <Calendar className="inline h-3 w-3 mr-1" />
                              Validity (Days, 0=Perm)
                            </label>
                            <Input
                              className="h-9 text-xs"
                              type="number"
                              min="0"
                              value={String(rw.durationDays)}
                              onChange={(e) => updateReward(idx, { durationDays: Number(e.target.value) || 0 })}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-muted-foreground mb-1">Quantity</label>
                            <Input
                              className="h-9 text-xs"
                              type="number"
                              min="1"
                              value={String(rw.quantity)}
                              onChange={(e) => updateReward(idx, { quantity: Number(e.target.value) || 1 })}
                            />
                          </div>
                          {rw.rewardType === 'unique_id' ? (
                            <div className="col-span-2">
                              <label className="block text-[11px] text-muted-foreground mb-1">Unique ID Value</label>
                              <Input
                                className="h-9 text-xs"
                                placeholder="e.g. 777777"
                                value={rw.uniqueIdValue || ''}
                                onChange={(e) => updateReward(idx, { uniqueIdValue: e.target.value })}
                              />
                            </div>
                          ) : (
                            <div className="col-span-2 flex items-end pb-1.5">
                              <label className="flex items-center gap-2 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(rw.autoEquip)}
                                  onChange={(e) => updateReward(idx, { autoEquip: e.target.checked })}
                                />
                                Auto-Equip on Claim
                              </label>
                            </div>
                          )}
                        </div>

                        {/* Upload Preview Thumbnail + Playable Asset (PNG/GIF/SVGA/WebP) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1.5">
                            <label className="block text-[11px] text-muted-foreground font-semibold">
                              Preview Image (PNG / JPG / GIF / WebP)
                            </label>
                            <div className="flex items-center gap-2">
                              <Input
                                className="h-9 text-xs flex-1"
                                placeholder="Preview URL"
                                value={rw.previewUrl || ''}
                                onChange={(e) => updateReward(idx, { previewUrl: e.target.value })}
                              />
                              <label className="h-9 px-3 rounded-md border border-input bg-background hover:bg-muted inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0">
                                <Upload className="h-3.5 w-3.5" />
                                {uploadingIdx === `${idx}:previewUrl` ? '…' : 'Upload'}
                                <input
                                  type="file"
                                  accept=".png,.jpg,.jpeg,.gif,.webp,image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) void handleUploadRewardFile(idx, 'previewUrl', f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] text-muted-foreground font-semibold">
                              Asset File (PNG / GIF / SVGA / WebP)
                            </label>
                            <div className="flex items-center gap-2">
                              <Input
                                className="h-9 text-xs flex-1"
                                placeholder="Asset URL (.svga / .gif / .webp / .png)"
                                value={rw.mediaUrl || ''}
                                onChange={(e) =>
                                  updateReward(idx, {
                                    mediaUrl: e.target.value,
                                    mediaFormat: detectMediaFormat(e.target.value),
                                  })
                                }
                              />
                              <label className="h-9 px-3 rounded-md border border-input bg-background hover:bg-muted inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0">
                                <Upload className="h-3.5 w-3.5" />
                                {uploadingIdx === `${idx}:mediaUrl` ? '…' : 'Upload'}
                                <input
                                  type="file"
                                  accept=".svga,.gif,.webp,.png,.jpg,.jpeg,image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) void handleUploadRewardFile(idx, 'mediaUrl', f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        {(rw.previewUrl || rw.mediaUrl) ? (
                          <div className="flex items-center gap-3 pt-1">
                            {rw.previewUrl ? (
                              <img
                                src={rw.previewUrl}
                                alt="preview"
                                className="w-12 h-12 rounded-lg object-contain border border-border bg-background"
                              />
                            ) : null}
                            <div className="text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Ready ({(rw.mediaFormat || 'image').toUpperCase()})
                              </span>
                            </div>
                          </div>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving || Boolean(uploadingIdx)}>
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Task'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Reward Preview Modal */}
      {previewReward ? (
        <div
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewReward(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-card border border-border p-6 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base">{previewReward.name}</h4>
              <button type="button" onClick={() => setPreviewReward(null)} className="p-1 rounded-lg hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-52 rounded-xl bg-muted/40 border border-border flex items-center justify-center overflow-hidden p-3">
              {previewReward.previewUrl || (previewReward.mediaUrl && previewReward.mediaFormat !== 'svga') ? (
                <img
                  src={previewReward.previewUrl || previewReward.mediaUrl}
                  alt={previewReward.name}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-xs text-muted-foreground space-y-2">
                  <Sparkles className="h-8 w-8 mx-auto text-purple-400" />
                  <p>SVGA Animation Asset Attached</p>
                  <p className="font-mono text-[10px] break-all">{previewReward.mediaUrl}</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">{previewReward.rewardType}</Badge>
              {previewReward.mediaFormat ? <Badge>{previewReward.mediaFormat.toUpperCase()}</Badge> : null}
              <span>
                {previewReward.durationDays > 0 ? `${previewReward.durationDays} Days` : 'Permanent'} × {previewReward.quantity}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
