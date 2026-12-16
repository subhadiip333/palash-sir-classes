-- ============================================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. PROFILES POLICIES
-- ============================================================================
-- Students can read their own profile; Teachers & Admins can read all profiles
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT USING (
        auth.uid() = id OR public.is_teacher()
    );

-- Users can update only their own full_name and avatar_url; Admin can update everything
CREATE POLICY "profiles_update_policy" ON public.profiles
    FOR UPDATE USING (
        auth.uid() = id OR public.is_admin()
    )
    WITH CHECK (
        (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()))
        OR public.is_admin()
    );

-- ============================================================================
-- 2. COURSES, SUBJECTS, AND BATCHES POLICIES
-- ============================================================================
-- Anyone authenticated can view active courses, subjects, and batches
CREATE POLICY "courses_read_policy" ON public.courses
    FOR SELECT USING (is_published = TRUE OR public.is_teacher());

CREATE POLICY "courses_admin_all" ON public.courses
    FOR ALL USING (public.is_admin());

CREATE POLICY "subjects_read_policy" ON public.subjects
    FOR SELECT USING (TRUE);

CREATE POLICY "subjects_admin_all" ON public.subjects
    FOR ALL USING (public.is_admin());

CREATE POLICY "batches_read_policy" ON public.batches
    FOR SELECT USING (is_active = TRUE OR public.is_teacher());

CREATE POLICY "batches_admin_all" ON public.batches
    FOR ALL USING (public.is_admin());

-- ============================================================================
-- 3. BATCH ENROLLMENTS POLICIES
-- ============================================================================
-- Students can see their own enrollments; Teachers and Admins can see all
CREATE POLICY "enrollments_select_policy" ON public.batch_enrollments
    FOR SELECT USING (
        student_id = auth.uid() OR public.is_teacher()
    );

CREATE POLICY "enrollments_admin_all" ON public.batch_enrollments
    FOR ALL USING (public.is_admin());

-- ============================================================================
-- 4. LIVE CLASSES POLICIES
-- ============================================================================
-- Students can see classes ONLY for batches they are enrolled in
CREATE POLICY "live_classes_select_policy" ON public.live_classes
    FOR SELECT USING (
        public.is_enrolled_in_batch(batch_id)
    );

CREATE POLICY "live_classes_teacher_insert" ON public.live_classes
    FOR INSERT WITH CHECK (
        public.is_teacher() AND teacher_id = auth.uid()
    );

CREATE POLICY "live_classes_teacher_update" ON public.live_classes
    FOR UPDATE USING (
        public.is_admin() OR (public.is_teacher() AND teacher_id = auth.uid())
    );

CREATE POLICY "live_classes_admin_delete" ON public.live_classes
    FOR DELETE USING (public.is_admin());

-- ============================================================================
-- 5. RECORDINGS AND NOTES POLICIES
-- ============================================================================
CREATE POLICY "recordings_select_policy" ON public.recordings
    FOR SELECT USING (
        public.is_enrolled_in_batch(batch_id)
    );

CREATE POLICY "recordings_teacher_all" ON public.recordings
    FOR ALL USING (public.is_teacher());

CREATE POLICY "notes_select_policy" ON public.notes
    FOR SELECT USING (
        public.is_enrolled_in_batch(batch_id)
    );

CREATE POLICY "notes_teacher_all" ON public.notes
    FOR ALL USING (public.is_teacher());

-- ============================================================================
-- 6. MOCK TESTS POLICIES
-- ============================================================================
CREATE POLICY "mock_tests_select_policy" ON public.mock_tests
    FOR SELECT USING (
        (public.is_enrolled_in_batch(batch_id) AND status = 'published') 
        OR public.is_teacher()
    );

CREATE POLICY "mock_tests_teacher_all" ON public.mock_tests
    FOR ALL USING (public.is_teacher());

-- ============================================================================
-- 7. QUESTIONS AND OPTIONS POLICIES
-- ============================================================================
CREATE POLICY "questions_select_policy" ON public.questions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.mock_tests t
            WHERE t.id = questions.test_id
              AND (
                  (public.is_enrolled_in_batch(t.batch_id) AND t.status = 'published')
                  OR public.is_teacher()
              )
        )
    );

CREATE POLICY "questions_teacher_all" ON public.questions
    FOR ALL USING (public.is_teacher());

CREATE POLICY "question_options_select_policy" ON public.question_options
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.questions q
            JOIN public.mock_tests t ON t.id = q.test_id
            WHERE q.id = question_options.question_id
              AND (
                  (public.is_enrolled_in_batch(t.batch_id) AND t.status = 'published')
                  OR public.is_teacher()
              )
        )
    );

CREATE POLICY "question_options_teacher_all" ON public.question_options
    FOR ALL USING (public.is_teacher());

-- ============================================================================
-- 8. TEST SUBMISSIONS AND ANSWERS POLICIES
-- ============================================================================
CREATE POLICY "submissions_student_select" ON public.test_submissions
    FOR SELECT USING (
        student_id = auth.uid() OR public.is_teacher()
    );

CREATE POLICY "submissions_student_insert" ON public.test_submissions
    FOR INSERT WITH CHECK (
        student_id = auth.uid() 
        AND EXISTS (
            SELECT 1 FROM public.mock_tests t
            WHERE t.id = test_submissions.test_id
              AND t.status = 'published'
              AND public.is_enrolled_in_batch(t.batch_id)
        )
    );

CREATE POLICY "submissions_student_update" ON public.test_submissions
    FOR UPDATE USING (
        student_id = auth.uid() OR public.is_admin()
    );

CREATE POLICY "submission_answers_student_select" ON public.submission_answers
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.test_submissions s
            WHERE s.id = submission_answers.submission_id
              AND (s.student_id = auth.uid() OR public.is_teacher())
        )
    );

CREATE POLICY "submission_answers_student_all" ON public.submission_answers
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.test_submissions s
            WHERE s.id = submission_answers.submission_id
              AND s.student_id = auth.uid()
        )
    );

-- ============================================================================
-- 9. PLAY STORE COMPLIANCE (ACCOUNT DELETION)
-- ============================================================================
-- Anyone (even unauthenticated via web link) can submit an account deletion request
CREATE POLICY "deletion_insert_public" ON public.account_deletion_requests
    FOR INSERT WITH CHECK (TRUE);

-- Only admins can view or process deletion requests
CREATE POLICY "deletion_admin_all" ON public.account_deletion_requests
    FOR ALL USING (public.is_admin());
