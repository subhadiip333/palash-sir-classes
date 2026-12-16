import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { FileQuestion, Plus, Clock, Award, Edit3, Trash2, BarChart3, Search } from 'lucide-react';
import { TestStatus } from '../types/database.types';

interface MockTest {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  total_marks: number;
  passing_marks: number;
  starts_at: string;
  ends_at: string;
  status: TestStatus;
  batch_id: string;
  batches?: { name: string };
  question_count?: number;
}

export const MockTestsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [tests, setTests] = useState<MockTest[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Create Modal
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [passingMarks, setPassingMarks] = useState(40);
  const [batchId, setBatchId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  // Confirm delete
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadTests();
    loadBatches();
  }, []);

  const loadBatches = async () => {
    const { data } = await supabase.from('batches').select('id, name');
    setBatches(data || []);
  };

  const loadTests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .select(`
          id,
          title,
          description,
          duration_minutes,
          total_marks,
          passing_marks,
          starts_at,
          ends_at,
          status,
          batch_id,
          batches (name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTests((data as any) || []);
    } catch (err) {
      console.error('Error fetching mock tests:', err);
      showToast('Failed to load mock tests', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !batchId || !startsAt || !endsAt) return;

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .insert([
          {
            title,
            description: description || null,
            duration_minutes: durationMinutes,
            passing_marks: passingMarks,
            batch_id: batchId,
            starts_at: new Date(startsAt).toISOString(),
            ends_at: new Date(endsAt).toISOString(),
            status: 'draft',
          },
        ])
        .select('id')
        .single();

      if (error) throw error;
      showToast('Mock test created. Add questions below.', 'success');
      setShowModal(false);
      if (data) {
        navigate(`/mock-tests/${data.id}/editor`);
      }
    } catch (err: any) {
      showToast('Error creating mock test: ' + err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const togglePublishStatus = async (testItem: MockTest) => {
    try {
      const newStatus: TestStatus = testItem.status === 'published' ? 'draft' : 'published';
      const { error } = await supabase
        .from('mock_tests')
        .update({ status: newStatus })
        .eq('id', testItem.id);

      if (error) throw error;
      showToast(
        newStatus === 'published' ? 'Test published to batch' : 'Test moved to draft',
        newStatus === 'published' ? 'success' : 'info'
      );
      loadTests();
    } catch (err: any) {
      showToast('Failed to update status: ' + err.message, 'error');
    }
  };

  const confirmDeleteTest = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('mock_tests').delete().eq('id', deleteTargetId);
      if (error) throw error;
      showToast('Mock test deleted', 'info');
      setDeleteTargetId(null);
      loadTests();
    } catch (err: any) {
      showToast('Error deleting test: ' + err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = tests.filter(
    (t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.batches?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mock Test Engine"
        description="Create timed examinations, author MCQs with negative marking, and review student performance."
        actions={
          <>
            <div className="w-56 hidden sm:block">
              <Input
                placeholder="Search tests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
              />
            </div>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
              Create Mock Test
            </Button>
          </>
        }
      />

      <div className="sm:hidden">
        <Input
          placeholder="Search tests..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-3.5 w-3.5" />}
        />
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileQuestion className="h-5 w-5" />}
          title={tests.length === 0 ? 'No mock tests authored' : 'No matching tests'}
          description="Create an exam with timed delivery and automatic PostgreSQL scoring."
          action={
            tests.length === 0 ? (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
                Create Mock Test
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((test) => (
            <Card key={test.id} hoverable className="flex flex-col justify-between">
              <CardContent className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="brand">{test.batches?.name}</Badge>
                    <Badge variant={test.status === 'published' ? 'success' : 'warning'} dot>
                      <span className="capitalize">{test.status}</span>
                    </Badge>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mt-3.5 tracking-tight">
                    {test.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {test.description || 'No description provided.'}
                  </p>

                  <div className="grid grid-cols-2 gap-2 mt-4 text-xs text-slate-600 bg-slate-50/90 border border-slate-100 p-2.5 rounded-lg tabular-nums">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-indigo-500" />
                      <span>{test.duration_minutes} Mins</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-amber-500" />
                      <span>Pass: {test.passing_marks}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="xs"
                      leftIcon={<Edit3 className="h-3.5 w-3.5 text-indigo-600" />}
                      onClick={() => navigate(`/mock-tests/${test.id}/editor`)}
                    >
                      Questions
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      leftIcon={<BarChart3 className="h-3.5 w-3.5 text-emerald-600" />}
                      onClick={() => navigate(`/mock-tests/${test.id}/results`)}
                    >
                      Results
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="xs"
                      variant={test.status === 'published' ? 'outline' : 'success'}
                      onClick={() => togglePublishStatus(test)}
                    >
                      {test.status === 'published' ? 'Unpublish' : 'Publish'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(test.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Test"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Test Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Create New Mock Test"
        description="Configure exam timing and passing threshold, then add questions."
      >
        <form onSubmit={handleCreateTest} className="space-y-4">
          <Input
            label="Test Title"
            required
            placeholder="e.g. JEE Mock Exam #1: Kinematics"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Select label="Target Batch" required value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="">Select Batch...</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Duration (Minutes)"
              type="number"
              required
              min={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(parseInt(e.target.value) || 30)}
            />
            <Input
              label="Passing Marks"
              type="number"
              required
              value={passingMarks}
              onChange={(e) => setPassingMarks(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Starts At"
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
            <Input
              label="Ends At"
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
          </div>

          <Textarea
            label="Description (Optional)"
            rows={2}
            placeholder="Instructions for students taking this exam..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={creating}>
              Continue to Questions
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteTest}
        isLoading={deleting}
        title="Delete Mock Test"
        description="Are you sure you want to delete this test and all its questions? Student submissions for this test will also be removed."
      />
    </div>
  );
};
