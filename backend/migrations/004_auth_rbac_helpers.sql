-- 1. Sync Profile Role changes directly into auth.users app_metadata
-- This embeds the role directly inside the user's JWT token for 0ms lookup overhead in RLS
CREATE OR REPLACE FUNCTION public.sync_user_role_to_jwt()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE auth.users
    SET raw_app_meta_data = 
        COALESCE(raw_app_meta_data, '{}'::jsonb) || 
        jsonb_build_object('role', NEW.role::text)
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_profile_role_updated
    AFTER INSERT OR UPDATE OF role ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.sync_user_role_to_jwt();

-- 2. Fast In-Memory Role Checking Functions (reads from JWT claims first)
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS TEXT AS $$
BEGIN
    -- Fast path: Read directly from JWT claims
    IF auth.jwt() -> 'app_metadata' ? 'role' THEN
        RETURN auth.jwt() -> 'app_metadata' ->> 'role';
    END IF;

    -- Fallback: Query profiles table if JWT claim is missing
    RETURN (
        SELECT role::text FROM public.profiles 
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (public.get_auth_role() = 'admin');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (public.get_auth_role() IN ('teacher', 'admin'));
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 3. Batch Enrollment Verification Helper
CREATE OR REPLACE FUNCTION public.is_enrolled_in_batch(p_batch_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    -- Admins and Teachers bypass enrollment checks
    IF public.is_teacher() THEN
        RETURN TRUE;
    END IF;

    RETURN EXISTS (
        SELECT 1 
        FROM public.batch_enrollments 
        WHERE batch_id = p_batch_id 
          AND student_id = auth.uid() 
          AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
