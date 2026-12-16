-- Indexes for batch enrollments lookup
CREATE INDEX idx_enrollments_student ON public.batch_enrollments(student_id) WHERE is_active = TRUE;
CREATE INDEX idx_enrollments_batch ON public.batch_enrollments(batch_id) WHERE is_active = TRUE;

-- Indexes for active live classes
CREATE INDEX idx_live_classes_batch ON public.live_classes(batch_id, is_live) WHERE is_ended = FALSE;

-- Indexes for recordings & notes by batch and subject
CREATE INDEX idx_recordings_batch_subject ON public.recordings(batch_id, subject_id);
CREATE INDEX idx_notes_batch_subject ON public.notes(batch_id, subject_id);

-- Indexes for mock tests & questions
CREATE INDEX idx_mock_tests_batch ON public.mock_tests(batch_id, status);
CREATE INDEX idx_questions_test ON public.questions(test_id, question_order);
CREATE INDEX idx_options_question ON public.question_options(question_id);

-- Indexes for test submissions & evaluation
CREATE INDEX idx_submissions_test_student ON public.test_submissions(test_id, student_id);
CREATE INDEX idx_submission_answers_sub_q ON public.submission_answers(submission_id, question_id);
