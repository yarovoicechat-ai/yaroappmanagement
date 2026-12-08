'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Calendar,
  Coins,
  Users,
  Radio,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { uploadToCloudinary } from '@/lib/cloudinary';

interface ReviewRoomEvent {
  _id: string;
  title: string;
  description: string;
  tag?: string;
  imageUrl?: string;
  totalCoinsSent?: number;
  subscribersCount?: number;
  startAt: string;
  endAt?: string;
  status: string;
  effectiveStatus?: string;
  rejectionReason?: string;
  createdAt: string;
  roomId?: {
    _id: string;
    title?: string;
    channelName?: string;
    uniqueId?: string;
  };
  createdBy?: {
    _id: string;
    userId?: number | string;
    name?: string;
    userName?: string;
    image?: string;
  };
}

export default function RoomEventsReviewPanel() {
  const [events, setEvents] = useState<ReviewRoomEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ open: boolean; event: ReviewRoomEvent | null; reason: string }>({
    open: false,
    event: null,
    reason: 'Cover photo or event details did not meet community guidelines',
  });

  const loadRoomEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ReviewRoomEvent[]>('/api/admin/room-events', {
        status: filter,
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setEvents(list);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load room events');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadRoomEvents();
  }, [loadRoomEvents]);

  const handleApprove = async (ev: ReviewRoomEvent, goLiveNow = true) => {
    setActionId(ev._id);
    try {
      const res = await apiClient.post(`/api/admin/room-events/${ev._id}/approve`, { goLiveNow });
      toast.success(res?.message || 'Event approved & Yaro Official notification sent!');
      await loadRoomEvents();
    } catch (err: any) {
      toast.error(err?.message || 'Approve failed');
    } finally {
      setActionId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModal.event) return;
    setActionId(rejectModal.event._id);
    try {
      const res = await apiClient.post(`/api/admin/room-events/${rejectModal.event._id}/reject`, {
        reason: rejectModal.reason.trim() || 'Rejected by Admin',
      });
      toast.success(res?.message || 'Event rejected & Yaro Official notification sent!');
      setRejectModal({ open: false, event: null, reason: '' });
      await loadRoomEvents();
    } catch (err: any) {
      toast.error(err?.message || 'Reject failed');
    } finally {
      setActionId(null);
    }
  };

  const handleUpdateEventImage = async (ev: ReviewRoomEvent, file: File) => {
    setActionId(ev._id);
    try {
      let url = '';
      try {
        const fd = new FormData();
        fd.append('file', file);
        const uploadRes = await apiClient.uploadFile<{ url?: string }>('/api/upload/file', fd);
        url = uploadRes?.data?.url || '';
      } catch (_) {}
      if (!url) {
        url = await uploadToCloudinary(file, 'banners');
      }
      if (!url) throw new Error('Image upload failed');
      await apiClient.patch(`/api/admin/room-events/${ev._id}`, { imageUrl: url });
      toast.success('Event image updated!');
      await loadRoomEvents();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update event image');
    } finally {
      setActionId(null);
    }
  };

  const pendingCount = events.filter((e) => e.status === 'in_review').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-4">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Radio className="h-5 w-5 text-emerald-500" />
            User Room Events — Accept &amp; Reject Queue
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Approve or reject events created inside voice rooms. Accepting makes the event <strong>Live</strong> immediately and sends the result notice directly to the creator&apos;s <strong>Yaro Official</strong> channel.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={pendingCount > 0 ? 'default' : 'secondary'} className="px-3 py-1">
            Pending Review: {pendingCount}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => void loadRoomEvents()}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['all', 'All Events'],
          ['in_review', 'Pending Review'],
          ['live', 'Live Now'],
          ['upcoming', 'Upcoming'],
          ['ended', 'Ended'],
          ['rejected', 'Rejected'],
        ].map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={filter === key ? 'default' : 'outline'}
            onClick={() => setFilter(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center">Loading room events…</CardContent>
        </Card>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No room events found in this filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => {
            const st = ev.effectiveStatus || ev.status;
            const creatorName = ev.createdBy?.name || ev.createdBy?.userName || 'Host';
            const roomName = ev.roomId?.title || ev.roomId?.channelName || 'Voice Room';
            const roomCode = ev.roomId?.uniqueId || ev.roomId?.channelName || '';

            return (
              <Card key={ev._id} className="glass-card overflow-hidden border-border/80">
                <CardContent className="p-4 space-y-3">
                  <div className="flex gap-3.5">
                    <div className="shrink-0 space-y-1.5 w-32">
                      {ev.imageUrl ? (
                        <img
                          src={ev.imageUrl}
                          alt={ev.title}
                          className="w-32 h-24 rounded-xl object-cover border border-border"
                        />
                      ) : (
                        <div className="w-32 h-24 rounded-xl bg-muted/40 border border-dashed border-border flex items-center justify-center">
                          <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      <label className="w-full cursor-pointer inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg border border-border bg-muted/40 hover:bg-muted text-[11px] font-medium">
                        <Upload className="h-3 w-3" />
                        {actionId === ev._id ? 'Saving...' : 'Change Image'}
                        <input
                          type="file"
                          accept="image/*,.png,.jpg,.jpeg,.webp,.gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUpdateEventImage(ev, f);
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="font-bold text-base truncate">{ev.title}</h4>
                        <Badge
                          variant={
                            st === 'live'
                              ? 'success'
                              : st === 'rejected'
                                ? 'destructive'
                                : st === 'ended'
                                  ? 'secondary'
                                  : 'default'
                          }
                        >
                          {st === 'in_review' ? 'Pending Review' : st.toUpperCase()}
                        </Badge>
                        {ev.tag ? <Badge variant="outline">{ev.tag}</Badge> : null}
                      </div>

                      {ev.description ? (
                        <p className="text-xs text-muted-foreground line-clamp-2">{ev.description}</p>
                      ) : null}

                      <div className="text-xs text-muted-foreground space-y-0.5 pt-0.5">
                        <p>
                          Creator: <strong className="text-foreground">{creatorName}</strong> (ID: {ev.createdBy?.userId || '—'})
                        </p>
                        <p>
                          Room: <strong className="text-foreground">{roomName}</strong> ({roomCode})
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(ev.startAt).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                        <Coins className="h-3.5 w-3.5" />
                        Sending: {(ev.totalCoinsSent || 0).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {ev.subscribersCount || 0} Subscribed
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {ev.status !== 'live' && ev.status !== 'ended' ? (
                        <Button
                          size="sm"
                          disabled={actionId === ev._id}
                          onClick={() => void handleApprove(ev, true)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Accept (Go Live)
                        </Button>
                      ) : null}
                      {ev.status !== 'rejected' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actionId === ev._id}
                          onClick={() =>
                            setRejectModal({
                              open: true,
                              event: ev,
                              reason: 'Cover image or details did not meet event guidelines',
                            })
                          }
                          className="text-rose-500 hover:text-rose-600"
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" />
                          Reject
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {ev.rejectionReason ? (
                    <p className="text-[11px] text-rose-400 bg-rose-500/10 rounded-lg px-2.5 py-1">
                      Rejection Reason: {ev.rejectionReason}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {rejectModal.open && rejectModal.event ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-5 space-y-4">
            <h4 className="font-bold text-base">Reject Event: {rejectModal.event.title}</h4>
            <p className="text-xs text-muted-foreground">
              The creator will receive this rejection reason inside their <strong>Yaro Official</strong> inbox channel.
            </p>
            <Input
              value={rejectModal.reason}
              onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
              placeholder="Enter rejection reason..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectModal({ open: false, event: null, reason: '' })}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={actionId === rejectModal.event._id}
                onClick={() => void handleConfirmReject()}
              >
                Confirm Reject
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
