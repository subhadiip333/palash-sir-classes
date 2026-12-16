-- Script to promote an existing user to Admin or Teacher role
-- Usage in Supabase SQL Editor:
-- Replace 'admin@example.com' with the email of the registered user

DO $$
DECLARE
    v_user_email TEXT := 'admin@palashclasses.com';
    v_role user_role := 'admin'; -- 'admin' or 'teacher'
BEGIN
    UPDATE public.profiles
    SET role = v_role
    WHERE email = v_user_email;

    IF FOUND THEN
        RAISE NOTICE 'User % successfully updated to % role and JWT metadata synced.', v_user_email, v_role;
    ELSE
        RAISE WARNING 'User with email % was not found. Please sign up the user in Auth first.', v_user_email;
    END IF;
END $$;
