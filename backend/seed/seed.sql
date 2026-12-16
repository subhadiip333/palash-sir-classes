DO $$
DECLARE
    v_course_id UUID;
    v_batch_id UUID;
    v_subject_id UUID;
    v_test_id UUID;
    v_q1_id UUID;
BEGIN
    INSERT INTO public.courses (title, description, is_published)
    VALUES ('Physics Foundation 2026', 'Comprehensive mechanics and electrodynamics', true)
    RETURNING id INTO v_course_id;

    INSERT INTO public.batches (course_id, name, start_date)
    VALUES (v_course_id, 'Morning Batch Alpha', CURRENT_DATE)
    RETURNING id INTO v_batch_id;

    INSERT INTO public.subjects (course_id, name)
    VALUES (v_course_id, 'Classical Mechanics')
    RETURNING id INTO v_subject_id;

    INSERT INTO public.mock_tests (batch_id, title, duration_minutes, total_marks, passing_marks, starts_at, ends_at, status)
    VALUES (v_batch_id, 'Unit Test 1: Kinematics', 30, 4.0, 2.0, NOW(), NOW() + INTERVAL '7 days', 'published')
    RETURNING id INTO v_test_id;

    INSERT INTO public.questions (test_id, question_order, question_text, marks, negative_marks)
    VALUES (v_test_id, 1, 'What is the acceleration due to gravity on the Earth surface?', 4.0, 1.0)
    RETURNING id INTO v_q1_id;

    INSERT INTO public.question_options (question_id, option_key, option_text, is_correct) VALUES
    (v_q1_id, 'A', '9.8 m/s^2', true),
    (v_q1_id, 'B', '8.9 m/s^2', false),
    (v_q1_id, 'C', '11.2 m/s^2', false),
    (v_q1_id, 'D', '0 m/s^2', false);
END $$;
