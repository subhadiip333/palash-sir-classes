import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SkeletonTableRows,
  useToast,
} from '../components/ui';
import { CheckCircle, ShieldAlert } from 'lucide-react';

interface DeletionRequest {
  id: string;
  email: string;
  user_id: string | null;
  status: string;
  requested_at: string;
  completed_at: string | null;
}

export const DeletionRequestsPage: React.FC = () => {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<DeletionRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('account_deletion_requests')
        .select('*')
        .order('requested_at', { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      console.error('Error fetching deletion requests:', err);
      showToast('Failed to load deletion requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  const markCompleted = async (id: string) => {
    try {
      const { error } = await supabase
        .from('account_deletion_requests')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;
      showToast('Deletion request marked as processed', 'success');
      loadRequests();
    } catch (err: any) {
      showToast('Failed to update status: ' + err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Google Play Data Safety & Deletion Compliance"
        description="Track account and data deletion requests submitted via the mobile app or public web form."
      />

      <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
        <ShieldAlert className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Google Play Policy Requirement:</span> Developers must provide both an in-app option and a public web link where users can request deletion of their account and associated data.
        </div>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonTableRows rows={4} cols={4} />
        ) : requests.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<CheckCircle className="h-5 w-5 text-emerald-600" />}
              title="No pending deletion requests"
              description="All compliance requests have been processed."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Requester Email</th>
                  <th className="px-5 py-3">Request Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-medium text-slate-900">
                      {req.email}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                      {new Date(req.requested_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={req.status === 'completed' ? 'success' : 'warning'} dot>
                        <span className="capitalize">{req.status}</span>
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {req.status !== 'completed' && (
                        <Button size="xs" onClick={() => markCompleted(req.id)}>
                          Mark Processed
                        </Button>
                      )}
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
