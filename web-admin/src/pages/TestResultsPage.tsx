import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  SkeletonTableRows,
} from '../components/ui';
import {
  Award,
  CheckCircle2,
  XCircle,
  Users,
  TrendingUp,
  Search,
  RefreshCw,
} from 'lucide-react';

interface SubmissionRow {
  id: string;
  student_id: string;
  status: 'in_progress' | 'submitted' | 'evaluated';
  score: number | null;
  total_correct: number | null;
  total_incorrect: number | null;
  total_unattempted: number | null;
  started_at: string;
  submitted_at: string | null;
  profiles?: {
    full_name: string;
    email: string;
  } | null;
}

interface TestMeta {
  id: string;
  title: string;
  duration_minutes: number;
  total_marks: number;
  passing_marks: number;
  batches?: { name: string } | null;
}

export const TestResultsPage: React.FC = () => {
  const { id: testId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [testMeta, setTestMeta] = useState<TestMeta | null>(null);
  const [computedTotalMarks, setComputedTotalMarks] = useState<number>(0);
  const [totalQuestions, setTotalQuestions] = useState<number>(0);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (testId) {
      loadResults();
    }
  }, [testId]);

  const loadResults = async () => {
    if (!testId) return;
    setLoading(true);
    try {
      const [testRes, questionsRes, subsRes] = await Promise.all([
        supabase
          .from('mock_tests')
          .select('id, title, duration_minutes, total_marks, passing_marks, batches(name)')
          .eq('id', testId)
          .single(),
        supabase
          .from('questions')
          .select('id, marks')
          .eq('test_id', testId),
        supabase
          .from('test_submissions')
          .select(`
            id,
            student_id,
            status,
            score,
            total_correct,
            total_incorrect,
            total_unattempted,
            started_at,
            submitted_at,
            profiles (full_name, email)
          `)
          .eq('test_id', testId)
          .order('score', { ascending: false }),
      ]);

      if (testRes.error) throw testRes.error;
      setTestMeta(testRes.data as any);

      const qList = (questionsRes.data || []) as { id: string; marks: number }[];
      setTotalQuestions(qList.length);
      const sumMarks = qList.reduce((acc, q) => acc + Number(q.marks || 0), 0);
      setComputedTotalMarks(sumMarks || Number((testRes.data as any)?.total_marks || 0));

      if (subsRes.error) throw subsRes.error;
      setSubmissions((subsRes.data as any) || []);
    } catch (err) {
      console.error('Error loading test results:', err);
    } finally {
      setLoading(false);
    }
  };

  const submittedRows = submissions.filter((s) => s.status !== 'in_progress');
  const avgScore =
    submittedRows.length > 0
      ? (
          submittedRows.reduce((sum, s) => sum + Number(s.score || 0), 0) /
          submittedRows.length
        ).toFixed(2)
      : '0';
  const highestScore =
    submittedRows.length > 0
      ? Math.max(...submittedRows.map((s) => Number(s.score || 0)))
      : 0;
  const passingMarks = Number(testMeta?.passing_marks || 0);
  const passCount = submittedRows.filter((s) => Number(s.score || 0) >= passingMarks).length;
  const passRate =
    submittedRows.length > 0 ? Math.round((passCount / submittedRows.length) * 100) : 0;

  const filteredSubmissions = submissions.filter((s) => {
    const name = s.profiles?.full_name?.toLowerCase() || '';
    const email = s.profiles?.email?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  const kpis = [
    { label: 'Submitted', value: submittedRows.length, suffix: '', icon: Users, accent: 'bg-indigo-50 text-indigo-600' },
    { label: 'Average Marks', value: avgScore, suffix: ` / ${computedTotalMarks}`, icon: TrendingUp, accent: 'bg-blue-50 text-blue-600' },
    { label: 'Highest Score', value: highestScore, suffix: ` / ${computedTotalMarks}`, icon: Award, accent: 'bg-amber-50 text-amber-600' },
    { label: 'Pass Rate', value: `${passRate}%`, suffix: '', icon: CheckCircle2, accent: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={testMeta?.title || 'Test Performance Report'}
        description={
          <>
            Batch: <span className="font-semibold text-slate-700">{testMeta?.batches?.name || '—'}</span> ·{' '}
            Total Marks: <span className="font-semibold text-slate-700 tabular-nums">{computedTotalMarks}</span> ·{' '}
            Passing: <span className="font-semibold text-slate-700 tabular-nums">{passingMarks}</span>
          </>
        }
        onBack={() => navigate('/mock-tests')}
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={loadResults}
          >
            Refresh Scores
          </Button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <Card key={idx}>
              <div className="p-4 flex items-center gap-3.5">
                <div className={`p-2.5 rounded-xl ${kpi.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    {kpi.label}
                  </p>
                  <p className="text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
                    {kpi.value}
                    {kpi.suffix && (
                      <span className="text-xs font-normal text-slate-400">{kpi.suffix}</span>
                    )}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Student Scores Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Student Scoreboard ({filteredSubmissions.length})
            </h2>
            <p className="text-xs text-slate-500">Ranked by total marks obtained</p>
          </div>
          <div className="w-full sm:w-64">
            <Input
              placeholder="Search student name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-3.5 w-3.5" />}
            />
          </div>
        </CardHeader>

        {loading ? (
          <SkeletonTableRows rows={5} cols={8} />
        ) : filteredSubmissions.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No student attempts recorded"
              description="Student marks and accuracy statistics will populate here as soon as learners submit this test."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Rank</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Marks</th>
                  <th className="px-5 py-3">Attempted</th>
                  <th className="px-5 py-3">Right</th>
                  <th className="px-5 py-3">Wrong</th>
                  <th className="px-5 py-3">Result</th>
                  <th className="px-5 py-3">Submitted At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubmissions.map((sub, idx) => {
                  const correct = sub.total_correct || 0;
                  const incorrect = sub.total_incorrect || 0;
                  const attempted = correct + incorrect;
                  const score = Number(sub.score || 0);
                  const isSubmitted = sub.status !== 'in_progress';
                  const passed = isSubmitted && score >= passingMarks;

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-slate-700 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-medium text-slate-900 block">
                          {sub.profiles?.full_name || 'Student'}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {sub.profiles?.email || sub.student_id}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-indigo-700 tabular-nums">
                        {isSubmitted ? `${score} / ${computedTotalMarks}` : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 font-medium tabular-nums text-xs">
                        {isSubmitted ? `${attempted} / ${totalQuestions}` : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-emerald-600 font-semibold tabular-nums">
                        {isSubmitted ? correct : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-red-600 font-semibold tabular-nums">
                        {isSubmitted ? incorrect : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        {!isSubmitted ? (
                          <Badge variant="warning">In Progress</Badge>
                        ) : passed ? (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" /> Passed
                          </Badge>
                        ) : (
                          <Badge variant="danger">
                            <XCircle className="h-3 w-3" /> Failed
                          </Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                        {sub.submitted_at
                          ? new Date(sub.submitted_at).toLocaleString()
                          : 'Ongoing'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
