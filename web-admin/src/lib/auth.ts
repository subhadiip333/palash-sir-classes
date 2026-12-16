import { User } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';
import { UserRole } from '../types/database.types';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
  isActive: boolean;
}

/**
 * Extracts user role directly from JWT app_metadata for 0ms authorization check.
 */
export function extractRoleFromToken(user: User | null): UserRole {
  if (!user) return 'student';
  const role = user.app_metadata?.role as UserRole | undefined;
  return role || 'student';
}

/**
 * Fetches the active session profile from database.
 */
export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, role, is_active')
    .eq('id', user.id)
    .single();

  if (error || !data) {
    console.error('Error fetching user profile:', error);
    return null;
  }

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    avatarUrl: data.avatar_url,
    role: data.role as UserRole,
    isActive: data.is_active,
  };
}

/**
 * Global sign-out function.
 */
export async function signOutUser(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('Sign-out error:', error);
  }
}
