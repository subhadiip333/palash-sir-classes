-- Verification test suite for RLS policies
-- Run this in Supabase SQL editor to test that role checks and data isolation work

-- 1. Check Profiles table RLS
SELECT 'Testing Profiles RLS' AS test_name;
SELECT id, email, role, is_active FROM public.profiles LIMIT 5;

-- 2. Verify Anti-Cheat: Direct query to question_options vs RPC
SELECT 'Testing Question Options (Admin view)' AS test_name;
SELECT id, question_id, option_key, option_text, is_correct 
FROM public.question_options 
LIMIT 4;

-- 3. Verify RPC function returns data without `is_correct`
SELECT 'Testing Anti-Cheat RPC Function' AS test_name;
SELECT public.get_test_for_student(
    (SELECT id FROM public.mock_tests LIMIT 1)
);

-- 4. Check Deletion Requests public insert policy
SELECT 'Testing Public Account Deletion Policy' AS test_name;
INSERT INTO public.account_deletion_requests (email)
VALUES ('test-compliance@example.com');

SELECT id, email, status, requested_at 
FROM public.account_deletion_requests 
WHERE email = 'test-compliance@example.com';

-- Cleanup test row
DELETE FROM public.account_deletion_requests 
WHERE email = 'test-compliance@example.com';
