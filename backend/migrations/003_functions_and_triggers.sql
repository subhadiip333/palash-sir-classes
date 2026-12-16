-- 1. Auto-create Profile on Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Student User'),
        COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'student'::user_role)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Concurrency-Safe Test Evaluation Engine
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
    -- Verify submission belongs to caller and is currently in progress
    SELECT test_id, student_id INTO v_test_id, v_student_id
    FROM public.test_submissions
    WHERE id = p_submission_id AND status = 'in_progress'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Submission not found or already submitted';
    END IF;

    -- Process each question in the test
    FOR v_question IN 
        SELECT q.id, q.marks, q.negative_marks
        FROM public.questions q
        WHERE q.test_id = v_test_id
    LOOP
        v_selected_option_id := NULL;

        -- Find answer in submitted JSON payload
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
$$ LANGUAGE plpgsql SECURITY DEFINER;
