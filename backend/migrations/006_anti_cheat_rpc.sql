-- 1. Anti-Cheat: Fetch test questions and options WITHOUT revealing the answer key
CREATE OR REPLACE FUNCTION public.get_test_for_student(p_test_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_test RECORD;
    v_result JSONB;
BEGIN
    -- Verify test is published and student is enrolled in the batch
    SELECT t.id, t.title, t.description, t.duration_minutes, t.batch_id, t.status
    INTO v_test
    FROM public.mock_tests t
    WHERE t.id = p_test_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test not found';
    END IF;

    IF v_test.status != 'published' AND NOT public.is_teacher() THEN
        RAISE EXCEPTION 'Test is not currently available';
    END IF;

    IF NOT public.is_enrolled_in_batch(v_test.batch_id) THEN
        RAISE EXCEPTION 'Access denied. You are not enrolled in this batch.';
    END IF;

    -- Aggregate questions and options, explicitly stripping `is_correct`
    SELECT jsonb_build_object(
        'test_id', v_test.id,
        'title', v_test.title,
        'description', v_test.description,
        'duration_minutes', v_test.duration_minutes,
        'questions', COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', q.id,
                    'question_order', q.question_order,
                    'question_text', q.question_text,
                    'image_url', q.image_url,
                    'marks', q.marks,
                    'negative_marks', q.negative_marks,
                    'options', (
                        SELECT jsonb_agg(
                            jsonb_build_object(
                                'id', o.id,
                                'option_key', o.option_key,
                                'option_text', o.option_text
                                -- 'is_correct' is strictly excluded
                            ) ORDER BY o.option_key ASC
                        )
                        FROM public.question_options o
                        WHERE o.question_id = q.id
                    )
                ) ORDER BY q.question_order ASC
            ), '[]'::jsonb
        )
    ) INTO v_result
    FROM public.questions q
    WHERE q.test_id = p_test_id;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Post-Submission Review: View answers and score AFTER submission
CREATE OR REPLACE FUNCTION public.get_submission_results(p_submission_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_sub RECORD;
    v_result JSONB;
BEGIN
    SELECT s.id, s.test_id, s.student_id, s.status, s.score, 
           s.total_correct, s.total_incorrect, s.total_unattempted,
           t.title AS test_title
    INTO v_sub
    FROM public.test_submissions s
    JOIN public.mock_tests t ON t.id = s.test_id
    WHERE s.id = p_submission_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Submission not found';
    END IF;

    IF v_sub.student_id != auth.uid() AND NOT public.is_teacher() THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    IF v_sub.status = 'in_progress' THEN
        RAISE EXCEPTION 'Test is still in progress. Submit first to view answers.';
    END IF;

    -- Fetch question breakdown with correct keys and user selections
    SELECT jsonb_build_object(
        'submission_id', v_sub.id,
        'test_title', v_sub.test_title,
        'score', v_sub.score,
        'total_correct', v_sub.total_correct,
        'total_incorrect', v_sub.total_incorrect,
        'total_unattempted', v_sub.total_unattempted,
        'answers', COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'question_id', q.id,
                    'question_text', q.question_text,
                    'marks', q.marks,
                    'negative_marks', q.negative_marks,
                    'selected_option_id', sa.selected_option_id,
                    'is_correct', sa.is_correct,
                    'awarded_marks', sa.awarded_marks,
                    'correct_option_id', (
                        SELECT id FROM public.question_options 
                        WHERE question_id = q.id AND is_correct = TRUE 
                        LIMIT 1
                    ),
                    'options', (
                        SELECT jsonb_agg(
                            jsonb_build_object(
                                'id', o.id,
                                'option_key', o.option_key,
                                'option_text', o.option_text,
                                'is_correct', o.is_correct
                            ) ORDER BY o.option_key ASC
                        )
                        FROM public.question_options o
                        WHERE o.question_id = q.id
                    )
                ) ORDER BY q.question_order ASC
            ), '[]'::jsonb
        )
    ) INTO v_result
    FROM public.questions q
    LEFT JOIN public.submission_answers sa 
        ON sa.question_id = q.id AND sa.submission_id = v_sub.id
    WHERE q.test_id = v_sub.test_id;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
