import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Input,
  PageHeader,
  SkeletonCardGrid,
  Textarea,
  useToast,
} from '../components/ui';
import { Trash2, CheckCircle2, FileQuestion, BarChart3 } from 'lucide-react';

interface QuestionItem {
  id: string;
  question_order: number;
  question_text: string;
  marks: number;
  negative_marks: number;
  options: {
    id: string;
    option_key: string;
    option_text: string;
    is_correct: boolean;
  }[];
}

export const TestEditorPage: React.FC = () => {
  const { id: testId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [testTitle, setTestTitle] = useState('');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New Question Form State
  const [questionText, setQuestionText] = useState('');
  const [marks, setMarks] = useState(4.0);
  const [negativeMarks, setNegativeMarks] = useState(1.0);
  const [options, setOptions] = useState([
    { key: 'A', text: '', isCorrect: true },
    { key: 'B', text: '', isCorrect: false },
    { key: 'C', text: '', isCorrect: false },
    { key: 'D', text: '', isCorrect: false },
  ]);

  // Confirm delete
  const [deleteQuestionId, setDeleteQuestionId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (testId) {
      loadTestDetails();
    }
  }, [testId]);

  const loadTestDetails = async () => {
    setLoading(true);
    try {
      const { data: testData, error: testErr } = await supabase
        .from('mock_tests')
        .select('title')
        .eq('id', testId!)
        .single();

      if (testErr) throw testErr;
      setTestTitle(testData.title);

      const { data: qData, error: qErr } = await supabase
        .from('questions')
        .select(`
          id,
          question_order,
          question_text,
          marks,
          negative_marks,
          question_options (
            id,
            option_key,
            option_text,
            is_correct
          )
        `)
        .eq('test_id', testId!)
        .order('question_order', { ascending: true });

      if (qErr) throw qErr;

      const formatted: QuestionItem[] = (qData || []).map((q: any) => ({
        id: q.id,
        question_order: q.question_order,
        question_text: q.question_text,
        marks: q.marks,
        negative_marks: q.negative_marks,
        options: (q.question_options || []).sort((a: any, b: any) =>
          a.option_key.localeCompare(b.option_key)
        ),
      }));

      setQuestions(formatted);
    } catch (err: any) {
      console.error('Error loading questions:', err);
      showToast('Failed to load questions', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOptionTextChange = (index: number, text: string) => {
    const updated = [...options];
    updated[index].text = text;
    setOptions(updated);
  };

  const handleSetCorrectOption = (index: number) => {
    const updated = options.map((opt, i) => ({
      ...opt,
      isCorrect: i === index,
    }));
    setOptions(updated);
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testId || !questionText) return;

    for (const opt of options) {
      if (!opt.text.trim()) {
        showToast(`Please enter text for Option ${opt.key}`, 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const nextOrder = questions.length + 1;

      const { data: qData, error: qErr } = await supabase
        .from('questions')
        .insert([
          {
            test_id: testId,
            question_order: nextOrder,
            question_text: questionText.trim(),
            marks,
            negative_marks: negativeMarks,
          },
        ])
        .select('id')
        .single();

      if (qErr) throw qErr;

      const optionInserts = options.map((opt) => ({
        question_id: qData.id,
        option_key: opt.key,
        option_text: opt.text.trim(),
        is_correct: opt.isCorrect,
      }));

      const { error: optErr } = await supabase.from('question_options').insert(optionInserts);
      if (optErr) throw optErr;

      const updatedTotalMarks =
        questions.reduce((acc, q) => acc + Number(q.marks || 0), 0) + Number(marks || 0);
      await supabase
        .from('mock_tests')
        .update({ total_marks: updatedTotalMarks })
        .eq('id', testId);

      showToast(`Question #${nextOrder} added`, 'success');
      setQuestionText('');
      setOptions([
        { key: 'A', text: '', isCorrect: true },
        { key: 'B', text: '', isCorrect: false },
        { key: 'C', text: '', isCorrect: false },
        { key: 'D', text: '', isCorrect: false },
      ]);

      loadTestDetails();
    } catch (err: any) {
      showToast('Error adding question: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteQuestion = async () => {
    if (!deleteQuestionId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('questions').delete().eq('id', deleteQuestionId);
      if (error) throw error;

      if (testId) {
        const remainingMarks = questions
          .filter((q) => q.id !== deleteQuestionId)
          .reduce((acc, q) => acc + Number(q.marks || 0), 0);
        await supabase
          .from('mock_tests')
          .update({ total_marks: remainingMarks })
          .eq('id', testId);
      }

      showToast('Question removed', 'info');
      setDeleteQuestionId(null);
      loadTestDetails();
    } catch (err: any) {
      showToast('Error deleting question: ' + err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totalPaperMarks = questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Question Authoring Studio"
        description={
          <>
            Editing <span className="font-semibold text-slate-800">{testTitle || '...'}</span> ·{' '}
            <span className="tabular-nums">{questions.length} questions</span> ·{' '}
            <span className="tabular-nums">{totalPaperMarks} total marks</span>
          </>
        }
        onBack={() => navigate('/mock-tests')}
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<BarChart3 className="h-3.5 w-3.5 text-emerald-600" />}
            onClick={() => navigate(`/mock-tests/${testId}/results`)}
          >
            View Student Results
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Creation Form */}
        <Card className="lg:col-span-5 lg:sticky lg:top-6">
          <CardHeader>
            <h3 className="text-sm font-semibold text-slate-900">Add New Question</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select the letter badge to mark the correct answer key.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddQuestion} className="space-y-4">
              <Textarea
                label="Question Text"
                required
                rows={3}
                placeholder="Type question stem..."
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Marks (+)"
                  type="number"
                  required
                  step="0.5"
                  value={marks}
                  onChange={(e) => setMarks(parseFloat(e.target.value) || 0)}
                />
                <Input
                  label="Negative (-)"
                  type="number"
                  required
                  step="0.5"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(parseFloat(e.target.value) || 0)}
                />
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-700">
                  Options & Correct Answer Key <span className="text-red-500">*</span>
                </label>
                {options.map((opt, idx) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetCorrectOption(idx)}
                      title={opt.isCorrect ? 'Correct Answer' : 'Click to mark correct'}
                      className={`h-9 w-9 rounded-lg flex items-center justify-center font-semibold text-xs border transition-all duration-150 flex-shrink-0 ${
                        opt.isCorrect
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-subtle'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {opt.key}
                    </button>
                    <input
                      type="text"
                      required
                      placeholder={`Option ${opt.key} text`}
                      value={opt.text}
                      onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                      className="flex-1 h-9 px-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                    />
                  </div>
                ))}
              </div>

              <Button type="submit" isLoading={saving} className="w-full" size="md">
                Add Question to Paper
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Added Questions Preview List */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">
              Exam Questions ({questions.length})
            </h3>
          </div>

          {loading ? (
            <SkeletonCardGrid count={2} />
          ) : questions.length === 0 ? (
            <EmptyState
              icon={<FileQuestion className="h-5 w-5" />}
              title="No questions added yet"
              description="Use the question builder on the left to add multiple-choice questions to this exam."
            />
          ) : (
            questions.map((q) => (
              <Card key={q.id} className="group">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="h-6 w-6 rounded-md bg-slate-900 text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                        {q.question_order}
                      </span>
                      <Badge variant="neutral">
                        <span className="tabular-nums">+{q.marks} / -{q.negative_marks} marks</span>
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteQuestionId(q.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Question"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-sm font-medium text-slate-900 mt-3 whitespace-pre-wrap leading-relaxed">
                    {q.question_text}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
                    {q.options.map((opt) => (
                      <div
                        key={opt.id}
                        className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2.5 ${
                          opt.is_correct
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900 font-medium'
                            : 'bg-slate-50/70 border-slate-200/80 text-slate-700'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 rounded flex items-center justify-center font-semibold text-[11px] flex-shrink-0 ${
                            opt.is_correct ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {opt.option_key}
                        </span>
                        <span className="flex-1 truncate">{opt.option_text}</span>
                        {opt.is_correct && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteQuestionId}
        onClose={() => setDeleteQuestionId(null)}
        onConfirm={confirmDeleteQuestion}
        isLoading={deleting}
        title="Delete Question"
        description="Remove this question from the mock test? Total test marks will be recalculated automatically."
      />
    </div>
  );
};
