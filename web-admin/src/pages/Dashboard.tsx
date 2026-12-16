import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, CardHeader, EmptyState, SkeletonTableRows } from '../components/ui';
import {
  Users,
  BookOpen,
  Radio,
  FileQuestion,
  FileText,
  ShieldCheck,
  BarChart3,
  ArrowRight,
  Plus,
  UploadCloud,
} from 'lucide-react';

interface RecentSubmission {
  id: string;
  test_id: string;
  score: number | null;
  total_correct: number | null;
  total_incorrect: number | null;
  total_unattempted: number | null;
  submitted_at: string | null;
  profiles?: { full_name: string; email: string } | null;
  mock_tests?: {
    id: string;
    title: string;
    total_marks: number;
    passing_marks: number;
    batches?: { name: string } | null;
  } | null;
}

export const Dashboard: React.FC = () => {
  const { profile, role } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeBatches: 0,
    upcomingClasses: 0,
    publishedTests: 0,
    totalNotes: 0,
  });
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardMetrics();
  }, []);

  const loadDashboardMetrics = async () => {
    try {
      setLoading(true);

      const [studentsRes, batchesRes, liveRes, testsRes, notesRes, subsRes] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('batches').select('*', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('live_classes').select('*', { count: 'exact', head: true }).eq('is_ended', false),
        supabase.from('mock_tests').select('*', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('notes').select('*', { count: 'exact', head: true }),
        supabase
          .from('test_submissions')
          .select(`
            id,
            test_id,
            score,
            total_correct,
            total_incorrect,
            total_unattempted,
            submitted_at,
            profiles (full_name, email),
            mock_tests (id, title, total_marks, passing_marks, batches (name))
          `)
          .eq('status', 'submitted')
          .order('submitted_at', { ascending: false })
          .limit(10),
      ]);

      setStats({
        totalStudents: studentsRes.count || 0,
        activeBatches: batchesRes.count || 0,
        upcomingClasses: liveRes.count || 0,
        publishedTests: testsRes.count || 0,
        totalNotes: notesRes.count || 0,
      });
      setRecentSubmissions((subsRes.data as any) || []);
    } catch (err) {
      console.error('Error fetching dashboard counts:', err);
    } finally {
      setLoading(false);
    }
  };

  const cards = [
    { label: 'Active Students', value: stats.totalStudents, icon: Users, accent: 'text-blue-600 bg-blue-50', path: role === 'admin' ? '/users' : '/batches' },
    { label: 'Live Batches', value: stats.activeBatches, icon: BookOpen, accent: 'text-indigo-600 bg-indigo-50', path: '/batches' },
    { label: 'Scheduled Classes', value: stats.upcomingClasses, icon: Radio, accent: 'text-emerald-600 bg-emerald-50', path: '/live-classes' },
    { label: 'Published Tests', value: stats.publishedTests, icon: FileQuestion, accent: 'text-amber-600 bg-amber-50', path: '/mock-tests' },
    { label: 'Study PDFs', value: stats.totalNotes, icon: FileText, accent: 'text-purple-600 bg-purple-50', path: '/notes' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row with Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="brand" dot>
              <span className="capitalize">{role} Workspace</span>
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Welcome back, {profile?.fullName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor batch engagement, lecture schedules, study materials, and student test performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Radio className="h-3.5 w-3.5 text-emerald-600" />}
            onClick={() => navigate('/live-classes')}
          >
            Schedule Class
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<UploadCloud className="h-3.5 w-3.5 text-indigo-600" />}
            onClick={() => navigate('/notes')}
          >
            Upload PDF
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => navigate('/mock-tests')}
          >
            New Mock Test
          </Button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => navigate(card.path)}
              className="text-left bg-white p-4 rounded-xl border border-slate-200/90 shadow-subtle hover:border-slate-300 hover:shadow-elevated transition-all duration-150 group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2 rounded-lg ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
              <p className="text-2xl font-semibold text-slate-900 tabular-nums">
                {loading ? '—' : card.value}
              </p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{card.label}</p>
            </button>
          );
        })}
      </div>

      {/* Recent Student Test Performance */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Student Test Performance</h3>
              <p className="text-xs text-slate-500">Latest evaluated mock test submissions across batches</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="xs"
            rightIcon={<ArrowRight className="h-3 w-3" />}
            onClick={() => navigate('/mock-tests')}
          >
            All Mock Tests
          </Button>
        </CardHeader>

        {loading ? (
          <SkeletonTableRows rows={4} cols={6} />
        ) : recentSubmissions.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No test submissions yet"
              description="Once students submit published mock tests, their scores, accuracy, and pass status will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Mock Test</th>
                  <th className="px-5 py-3">Attempted</th>
                  <th className="px-5 py-3">Accuracy</th>
                  <th className="px-5 py-3">Marks</th>
                  <th className="px-5 py-3 text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSubmissions.map((sub) => {
                  const correct = sub.total_correct || 0;
                  const incorrect = sub.total_incorrect || 0;
                  const unattempted = sub.total_unattempted || 0;
                  const attempted = correct + incorrect;
                  const totalQ = attempted + unattempted;
                  const score = Number(sub.score || 0);
                  const passing = Number(sub.mock_tests?.passing_marks || 0);
                  const passed = score >= passing;

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-medium text-slate-900 block">
                          {sub.profiles?.full_name || 'Student'}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{sub.profiles?.email}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-medium text-slate-800 block">
                          {sub.mock_tests?.title || 'Mock Test'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {sub.mock_tests?.batches?.name || ''}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-700 tabular-nums">
                        {attempted} / {totalQ}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium tabular-nums">
                        <span className="text-emerald-600">{correct} right</span>
                        <span className="text-slate-300 mx-1.5">·</span>
                        <span className="text-red-600">{incorrect} wrong</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={passed ? 'success' : 'danger'}>
                          <span className="tabular-nums">{score} Marks</span>
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => navigate(`/mock-tests/${sub.test_id}/results`)}
                        >
                          View report →
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Free Tier Guardrail Note */}
      <div className="bg-white border border-slate-200/90 rounded-xl px-4 py-3.5 flex items-start gap-3 shadow-subtle">
        <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 flex-shrink-0 mt-0.5">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-slate-900">Free-Tier Guardrails Active:</span>{' '}
          Live lectures run in Jitsi Stage Mode (muted by default), recordings use unlisted YouTube links, PDFs stream via Cloudflare R2 ($0 egress), and test evaluations execute atomically in PostgreSQL.
        </div>
      </div>
    </div>
  );
};
