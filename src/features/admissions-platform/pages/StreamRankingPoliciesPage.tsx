import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { admissionsPlatformApi } from '../api/admissions-platform.api';
import { extractErrorMessage } from '@/lib/utils';

export function StreamRankingPoliciesPage() {
  const queryClient = useQueryClient();
  const { activeAdmissionType, availableAdmissionTypes } = useAdmissionContext();

  const [admissionTypePublicId, setAdmissionTypePublicId] = React.useState(
    activeAdmissionType?.publicId || '',
  );
  const [policyCode, setPolicyCode] = React.useState('');
  const [name, setName] = React.useState('');
  const [rankingScoreSource, setRankingScoreSource] = React.useState('FINAL_INDEX_MARK');
  const [rankingGrouping, setRankingGrouping] = React.useState('COLLEGE_COURSE_WISE');
  const [applyWeightage, setApplyWeightage] = React.useState(true);
  const [applyAttemptDeduction, setApplyAttemptDeduction] = React.useState(true);

  React.useEffect(() => {
    if (activeAdmissionType?.publicId) {
      setAdmissionTypePublicId(activeAdmissionType.publicId);
    }
  }, [activeAdmissionType?.publicId]);

  const policiesQuery = useQuery({
    queryKey: ['ranking-policies', activeAdmissionType?.publicId],
    queryFn: () =>
      admissionsPlatformApi.listRankingPolicies(activeAdmissionType?.publicId || undefined),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      admissionsPlatformApi.createRankingPolicy({
        admissionTypePublicId,
        policyCode,
        name,
        rankingScoreSource,
        rankingGrouping,
        applyWeightage,
        applyAttemptDeduction,
      }),
    onSuccess: () => {
      toast.success('Draft stream ranking policy created.');
      setPolicyCode('');
      setName('');
      queryClient.invalidateQueries({ queryKey: ['ranking-policies'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const publishMutation = useMutation({
    mutationFn: (publicId: string) => admissionsPlatformApi.publishRankingPolicy(publicId),
    onSuccess: () => {
      toast.success('Stream ranking policy published (immutable).');
      queryClient.invalidateQueries({ queryKey: ['ranking-policies'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stream Ranking Policies (Layer C)"
        description="Configure global ranking/index-generation policy independently per admission stream (UG, PG, B.Ed, PG Department). Level 6 rank lists consume only the published policy for that stream."
        actions={
          activeAdmissionType && (
            <Badge variant="accent">Active Stream: {activeAdmissionType.code}</Badge>
          )
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create Draft Stream Ranking Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <Select
              label="Admission Stream"
              value={admissionTypePublicId}
              onChange={(e) => setAdmissionTypePublicId(e.target.value)}
            >
              <option value="">Select stream...</option>
              {availableAdmissionTypes.map((t) => (
                <option key={t.publicId} value={t.publicId}>
                  {t.code} — {t.name}
                </option>
              ))}
            </Select>
            <Input
              label="Policy Code"
              placeholder="e.g., UG-RANK-POLICY-2026"
              value={policyCode}
              onChange={(e) => setPolicyCode(e.target.value.toUpperCase())}
            />
            <Input
              label="Policy Name"
              placeholder="e.g., UG Merit Ranking Policy"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Select
              label="Ranking Score Source"
              value={rankingScoreSource}
              onChange={(e) => setRankingScoreSource(e.target.value)}
            >
              <option value="FINAL_INDEX_MARK">Final Index Mark (3-Step)</option>
              <option value="BASE_INDEX_MARK">Course Base Index Mark</option>
              <option value="AGGREGATE_PERCENTAGE">Aggregate Percentage</option>
              <option value="CGPA_CONVERTED">CGPA Converted Score</option>
              <option value="ENTRANCE_COMBINED">Entrance + Qualifying Combined</option>
            </Select>
            <Select
              label="Ranking Grouping"
              value={rankingGrouping}
              onChange={(e) => setRankingGrouping(e.target.value)}
            >
              <option value="COLLEGE_COURSE_WISE">College + Course Wise</option>
              <option value="COURSE_WISE">Course Wise</option>
              <option value="DEPARTMENT_WISE">University Department Wise</option>
              <option value="SUBJECT_WISE">Subject Wise</option>
            </Select>
            <div className="flex flex-col justify-end gap-2 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyWeightage}
                  onChange={(e) => setApplyWeightage(e.target.checked)}
                />
                Apply stream weightage/bonus rules
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyAttemptDeduction}
                  onChange={(e) => setApplyAttemptDeduction(e.target.checked)}
                />
                Apply attempt deduction rules
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              disabled={!admissionTypePublicId || !policyCode || !name}
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Save Draft Policy
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Configured Stream Ranking Policies ({(policiesQuery.data || []).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-slate-50 text-xs uppercase text-foreground-muted">
              <tr>
                <th className="px-4 py-3">Policy</th>
                <th className="px-4 py-3">Stream</th>
                <th className="px-4 py-3">Score Source &amp; Grouping</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(policiesQuery.data || []).map((p) => (
                <tr key={p.publicId}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{p.name} (v{p.version})</p>
                    <p className="font-mono text-xs text-foreground-muted">{p.policyCode}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="accent">{p.admissionType?.code}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p>{p.rankingScoreSource.replace(/_/g, ' ')}</p>
                    <p className="text-foreground-muted">{p.rankingGrouping.replace(/_/g, ' ')}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={p.status === 'PUBLISHED' ? 'success' : 'warning'}>
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status !== 'PUBLISHED' && (
                      <Button
                        size="sm"
                        loading={publishMutation.isPending}
                        onClick={() => publishMutation.mutate(p.publicId)}
                      >
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        Publish
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
