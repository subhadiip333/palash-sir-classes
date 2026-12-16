import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  SkeletonTableRows,
  useToast,
} from '../components/ui';
import { FileText, Plus, Trash2, Search, ExternalLink } from 'lucide-react';

interface NoteItem {
  id: string;
  title: string;
  file_r2_key: string;
  file_size_bytes: number;
  download_count: number;
  batch_id: string;
  subject_id: string;
  batches?: { name: string };
  subjects?: { name: string };
  created_at: string;
}

export const NotesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Confirm delete
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadNotes();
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

  const loadNotes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notes')
        .select(`
          id,
          title,
          file_r2_key,
          file_size_bytes,
          download_count,
          batch_id,
          subject_id,
          created_at,
          batches (name),
          subjects (name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotes((data as any) || []);
    } catch (err) {
      console.error('Error fetching notes:', err);
      showToast('Failed to load study notes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleNoteLinkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title || !fileUrl || !batchId || !subjectId) return;

    setIsSaving(true);
    try {
      const parsedUrl = new URL(fileUrl.trim());
      if (parsedUrl.protocol !== 'https:') {
        throw new Error('Use a public HTTPS link to the PDF');
      }

      const { error: dbErr } = await supabase.from('notes').insert([
        {
          title,
          // Keep the existing database column for backwards compatibility;
          // while R2 is disabled, it stores the hosted PDF URL.
          file_r2_key: parsedUrl.toString(),
          file_size_bytes: 0,
          batch_id: batchId,
          subject_id: subjectId,
          uploaded_by: user.id,
        },
      ]);

      if (dbErr) throw dbErr;

      showToast('Study PDF link published', 'success');
      setShowModal(false);
      setTitle('');
      setFileUrl('');
      loadNotes();
    } catch (err: any) {
      showToast('Error publishing note: ' + err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteNote = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('notes').delete().eq('id', deleteTargetId);
      if (error) throw error;
      showToast('Study note deleted', 'info');
      setDeleteTargetId(null);
      loadNotes();
    } catch (err: any) {
      showToast('Error deleting note: ' + err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.batches?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.subjects?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes & Study PDFs"
        description="Share hosted PDF links with students in their enrolled batches."
        actions={
          <>
            <div className="w-56 hidden sm:block">
              <Input
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
              />
            </div>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
              Add PDF Link
            </Button>
          </>
        }
      />

      <div className="sm:hidden">
        <Input
          placeholder="Search notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-3.5 w-3.5" />}
        />
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonTableRows rows={4} cols={6} />
        ) : filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title={notes.length === 0 ? 'No notes uploaded yet' : 'No matching notes'}
                  description="Add a public HTTPS PDF link to share with students in the selected batch."
              action={
                notes.length === 0 ? (
                  <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
                    Add PDF Link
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
                  <th className="px-5 py-3">Document Title</th>
                  <th className="px-5 py-3">Batch / Subject</th>
                  <th className="px-5 py-3">PDF Link</th>
                  <th className="px-5 py-3">Size</th>
                  <th className="px-5 py-3">Downloads</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((note) => (
                  <tr key={note.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 flex-shrink-0">
                          <FileText className="h-4 w-4" />
                        </div>
                        <span>{note.title}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-slate-700 block">{note.batches?.name}</span>
                      <span className="text-xs text-slate-400">{note.subjects?.name}</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500 max-w-xs truncate">
                      {note.file_r2_key}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      {note.file_size_bytes > 0 ? formatFileSize(note.file_size_bytes) : 'External PDF'}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-700 tabular-nums">
                      {note.download_count}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(note.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Document"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add a hosted PDF link */}
      <Modal
        open={showModal}
        onClose={() => !isSaving && setShowModal(false)}
        title="Add Hosted PDF Link"
        description="The link is shown only to enrolled students, but the file host must allow access to anyone with the link."
      >
        <form onSubmit={handleNoteLinkSave} className="space-y-4">
          <Input
            label="Document Title"
            required
            placeholder="e.g. Kinematics Formulas & Quick Sheet"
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

          <Input
            label="Public HTTPS PDF URL"
            type="url"
            required
            placeholder="https://example.com/lesson-notes.pdf"
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
          />
          <p className="text-xs text-slate-500">
            Use a direct PDF link that students can open without signing in to the file host. The PDF is hosted outside this app.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving} disabled={!fileUrl.trim()}>
              {isSaving ? 'Publishing...' : 'Save PDF Link'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteNote}
        isLoading={deleting}
        title="Delete Study PDF"
        description="Are you sure you want to remove this note entry? Students will no longer be able to download it."
      />
    </div>
  );
};
