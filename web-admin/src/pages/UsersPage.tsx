import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SkeletonTableRows,
  useToast,
} from '../components/ui';
import { Users, Search } from 'lucide-react';
import { UserRole } from '../types/database.types';

interface ProfileItem {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export const UsersPage: React.FC = () => {
  const { showToast } = useToast();
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, is_active, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProfiles((data as any) || []);
    } catch (err) {
      console.error('Error fetching users:', err);
      showToast('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: UserRole) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;
      showToast(`Role updated to ${newRole}`, 'success');
      loadProfiles();
    } catch (err: any) {
      showToast('Failed to update user role: ' + err.message, 'error');
    }
  };

  const handleToggleActive = async (userId: string, currentActive: boolean) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: !currentActive })
        .eq('id', userId);

      if (error) throw error;
      showToast(currentActive ? 'Account suspended' : 'Account reactivated', 'info');
      loadProfiles();
    } catch (err: any) {
      showToast('Failed to update user status: ' + err.message, 'error');
    }
  };

  const filtered = profiles.filter(
    (p) =>
      p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Directory & Role Administration"
        description="Promote registered accounts to Teacher or Admin, or suspend access when required."
        actions={
          <div className="w-full sm:w-64">
            <Input
              placeholder="Search email or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-3.5 w-3.5" />}
            />
          </div>
        }
      />

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonTableRows rows={5} cols={5} />
        ) : filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No users found"
              description="Try adjusting your search query."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Assigned Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Joined On</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-slate-900 block">{item.full_name}</span>
                      <span className="text-xs text-slate-400 font-mono">{item.email}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={item.role}
                        onChange={(e) => handleUpdateRole(item.id, e.target.value as UserRole)}
                        className="h-8 text-xs font-medium px-2.5 border border-slate-200 rounded-lg bg-white text-slate-700 capitalize focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={item.is_active ? 'success' : 'danger'} dot>
                        {item.is_active ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="xs"
                        variant={item.is_active ? 'outline' : 'success'}
                        onClick={() => handleToggleActive(item.id, item.is_active)}
                      >
                        {item.is_active ? 'Suspend' : 'Reactivate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
