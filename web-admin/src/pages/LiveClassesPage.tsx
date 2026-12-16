import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  SkeletonTableRows,
  useToast,
} from '../components/ui';
import { Radio, Plus, Calendar, ExternalLink, Bell, Search } from 'lucide-react';

interface LiveClass {
  id: string;
  title: string;
  room_id: string;
  batch_id: string;
  subject_id: string;
  teacher_id: string;
  scheduled_start: string;
  scheduled_end: string;
  is_live: boolean;
  is_ended: boolean;
  batches?: { name: string };
  subjects?: { name: string };
  profiles?: { full_name: string };
}

interface BatchOption {
  id: string;
  name: string;
}

interface SubjectOption {
  id: string;
  name: string;
}

export const LiveClassesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [classes, setClasses] = useState<LiveClass[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [startDateTime, setStartDateTime] = useState('');
  const [endDateTime, setEndDateTime] = useState('');

  const notificationWorkerUrl =
    import.meta.env.VITE_NOTIFICATION_WORKER_URL || 'https://palash-classes-notifications.workers.dev';

  useEffect(() => {
    loadClasses();
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    const [bRes, sRes] = await Promise.all([
      supabase.from('batches').select('id, name').eq('is_active', true),
      supabase.from('subjects').select('id, name'),
    ]);
    setBatches(bRes.data || []);
    setSubjects(sRes.data || []);
  };

  const loadClasses = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('live_classes')
        .select(`
          id,
          title,
          room_id,
          batch_id,
          subject_id,
          teacher_id,
          scheduled_start,
          scheduled_end,
          is_live,
          is_ended,
          batches (name),
          subjects (name),
          profiles (full_name)
        `)
        .order('scheduled_start', { ascending: false });

      if (error) throw error;
      setClasses((data as any) || []);
    } catch (err) {
      console.error('Error loading live classes:', err);
      showToast('Failed to load live classes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const broadcastLiveAlert = async (cls: LiveClass) => {
    try {
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) return;

      const response = await fetch(`${notificationWorkerUrl}/api/notify-batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          batch_id: cls.batch_id,
          title: `🔴 Live Class: ${cls.title}`,
          body: `Instructor has started the live lecture. Tap to join now!`,
          data: {
            type: 'live_class',
            class_id: cls.id,
            room_id: cls.room_id,
          },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Notification service returned ${response.status}`);
      }
      showToast(`Push alert dispatched for "${cls.title}"`, 'success');
    } catch (e) {
      console.warn('FCM broadcast notification note:', e);
      showToast(`Push alert failed: ${e instanceof Error ? e.message : 'Unknown error'}`, 'error');
    }
  };

  const handleCreateLiveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title || !batchId || !subjectId || !startDateTime || !endDateTime) return;

    setCreating(true);
    try {
      const generatedRoomId = `PalashClasses-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

      const { error } = await supabase.from('live_classes').insert([
        {
          title,
          room_id: generatedRoomId,
          batch_id: batchId,
          subject_id: subjectId,
          teacher_id: user.id,
          scheduled_start: new Date(startDateTime).toISOString(),
          scheduled_end: new Date(endDateTime).toISOString(),
          is_live: false,
          is_ended: false,
        },
      ]);

      if (error) throw error;
      showToast('Live class scheduled', 'success');
      setShowModal(false);
      setTitle('');
      loadClasses();
    } catch (err: any) {
      showToast('Error scheduling class: ' + err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const toggleClassLiveState = async (classItem: LiveClass) => {
    try {
      const newLiveState = !classItem.is_live;
      const { error } = await supabase
        .from('live_classes')
        .update({
          is_live: newLiveState,
          is_ended: false,
        })
        .eq('id', classItem.id);

      if (error) throw error;

      if (newLiveState) {
        broadcastLiveAlert(classItem);
      } else {
        showToast('Live status paused', 'info');
      }

      loadClasses();
    } catch (err: any) {
      showToast('Failed to update live status: ' + err.message, 'error');
    }
  };

  const markClassEnded = async (id: string) => {
    try {
      const { error } = await supabase
        .from('live_classes')
        .update({
          is_live: false,
          is_ended: true,
        })
        .eq('id', id);

      if (error) throw error;
      showToast('Session marked as ended', 'info');
      loadClasses();
    } catch (err: any) {
      showToast('Failed to end class: ' + err.message, 'error');
    }
  };

  const filtered = classes.filter(
    (c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.batches?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.subjects?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Lectures & Stage Broadcasts"
        description='Schedule Jitsi Stage Mode sessions. Going live sends an instant push notification to enrolled students.'
        actions={
          <>
            <div className="w-56 hidden sm:block">
              <Input
                placeholder="Search sessions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
              />
            </div>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
              Schedule Class
            </Button>
          </>
        }
      />

      <div className="sm:hidden">
        <Input
          placeholder="Search sessions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-3.5 w-3.5" />}
        />
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonTableRows rows={4} cols={5} />
        ) : filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Radio className="h-5 w-5" />}
              title={classes.length === 0 ? 'No live classes scheduled' : 'No matching classes'}
              description="Schedule a lecture session to generate a Stage Mode Jitsi meeting room."
              action={
                classes.length === 0 ? (
                  <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
                    Schedule Class
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Session Title</th>
                  <th className="px-5 py-3">Batch & Subject</th>
                  <th className="px-5 py-3">Scheduled Time</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cls) => {
                  const jitsiWebUrl = `https://meet.jit.si/${cls.room_id}#config.startWithAudioMuted=true&config.startWithVideoMuted=true`;
                  return (
                    <tr key={cls.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-slate-900">{cls.title}</td>
                      <td className="px-5 py-3.5">
                        <span className="font-medium text-slate-700 block">{cls.batches?.name}</span>
                        <span className="text-xs text-slate-400">{cls.subjects?.name}</span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>{new Date(cls.scheduled_start).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        {cls.is_ended ? (
                          <Badge variant="neutral">Ended</Badge>
                        ) : cls.is_live ? (
                          <Badge variant="danger" dot pulse>
                            LIVE NOW
                          </Badge>
                        ) : (
                          <Badge variant="warning">Scheduled</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <a
                            href={jitsiWebUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium transition-colors"
                          >
                            <ExternalLink className="h-3 w-3" /> Join Room
                          </a>

                          {!cls.is_ended && (
                            <>
                              <Button
                                size="xs"
                                variant={cls.is_live ? 'outline' : 'success'}
                                onClick={() => toggleClassLiveState(cls)}
                              >
                                {cls.is_live ? 'Pause' : 'Go Live'}
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() => broadcastLiveAlert(cls)}
                                title="Broadcast Push Alert to Batch"
                                leftIcon={<Bell className="h-3 w-3" />}
                              />
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => markClassEnded(cls.id)}
                                title="End Session"
                              >
                                End
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Schedule Live Class Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Schedule Live Lecture"
        description="A unique Stage Mode Jitsi room will be generated automatically."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateLiveClass} className="space-y-4">
          <Input
            label="Session Title"
            required
            placeholder="e.g. Chapter 4: Newton's Laws of Motion"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Batch"
              required
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
            >
              <option value="">Select Batch...</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>

            <Select
              label="Subject"
              required
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              <option value="">Select Subject...</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start Time"
              type="datetime-local"
              required
              value={startDateTime}
              onChange={(e) => setStartDateTime(e.target.value)}
            />
            <Input
              label="End Time"
              type="datetime-local"
              required
              value={endDateTime}
              onChange={(e) => setEndDateTime(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={creating}>
              Create Session
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
