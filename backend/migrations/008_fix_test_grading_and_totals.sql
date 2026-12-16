-- Fix PL/pgSQL unassigned record bug in submit_and_grade_test,
-- harden search_path on RPCs, and auto-sync mock_tests.total_marks.

-- 1. Concurrency-Safe Test Evaluation Engine (Fixed)
CREATE OR REPLACE FUNCTION public.submit_and_grade_test(
    p_submission_id UUID,
    p_answers JSONB -- Array of objects: [{"question_id": "...", "selected_option_id": "..."}]
)
RETURNS JSONB AS $$
DECLARE
    v_test_id UUID;
    v_student_id UUID;
    v_total_marks NUMERIC(6, 2) := 0;
    v_correct_count INTEGER := 0;
    v_incorrect_count INTEGER := 0;
    v_unattempted_count INTEGER := 0;
    v_selected_option_id UUID;
    v_question RECORD;
    v_is_correct BOOLEAN;
    v_awarded NUMERIC(4, 2);
BEGIN
    -- Verify submission exists and is currently in progress
    SELECT test_id, student_id INTO v_test_id, v_student_id
    FROM public.test_submissions
    WHERE id = p_submission_id AND status = 'in_progress'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Submission not found or already submitted';
    END IF;

    -- Verify caller owns this submission (when invoked via authenticated API)
    IF auth.uid() IS NOT NULL AND v_student_id != auth.uid() AND NOT public.is_teacher() THEN
        RAISE EXCEPTION 'Access denied for this test submission';
    END IF;

    -- Process each question in the test
    FOR v_question IN 
        SELECT q.id, q.marks, q.negative_marks
        FROM public.questions q
        WHERE q.test_id = v_test_id
    LOOP
        v_selected_option_id := NULL;

        -- Find selected option in submitted JSON payload (safe if missing)
        SELECT x.selected_option_id INTO v_selected_option_id
        FROM jsonb_to_recordset(COALESCE(p_answers, '[]'::jsonb)) AS x(question_id UUID, selected_option_id UUID)
        WHERE x.question_id = v_question.id
        LIMIT 1;

        IF v_selected_option_id IS NULL THEN
            -- Unattempted
            v_unattempted_count := v_unattempted_count + 1;
            INSERT INTO public.submission_answers (submission_id, question_id, selected_option_id, is_correct, awarded_marks)
            VALUES (p_submission_id, v_question.id, NULL, NULL, 0)
            ON CONFLICT (submission_id, question_id) DO UPDATE SET
                selected_option_id = NULL,
                is_correct = NULL,
                awarded_marks = 0,
                answered_at = TIMEZONE('utc'::text, NOW());
        ELSE
            -- Check if option is correct
            SELECT is_correct INTO v_is_correct
            FROM public.question_options
            WHERE id = v_selected_option_id AND question_id = v_question.id;

            IF v_is_correct IS TRUE THEN
                v_correct_count := v_correct_count + 1;
                v_awarded := v_question.marks;
                v_total_marks := v_total_marks + v_awarded;
            ELSE
                v_is_correct := FALSE;
                v_incorrect_count := v_incorrect_count + 1;
                v_awarded := -1 * v_question.negative_marks;
                v_total_marks := v_total_marks + v_awarded;
            END IF;

            INSERT INTO public.submission_answers (submission_id, question_id, selected_option_id, is_correct, awarded_marks)
            VALUES (p_submission_id, v_question.id, v_selected_option_id, v_is_correct, v_awarded)
            ON CONFLICT (submission_id, question_id) DO UPDATE SET
                selected_option_id = EXCLUDED.selected_option_id,
                is_correct = EXCLUDED.is_correct,
                awarded_marks = EXCLUDED.awarded_marks,
                answered_at = TIMEZONE('utc'::text, NOW());
        END IF;
    END LOOP;

    -- Finalize the submission record
    UPDATE public.test_submissions
    SET 
        submitted_at = TIMEZONE('utc'::text, NOW()),
        status = 'submitted',
        score = v_total_marks,
        total_correct = v_correct_count,
        total_incorrect = v_incorrect_count,
        total_unattempted = v_unattempted_count
    WHERE id = p_submission_id;

    RETURN jsonb_build_object(
        'submission_id', p_submission_id,
        'score', v_total_marks,
        'total_correct', v_correct_count,
        'total_incorrect', v_incorrect_count,
        'total_unattempted', v_unattempted_count
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

-- 2. Keep mock_tests.total_marks synced automatically when questions change
CREATE OR REPLACE FUNCTION public.sync_mock_test_total_marks()
RETURNS TRIGGER AS $$
DECLARE
    v_test_id UUID;
BEGIN
    v_test_id := COALESCE(NEW.test_id, OLD.test_id);
    UPDATE public.mock_tests
    SET total_marks = COALESCE((
        SELECT SUM(marks) FROM public.questions WHERE test_id = v_test_id
    ), 0)
    WHERE id = v_test_id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS on_questions_changed_sync_marks ON public.questions;
CREATE TRIGGER on_questions_changed_sync_marks
    AFTER INSERT OR UPDATE OR DELETE ON public.questions
    FOR EACH ROW EXECUTE FUNCTION public.sync_mock_test_total_marks();

-- Backfill existing mock_tests.total_marks
UPDATE public.mock_tests t
SET total_marks = COALESCE((
    SELECT SUM(q.marks) FROM public.questions q WHERE q.test_id = t.id
), 0);
