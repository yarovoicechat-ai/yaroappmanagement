'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  Calendar,
  Plus,
  Send,
  StopCircle,
  RefreshCw,
  Upload,
  Image as ImageIcon,
  Trash2,
  Edit,
  X,
  Sparkles,
  ExternalLink,
  Sliders,
  Eye,
  EyeOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { uploadToCloudinary } from '@/lib/cloudinary';
import EventVolunteerManager from '@/components/events/EventVolunteerManager';
import RoomEventsReviewPanel from '@/components/events/RoomEventsReviewPanel';

type EventStatus = 'draft' | 'published' | 'closed';
type EventKind = 'standard' | 'winter' | 'christmas';

interface ActivityEvent {
  _id: string;
  title: string;
  description: string;
  eventType?: EventKind;
  audience: string;
  rewardCoins: number;
  imageUrl?: string;
  roomImageUrl?: string;
  actionUrl?: string;
  priority?: number;
  isActive?: boolean;
  isHidden?: boolean;
  startAt: string;
  endAt?: string;
  status: EventStatus;
  recipientCount: number;
}

const toLocalDatetimeInput = (iso?: string) => {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

const createInitialForm = () => ({
  title: '',
  description: '',
  eventType: 'standard' as EventKind,
  audience: 'all',
  rewardCoins: '0',
  priority: '0',
  startAt: toLocalDatetimeInput(),
  endAt: '',
  imageUrl: '',
  roomImageUrl: '',
  actionUrl: '',
  publishNow: true,
});

const compressBase64Image = (
  base64Str: string,
  maxWidth = 1000,
  maxHeight = 500,
  quality = 0.72
): Promise<string> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
    img.src = base64Str;
  });

export default function EventsPage() {
  const [sectionTab, setSectionTab] = useState<'banners' | 'volunteer' | 'room-reviews'>('banners');
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create form image upload state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [roomImageFile, setRoomImageFile] = useState<File | null>(null);
  const [roomImagePreview, setRoomImagePreview] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const roomFileInputRef = useRef<HTMLInputElement>(null);

  // Edit modal state
  const [editingEvent, setEditingEvent] = useState<{
    _id: string;
    title: string;
    description: string;
    eventType: EventKind;
    audience: string;
    rewardCoins: string;
    priority: string;
    startAt: string;
    endAt: string;
    imageUrl: string;
    roomImageUrl: string;
    actionUrl: string;
    status: EventStatus;
    isHidden: boolean;
  } | null>(null);
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editImagePreview, setEditImagePreview] = useState('');
  const [editRoomImageFile, setEditRoomImageFile] = useState<File | null>(null);
  const [editRoomImagePreview, setEditRoomImagePreview] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const editRoomFileInputRef = useRef<HTMLInputElement>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ActivityEvent[]>('/api/admin/events');
      setEvents(res.data || []);
    } catch (error: any) {
      toast.error(error?.message || 'Events load nahi ho paye');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const uploadEventImage = async (file: File): Promise<string> => {
    setUploadingImage(true);
    try {
      try {
        const fd = new FormData();
        fd.append('file', file);
        const directRes = await apiClient.uploadFile<{ url?: string }>('/api/upload/file', fd);
        const directUrl = directRes?.data?.url;
        if (directRes?.success && directUrl) return directUrl;
      } catch (directErr) {
        console.warn('Direct event image upload fallback to Cloudinary:', directErr);
      }
      try {
        const cloudUrl = await uploadToCloudinary(file, 'banners');
        if (cloudUrl) return cloudUrl;
      } catch (err) {
        console.warn('Cloudinary event image upload fallback to Data URL:', err);
      }
      const rawBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      return await compressBase64Image(rawBase64);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size 10MB se kam honi chahiye');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSelectEditImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size 10MB se kam honi chahiye');
      return;
    }
    setEditImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setEditImagePreview(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSelectRoomImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Room image size 10MB se kam honi chahiye');
      return;
    }
    setRoomImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setRoomImagePreview(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSelectEditRoomImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Room image size 10MB se kam honi chahiye');
      return;
    }
    setEditRoomImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setEditRoomImagePreview(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Event title zaroori hai');
      return;
    }
    setSaving(true);
    try {
      let finalImageUrl = form.imageUrl.trim();
      if (imageFile) {
        finalImageUrl = await uploadEventImage(imageFile);
      }
      let finalRoomImageUrl = form.roomImageUrl.trim();
      if (roomImageFile) {
        finalRoomImageUrl = await uploadEventImage(roomImageFile);
      }

      const res = await apiClient.post<ActivityEvent>('/api/admin/events', {
        ...form,
        description: form.description.trim() || form.title.trim(),
        imageUrl: finalImageUrl,
        roomImageUrl: finalRoomImageUrl,
        rewardCoins: Number(form.rewardCoins) || 0,
        priority: Number(form.priority) || 0,
        startAt: form.startAt ? new Date(form.startAt).toISOString() : new Date().toISOString(),
        endAt: form.endAt ? new Date(form.endAt).toISOString() : undefined,
      });
      toast.success(res.message || 'Event saved');
      setForm(createInitialForm());
      setImageFile(null);
      setImagePreview('');
      setRoomImageFile(null);
      setRoomImagePreview('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (roomFileInputRef.current) roomFileInputRef.current.value = '';
      await loadEvents();
    } catch (error: any) {
      toast.error(error?.message || 'Event save nahi hua');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (event: ActivityEvent) => {
    setEditingEvent({
      _id: event._id,
      title: event.title || '',
      description: event.description || '',
      eventType: (event.eventType || 'standard') as EventKind,
      audience: event.audience || 'all',
      rewardCoins: String(event.rewardCoins || 0),
      priority: String(event.priority || 0),
      startAt: toLocalDatetimeInput(event.startAt),
      endAt: event.endAt ? toLocalDatetimeInput(event.endAt) : '',
      imageUrl: event.imageUrl || '',
      roomImageUrl: event.roomImageUrl || '',
      actionUrl: event.actionUrl || '',
      status: event.status,
      isHidden: Boolean(event.isHidden),
    });
    setEditImageFile(null);
    setEditImagePreview(event.imageUrl || '');
    setEditRoomImageFile(null);
    setEditRoomImagePreview(event.roomImageUrl || '');
  };

  const saveEditedEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setEditSaving(true);
    try {
      let finalImageUrl = editingEvent.imageUrl.trim();
      if (editImageFile) {
        finalImageUrl = await uploadEventImage(editImageFile);
      }
      let finalRoomImageUrl = editingEvent.roomImageUrl.trim();
      if (editRoomImageFile) {
        finalRoomImageUrl = await uploadEventImage(editRoomImageFile);
      }

      const res = await apiClient.patch<ActivityEvent>(`/api/admin/events/${editingEvent._id}`, {
        title: editingEvent.title.trim(),
        description: editingEvent.description.trim() || editingEvent.title.trim(),
        eventType: editingEvent.eventType,
        audience: editingEvent.audience,
        rewardCoins: Number(editingEvent.rewardCoins) || 0,
        priority: Number(editingEvent.priority) || 0,
        imageUrl: finalImageUrl,
        roomImageUrl: finalRoomImageUrl,
        actionUrl: editingEvent.actionUrl.trim(),
        startAt: editingEvent.startAt ? new Date(editingEvent.startAt).toISOString() : undefined,
        endAt: editingEvent.endAt ? new Date(editingEvent.endAt).toISOString() : '',
        status: editingEvent.status,
        isHidden: editingEvent.isHidden,
      });
      toast.success(res.message || 'Event updated');
      setEditingEvent(null);
      setEditImageFile(null);
      setEditImagePreview('');
      setEditRoomImageFile(null);
      setEditRoomImagePreview('');
      await loadEvents();
    } catch (error: any) {
      toast.error(error?.message || 'Event update failed');
    } finally {
      setEditSaving(false);
    }
  };

  const toggleHideEvent = async (event: ActivityEvent) => {
    const nextHidden = !event.isHidden;
    try {
      await apiClient.patch(`/api/admin/events/${event._id}`, { isHidden: nextHidden });
      toast.success(nextHidden ? `"${event.title}" app se hide ho gaya` : `"${event.title}" app me show ho gaya`);
      await loadEvents();
    } catch (error: any) {
      toast.error(error?.message || 'Visibility update failed');
    }
  };

  const publish = async (id: string) => {
    try {
      const res = await apiClient.post(`/api/admin/events/${id}/publish`);
      toast.success(res.message);
      await loadEvents();
    } catch (error: any) {
      toast.error(error?.message || 'Publish failed');
    }
  };

  const close = async (id: string) => {
    if (!confirm('Is event ko close karna hai?')) return;
    try {
      const res = await apiClient.patch(`/api/admin/events/${id}/close`);
      toast.success(res.message);
      await loadEvents();
    } catch (error: any) {
      toast.error(error?.message || 'Close failed');
    }
  };

  const deleteEvent = async (id: string) => {
    if (!confirm('Is event ko permanently delete karna hai?')) return;
    try {
      const res = await apiClient.delete(`/api/admin/events/${id}`);
      toast.success(res.message || 'Event deleted');
      await loadEvents();
    } catch (error: any) {
      toast.error(error?.message || 'Delete failed');
    }
  };

  const activeLiveEvents = events.filter((ev) => ev.status === 'published' && ev.isActive !== false && !ev.isHidden);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-amber-500" />
            Activity &amp; Room Events
          </h2>
          <p className="text-muted-foreground mt-1">
            Upload event banner images &amp; publish events. Multiple published events automatically slide like banners inside the app!
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={activeLiveEvents.length > 0 ? 'success' : 'secondary'} className="px-3 py-1.5 text-xs">
            {activeLiveEvents.length > 1
              ? `${activeLiveEvents.length} Live Events — Auto-Sliding`
              : activeLiveEvents.length === 1
                ? '1 Live Event Active'
                : 'No Live Events'}
          </Badge>
          <Button variant="outline" onClick={() => void loadEvents()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <Button
          variant={sectionTab === 'banners' ? 'default' : 'outline'}
          onClick={() => setSectionTab('banners')}
        >
          <ImageIcon className="h-4 w-4 mr-2" />
          App Event Images (Room Sliding)
        </Button>
        <Button
          variant={sectionTab === 'room-reviews' ? 'default' : 'outline'}
          onClick={() => setSectionTab('room-reviews')}
        >
          <Sparkles className="h-4 w-4 mr-2" />
          Room Events (Accept / Reject)
        </Button>
        <Button
          variant={sectionTab === 'volunteer' ? 'default' : 'outline'}
          onClick={() => setSectionTab('volunteer')}
        >
          <Sparkles className="h-4 w-4 mr-2" />
          Event Volunteer Tasks &amp; Rewards
        </Button>
      </div>

      {sectionTab === 'room-reviews' ? (
        <RoomEventsReviewPanel />
      ) : sectionTab === 'volunteer' ? (
        <EventVolunteerManager />
      ) : (
      <div className="grid gap-6 lg:grid-cols-[410px_1fr]">
        <Card className="glass-card h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create Event Banner
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createEvent} className="space-y-3">
              {/* Event Image Upload Box */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5" />
                  Event Banner Image (Voice Room &amp; Event Slider)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.gif,.webp,.png,.jpg,.jpeg"
                  onChange={handleSelectImage}
                  className="hidden"
                />
                {imagePreview || form.imageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-border bg-muted/30">
                    <img
                      src={imagePreview || form.imageUrl}
                      alt="Event preview"
                      className="w-full h-36 object-cover"
                    />
                    <div className="absolute top-2 right-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-md bg-black/70 text-white text-xs font-medium hover:bg-black/90"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreview('');
                          setForm((prev) => ({ ...prev, imageUrl: '' }));
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1 rounded-md bg-rose-600/90 text-white hover:bg-rose-700"
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-28 rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/60 bg-muted/20 flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Upload className="h-6 w-6" />
                    <span className="text-xs font-semibold">Click to Upload App Event Image</span>
                    <span className="text-[11px] opacity-70">PNG, JPG, GIF, WebP • Recommended Size: 1080 × 450 px (2.4:1)</span>
                  </button>
                )}
                <Input
                  placeholder="Or paste Image URL (optional)"
                  value={form.imageUrl}
                  onChange={(e) => {
                    setImageFile(null);
                    setImagePreview(e.target.value);
                    setForm({ ...form, imageUrl: e.target.value });
                  }}
                />
              </div>

              {/* Room Event Widget Image Upload Box */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-amber-500" />
                  Room Event Image (Voice Room me dikhne wala image)
                </label>
                <input
                  ref={roomFileInputRef}
                  type="file"
                  accept="image/*,.gif,.webp,.png,.jpg,.jpeg"
                  onChange={handleSelectRoomImage}
                  className="hidden"
                />
                {roomImagePreview || form.roomImageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-border bg-muted/30">
                    <img
                      src={roomImagePreview || form.roomImageUrl}
                      alt="Room event preview"
                      className="w-full h-24 object-cover"
                    />
                    <div className="absolute top-2 right-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => roomFileInputRef.current?.click()}
                        className="px-2 py-1 rounded-md bg-black/70 text-white text-xs font-medium"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRoomImageFile(null);
                          setRoomImagePreview('');
                          setForm((prev) => ({ ...prev, roomImageUrl: '' }));
                          if (roomFileInputRef.current) roomFileInputRef.current.value = '';
                        }}
                        className="p-1 rounded-md bg-rose-600/90 text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => roomFileInputRef.current?.click()}
                    className="w-full h-20 rounded-xl border-2 border-dashed border-amber-500/30 hover:border-amber-500/60 bg-amber-500/5 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Upload className="h-5 w-5 text-amber-500" />
                    <span className="text-xs font-semibold">Upload Room Event Image (90×68 / 4:3)</span>
                  </button>
                )}
                <Input
                  placeholder="Or paste Room Image URL (optional)"
                  value={form.roomImageUrl}
                  onChange={(e) => {
                    setRoomImageFile(null);
                    setRoomImagePreview(e.target.value);
                    setForm({ ...form, roomImageUrl: e.target.value });
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">Event Type</label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-2 text-xs"
                  value={form.eventType}
                  onChange={(e) => {
                    const nextType = e.target.value as EventKind;
                    setForm({
                      ...form,
                      eventType: nextType,
                      actionUrl:
                        nextType === 'winter'
                          ? 'WinterEvent'
                          : nextType === 'christmas'
                            ? 'ChristmasEvent'
                            : form.actionUrl,
                    });
                  }}
                >
                  <option value="standard">Standard Event</option>
                  <option value="winter">❄️ Winter Event (Top 1–10 Rewards)</option>
                  <option value="christmas">🎄 Christmas Event (Top 1–10 Rewards)</option>
                </select>
              </div>

              <Input
                placeholder="Event title *"
                maxLength={120}
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Textarea
                placeholder="Activity message / event details (optional)"
                maxLength={2000}
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Audience</label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-2 text-xs"
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                  >
                    <option value="all">All users</option>
                    <option value="users">Viewers</option>
                    <option value="hosts">Hosts</option>
                    <option value="verified">Verified</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Reward Coins</label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.rewardCoins}
                    onChange={(e) => setForm({ ...form, rewardCoins: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Slide Priority</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Start date &amp; time</label>
                  <Input
                    type="datetime-local"
                    required
                    value={form.startAt}
                    onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">End date (optional)</label>
                  <Input
                    type="datetime-local"
                    value={form.endAt}
                    onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                  />
                </div>
              </div>

              <Input
                placeholder="Action URL or App Screen (optional)"
                value={form.actionUrl}
                onChange={(e) => setForm({ ...form, actionUrl: e.target.value })}
              />

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.publishNow}
                  onChange={(e) => setForm({ ...form, publishNow: e.target.checked })}
                />
                Publish now &amp; show live in app slider
              </label>

              <Button className="w-full" disabled={saving || uploadingImage}>
                {uploadingImage
                  ? 'Uploading Image…'
                  : saving
                    ? 'Saving…'
                    : form.publishNow
                      ? 'Create & Publish Event'
                      : 'Save Draft'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">Loading events…</CardContent>
            </Card>
          ) : events.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No events created yet. Upload an event image on the left to start!
              </CardContent>
            </Card>
          ) : (
            events.map((event) => (
              <Card key={event._id} className="glass-card overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row gap-4 justify-between">
                    <div className="flex gap-4 flex-1 min-w-0">
                      {event.imageUrl ? (
                        <img
                          src={event.imageUrl}
                          alt={event.title}
                          className="w-32 h-24 rounded-xl object-cover border border-border shrink-0 bg-muted"
                        />
                      ) : (
                        <div className="w-32 h-24 rounded-xl border border-dashed border-border bg-muted/30 flex flex-col items-center justify-center text-muted-foreground shrink-0">
                          <ImageIcon className="h-6 w-6 opacity-50" />
                          <span className="text-[10px] mt-1">No Image</span>
                        </div>
                      )}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-base truncate">{event.title}</h3>
                          {event.eventType === 'winter' && (
                            <Badge variant="default" className="bg-sky-600 text-white text-[10px]">
                              ❄️ Winter Event
                            </Badge>
                          )}
                          {event.eventType === 'christmas' && (
                            <Badge variant="default" className="bg-red-600 text-white text-[10px]">
                              🎄 Christmas Event
                            </Badge>
                          )}
                          {event.isHidden && (
                            <Badge variant="destructive" className="text-[10px]">
                              <EyeOff className="h-3 w-3 mr-1" />
                              Hidden from App
                            </Badge>
                          )}
                          <Badge
                            variant={
                              event.status === 'published'
                                ? 'success'
                                : event.status === 'closed'
                                  ? 'secondary'
                                  : 'default'
                            }
                          >
                            {event.status}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            <Sliders className="h-3 w-3 mr-1" />
                            Priority {event.priority ?? 0}
                          </Badge>
                          {event.roomImageUrl ? (
                            <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-500">
                              Room Image Set
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2 whitespace-pre-wrap">
                          {event.description}
                        </p>
                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
                          <span>Audience: {event.audience}</span>
                          <span>Reward: {(event.rewardCoins || 0).toLocaleString()} coins</span>
                          <span>Recipients: {event.recipientCount || 0}</span>
                          <span>
                            <Calendar className="inline h-3 w-3 mr-1" />
                            {new Date(event.startAt).toLocaleString()}
                          </span>
                          {event.actionUrl ? (
                            <span className="inline-flex items-center gap-1 text-primary">
                              <ExternalLink className="h-3 w-3" />
                              {event.actionUrl}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-col gap-1.5 h-fit shrink-0">
                      <Button
                        size="sm"
                        variant={event.isHidden ? 'default' : 'outline'}
                        onClick={() => void toggleHideEvent(event)}
                      >
                        {event.isHidden ? (
                          <>
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Show
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5 mr-1" />
                            Hide
                          </>
                        )}
                      </Button>
                      {event.status === 'draft' && (
                        <Button size="sm" onClick={() => void publish(event._id)}>
                          <Send className="h-3.5 w-3.5 mr-1" />
                          Publish
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => openEditModal(event)}>
                        <Edit className="h-3.5 w-3.5 mr-1" />
                        Edit
                      </Button>
                      {event.status !== 'closed' && (
                        <Button size="sm" variant="outline" onClick={() => void close(event._id)}>
                          <StopCircle className="h-3.5 w-3.5 mr-1" />
                          Close
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-rose-500 hover:text-rose-600"
                        onClick={() => void deleteEvent(event._id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
      )}

      {/* Edit Event Modal */}
      {editingEvent ? (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold">Edit Event &amp; Image</h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="p-1.5 rounded-lg hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveEditedEvent} className="space-y-3">
              <input
                ref={editFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSelectEditImage}
                className="hidden"
              />
              {editImagePreview || editingEvent.imageUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-border">
                  <img
                    src={editImagePreview || editingEvent.imageUrl}
                    alt="Edit preview"
                    className="w-full h-40 object-cover"
                  />
                  <div className="absolute top-2 right-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => editFileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-md bg-black/75 text-white text-xs font-medium"
                    >
                      Change Image
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditImageFile(null);
                        setEditImagePreview('');
                        setEditingEvent({ ...editingEvent, imageUrl: '' });
                      }}
                      className="p-1 rounded-md bg-rose-600 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => editFileInputRef.current?.click()}
                  className="w-full h-28 rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground"
                >
                  <Upload className="h-5 w-5" />
                  <span className="text-xs font-semibold">Upload Event Banner Image</span>
                </button>
              )}

              <Input
                placeholder="Image URL (optional)"
                value={editingEvent.imageUrl}
                onChange={(e) => {
                  setEditImageFile(null);
                  setEditImagePreview(e.target.value);
                  setEditingEvent({ ...editingEvent, imageUrl: e.target.value });
                }}
              />

              {/* Room Event Image in Edit Modal */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-amber-500 flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5" />
                  Room Event Image (Voice Room Widget)
                </label>
                <input
                  ref={editRoomFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSelectEditRoomImage}
                  className="hidden"
                />
                {editRoomImagePreview || editingEvent.roomImageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-border">
                    <img
                      src={editRoomImagePreview || editingEvent.roomImageUrl}
                      alt="Room event preview"
                      className="w-full h-24 object-cover"
                    />
                    <div className="absolute top-2 right-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => editRoomFileInputRef.current?.click()}
                        className="px-2 py-1 rounded-md bg-black/75 text-white text-xs font-medium"
                      >
                        Change Room Image
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditRoomImageFile(null);
                          setEditRoomImagePreview('');
                          setEditingEvent({ ...editingEvent, roomImageUrl: '' });
                        }}
                        className="p-1 rounded-md bg-rose-600 text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => editRoomFileInputRef.current?.click()}
                    className="w-full h-20 rounded-xl border-2 border-dashed border-amber-500/30 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <Upload className="h-4 w-4 text-amber-500" />
                    <span className="text-xs font-semibold">Upload Room Event Image</span>
                  </button>
                )}
                <Input
                  placeholder="Room Image URL (optional)"
                  value={editingEvent.roomImageUrl}
                  onChange={(e) => {
                    setEditRoomImageFile(null);
                    setEditRoomImagePreview(e.target.value);
                    setEditingEvent({ ...editingEvent, roomImageUrl: e.target.value });
                  }}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={editingEvent.isHidden}
                  onChange={(e) => setEditingEvent({ ...editingEvent, isHidden: e.target.checked })}
                />
                Hide this event from App &amp; Voice Rooms
              </label>
              <Input
                placeholder="Event Title *"
                required
                value={editingEvent.title}
                onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
              />
              <Textarea
                placeholder="Event description"
                rows={3}
                value={editingEvent.description}
                onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
              />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Status</label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-2 text-xs"
                    value={editingEvent.status}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, status: e.target.value as EventStatus })
                    }
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Reward Coins</label>
                  <Input
                    type="number"
                    min="0"
                    value={editingEvent.rewardCoins}
                    onChange={(e) => setEditingEvent({ ...editingEvent, rewardCoins: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Priority</label>
                  <Input
                    type="number"
                    value={editingEvent.priority}
                    onChange={(e) => setEditingEvent({ ...editingEvent, priority: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Start date</label>
                  <Input
                    type="datetime-local"
                    value={editingEvent.startAt}
                    onChange={(e) => setEditingEvent({ ...editingEvent, startAt: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">End date</label>
                  <Input
                    type="datetime-local"
                    value={editingEvent.endAt}
                    onChange={(e) => setEditingEvent({ ...editingEvent, endAt: e.target.value })}
                  />
                </div>
              </div>
              <Input
                placeholder="Action URL or Screen (optional)"
                value={editingEvent.actionUrl}
                onChange={(e) => setEditingEvent({ ...editingEvent, actionUrl: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setEditingEvent(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editSaving || uploadingImage}>
                  {uploadingImage ? 'Uploading…' : editSaving ? 'Saving…' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
