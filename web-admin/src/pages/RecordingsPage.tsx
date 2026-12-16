import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  SkeletonCardGrid,
  Textarea,
  useToast,
} from '../components/ui';
import { Video, Plus, ExternalLink, Trash2, Youtube, HardDrive, Search } from 'lucide-react';
import { MediaProvider } from '../types/database.types';

interface Recording {
  id: string;
  title: string;
  description: string | null;
  playback_url: string;
  provider: MediaProvider;
  duration_seconds: number | null;
  batch_id: string;
  subject_id: string;
  batches?: { name: string };
  subjects?: { name: string };
  created_at: string;
}

export const RecordingsPage: React.FC = () => {
  const { showToast } = useToast();
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [playbackUrl, setPlaybackUrl] = useState('');
  const [provider, setProvider] = useState<MediaProvider>('youtube_unlisted');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');

  // Confirm delete
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadRecordings();
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    const [bRes, sRes] = await Promise.all([
      supabase.from('batches').select('id, name'),
      supabase.from('subjects').select('id, name'),
    ]);
    setBatches(bRes.data || []);
    setSubjects(sRes.data || []);
  };

  const loadRecordings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('recordings')
        .select(`
          id,
          title,
          description,
          playback_url,
          provider,
          duration_seconds,
          batch_id,
          subject_id,
          created_at,
          batches (name),
          subjects (name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecordings((data as any) || []);
    } catch (err) {
      console.error('Error fetching recordings:', err);
      showToast('Failed to load recordings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecording = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !playbackUrl || !batchId || !subjectId) return;

    setSaving(true);
    try {
      const { error } = await supabase.from('recordings').insert([
        {
          title,
          description: description || null,
          playback_url: playbackUrl.trim(),
          provider,
          batch_id: batchId,
          subject_id: subjectId,
        },
      ]);

      if (error) throw error;
      showToast('Recording added to archive', 'success');
      setShowModal(false);
      setTitle('');
      setPlaybackUrl('');
      setDescription('');
      loadRecordings();
    } catch (err: any) {
      showToast('Error saving recording: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('recordings').delete().eq('id', deleteTargetId);
      if (error) throw error;
      showToast('Recording removed', 'info');
      setDeleteTargetId(null);
      loadRecordings();
    } catch (err: any) {
      showToast('Failed to delete recording: ' + err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = recordings.filter(
    (r) =>
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.batches?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.subjects?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lecture Recordings Archive"
        description="Publish past class recordings. Students only see recordings for their enrolled batches."
        actions={
          <>
            <div className="w-56 hidden sm:block">
              <Input
                placeholder="Search recordings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
              />
            </div>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
              Add Recording
            </Button>
          </>
        }
      />

      <div className="sm:hidden">
        <Input
          placeholder="Search recordings..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-3.5 w-3.5" />}
        />
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Video className="h-5 w-5" />}
          title={recordings.length === 0 ? 'No recordings available' : 'No matching recordings'}
          description="Publish an unlisted YouTube lecture or Cloudflare R2 MP4 link for students."
          action={
            recordings.length === 0 ? (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
                Add Recording
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((rec) => (
            <Card key={rec.id} hoverable className="flex flex-col justify-between">
              <CardContent className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="brand">{rec.batches?.name}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      {rec.provider === 'youtube_unlisted' ? (
                        <>
                          <Youtube className="h-3.5 w-3.5 text-red-500" /> YouTube
                        </>
                      ) : (
                        <>
                          <HardDrive className="h-3.5 w-3.5 text-indigo-500" /> R2 Video
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mt-3.5 tracking-tight">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {rec.description || 'No description provided.'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-2.5 font-medium">
                    Subject: <span className="text-slate-600">{rec.subjects?.name}</span>
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                  <a
                    href={rec.playback_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Watch Video
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(rec.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete Recording"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Recording Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Add Lecture Recording"
        description="Link an unlisted YouTube lecture or R2 direct video."
      >
        <form onSubmit={handleAddRecording} className="space-y-4">
          <Input
            label="Recording Title"
            required
            placeholder="e.g. Kinematics Part 2 - Projectile Motion"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Batch" required value={batchId} onChange={(e) => setBatchId(e.target.value)}>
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

          <Select
            label="Provider Type"
            value={provider}
            onChange={(e) => setProvider(e.target.value as MediaProvider)}
          >
            <option value="youtube_unlisted">YouTube (Unlisted Link — $0 Free)</option>
            <option value="r2_storage">Cloudflare R2 Direct MP4 URL</option>
            <option value="external_link">Other External URL</option>
          </Select>

          <Input
            label="Playback Video URL"
            type="url"
            required
            placeholder="https://youtu.be/..."
            value={playbackUrl}
            onChange={(e) => setPlaybackUrl(e.target.value)}
          />

          <Textarea
            label="Description (Optional)"
            rows={2}
            placeholder="Key concepts discussed in this lecture..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Recording
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        isLoading={deleting}
        title="Delete Recording"
        description="Are you sure you want to remove this recording from the batch archive? Students will no longer see it."
      />
    </div>
  );
};
