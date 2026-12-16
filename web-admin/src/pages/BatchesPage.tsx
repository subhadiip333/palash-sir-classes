import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  SkeletonCardGrid,
  useToast,
} from '../components/ui';
import { Plus, BookOpen, Users, Calendar, Search } from 'lucide-react';

interface Batch {
  id: string;
  name: string;
  course_id: string;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  courses?: { title: string };
  student_count?: number;
}

interface Course {
  id: string;
  title: string;
}

export const BatchesPage: React.FC = () => {
  const { role } = useAuth();
  const { showToast } = useToast();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Create Batch Modal State
  const [showModal, setShowModal] = useState(false);
  const [batchName, setBatchName] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [savingBatch, setSavingBatch] = useState(false);

  // Enrollment Modal State
  const [enrollModalBatch, setEnrollModalBatch] = useState<Batch | null>(null);
  const [studentEmail, setStudentEmail] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [enrollSuccess, setEnrollSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: coursesData } = await supabase.from('courses').select('id, title');
      setCourses(coursesData || []);

      const { data: batchData, error } = await supabase
        .from('batches')
        .select(`
          id,
          name,
          course_id,
          start_date,
          end_date,
          is_active,
          courses (title)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBatches((batchData as any) || []);
    } catch (err) {
      console.error('Error loading batches:', err);
      showToast('Failed to load batches', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName || !selectedCourseId) return;

    setSavingBatch(true);
    try {
      const { error } = await supabase.from('batches').insert([
        {
          name: batchName,
          course_id: selectedCourseId,
          start_date: startDate,
          is_active: true,
        },
      ]);

      if (error) throw error;
      showToast(`Batch "${batchName}" created`, 'success');
      setShowModal(false);
      setBatchName('');
      loadData();
    } catch (err: any) {
      showToast('Error creating batch: ' + err.message, 'error');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollModalBatch || !studentEmail) return;
    setEnrollError(null);
    setEnrollSuccess(null);
    setEnrolling(true);

    try {
      const { data: student, error: searchErr } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .eq('email', studentEmail.trim().toLowerCase())
        .single();

      if (searchErr || !student) {
        throw new Error('No user found with this email. Make sure the student signed up first.');
      }

      const { error: enrollErr } = await supabase.from('batch_enrollments').insert([
        {
          batch_id: enrollModalBatch.id,
          student_id: student.id,
          is_active: true,
        },
      ]);

      if (enrollErr) {
        if (enrollErr.code === '23505') {
          throw new Error('Student is already enrolled in this batch.');
        }
        throw enrollErr;
      }

      setEnrollSuccess(`Successfully enrolled ${student.full_name} (${student.email})!`);
      setStudentEmail('');
    } catch (err: any) {
      setEnrollError(err.message || 'Failed to enroll student');
    } finally {
      setEnrolling(false);
    }
  };

  const filteredBatches = batches.filter(
    (b) =>
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.courses?.title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Batches & Courses"
        description="Organize students into cohorts to control access to live classes, recordings, PDFs, and exams."
        actions={
          <>
            <div className="w-56 hidden sm:block">
              <Input
                placeholder="Filter batches..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
              />
            </div>
            {role === 'admin' && (
              <Button
                variant="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setShowModal(true)}
              >
                Create Batch
              </Button>
            )}
          </>
        }
      />

      <div className="sm:hidden">
        <Input
          placeholder="Filter batches..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-3.5 w-3.5" />}
        />
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : filteredBatches.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title={batches.length === 0 ? 'No batches configured' : 'No matching batches'}
          description={
            batches.length === 0
              ? 'Create your first academic batch to begin enrolling students.'
              : 'Try adjusting your search filter.'
          }
          action={
            role === 'admin' && batches.length === 0 ? (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowModal(true)}>
                Create Batch
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBatches.map((batch) => (
            <Card key={batch.id} hoverable className="flex flex-col justify-between">
              <CardContent className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="brand">{batch.courses?.title || 'General Course'}</Badge>
                    <Badge variant={batch.is_active ? 'success' : 'neutral'} dot>
                      {batch.is_active ? 'Active' : 'Archived'}
                    </Badge>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-3.5 tracking-tight">
                    {batch.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>Started {new Date(batch.start_date).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="xs"
                    leftIcon={<Users className="h-3.5 w-3.5 text-indigo-600" />}
                    onClick={() => {
                      setEnrollModalBatch(batch);
                      setEnrollError(null);
                      setEnrollSuccess(null);
                    }}
                  >
                    Enroll Student
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Batch Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Create New Batch"
        description="Group students under a course curriculum."
      >
        <form onSubmit={handleCreateBatch} className="space-y-4">
          <Input
            label="Batch Name"
            required
            placeholder="e.g. Physics 2026 Batch Alpha"
            value={batchName}
            onChange={(e) => setBatchName(e.target.value)}
          />

          <Select
            label="Course"
            required
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
          >
            <option value="">Select a Course...</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>

          <Input
            label="Start Date"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={savingBatch}>
              Save Batch
            </Button>
          </div>
        </form>
      </Modal>

      {/* Enroll Student Modal */}
      <Modal
        open={!!enrollModalBatch}
        onClose={() => setEnrollModalBatch(null)}
        title={`Enroll Student`}
        description={
          enrollModalBatch
            ? `Grant access to ${enrollModalBatch.name} using the student's registered email.`
            : undefined
        }
      >
        {enrollError && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
            {enrollError}
          </div>
        )}
        {enrollSuccess && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-700 text-xs rounded-lg border border-emerald-200">
            {enrollSuccess}
          </div>
        )}

        <form onSubmit={handleEnrollStudent} className="space-y-4">
          <Input
            label="Student Email"
            type="email"
            required
            placeholder="student@example.com"
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEnrollModalBatch(null)}>
              Close
            </Button>
            <Button type="submit" isLoading={enrolling}>
              Confirm Enrollment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
