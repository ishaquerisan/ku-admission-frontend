import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import {
  reservationSeatMatrixApi,
  SimulationOutput,
} from '../api/reservation-seat-matrix.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const ROUNDING_METHODS = [
  { value: 'UNCONFIGURED', label: 'UNCONFIGURED (Blocks publication on fractions)' },
  { value: 'LARGEST_REMAINDER', label: 'LARGEST_REMAINDER (Hamilton method)' },
  { value: 'FIXED_PRIORITY_REMAINDER', label: 'FIXED_PRIORITY_REMAINDER (Priority order)' },
  { value: 'HALF_UP', label: 'HALF_UP (Standard 0.5 up)' },
  { value: 'FLOOR', label: 'FLOOR (Truncate down)' },
  { value: 'CEILING', label: 'CEILING (Round up)' },
  { value: 'MANUAL_APPROVAL_REQUIRED', label: 'MANUAL_APPROVAL_REQUIRED' },
];

export function ReservationPoliciesPage() {
  const { activeAdmissionType } = useAdmissionContext();
  const queryClient = useQueryClient();
  const streamCode = activeAdmissionType?.code ?? 'UG';

  const [selectedVersionId, setSelectedVersionId] = React.useState<string>('');
  const [simIntake, setSimIntake] = React.useState<number>(53);
  const [simOutput, setSimOutput] = React.useState<SimulationOutput | null>(null);
  const [manualSimCounts, setManualSimCounts] = React.useState<Record<number, number>>({});
  const [newSetCode, setNewSetCode] = React.useState('');
  const [newSetName, setNewSetName] = React.useState('');

  const policySetsQuery = useQuery({
    queryKey: ['reservation-policy-sets', activeAdmissionType?.publicId],
    queryFn: reservationSeatMatrixApi.listPolicySets,
  });

  const versionDetailQuery = useQuery({
    queryKey: ['reservation-policy-version', selectedVersionId],
    queryFn: () => reservationSeatMatrixApi.getPolicyVersion(selectedVersionId),
    enabled: Boolean(selectedVersionId),
  });

  const createSetMutation = useMutation({
    mutationFn: () =>
      reservationSeatMatrixApi.createPolicySet({
        code: newSetCode,
        name: newSetName,
      }),
    onSuccess: () => {
      toast.success(`Reservation policy set created for ${streamCode}.`);
      setNewSetCode('');
      setNewSetName('');
      queryClient.invalidateQueries({ queryKey: ['reservation-policy-sets'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const updateRoundingMutation = useMutation({
    mutationFn: (roundingMethod: string) =>
      reservationSeatMatrixApi.updatePolicyVersion(selectedVersionId, { roundingMethod }),
    onSuccess: () => {
      toast.success('Rounding policy updated.');
      queryClient.invalidateQueries({ queryKey: ['reservation-policy-version', selectedVersionId] });
      queryClient.invalidateQueries({ queryKey: ['reservation-policy-sets'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const simulateMutation = useMutation({
    mutationFn: () => reservationSeatMatrixApi.simulatePolicyVersion(selectedVersionId, simIntake),
    onSuccess: (res) => {
      setSimOutput(res);
      const initialManual: Record<number, number> = {};
      res.details.forEach((row, idx) => {
        initialManual[idx] = row.allocatedSeatCount;
      });
      setManualSimCounts(initialManual);
      if (res.hasUnresolvedFractions) {
        toast.warning('Fractional seats detected — review suggested counts or enter manual seats below.');
      } else {
        toast.success('Simulation calculated cleanly.');
      }
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const applySuggestedToSimulator = () => {
    if (!simOutput) return;
    const next: Record<number, number> = {};
    simOutput.details.forEach((row, idx) => {
      next[idx] = row.suggestedSeatCount;
    });
    setManualSimCounts(next);
    toast.success('Applied suggested integer seat counts (Largest Remainder). You can fine-tune any row manually.');
  };

  const manualSimRegularTotal = simOutput
    ? simOutput.details.reduce(
        (sum, row, idx) =>
          row.seatType === 'REGULAR' ? sum + (manualSimCounts[idx] ?? row.allocatedSeatCount) : sum,
        0,
      )
    : 0;
  const manualSimAdditionalTotal = simOutput
    ? simOutput.details.reduce(
        (sum, row, idx) =>
          row.seatType === 'ADDITIONAL' ? sum + (manualSimCounts[idx] ?? row.allocatedSeatCount) : sum,
        0,
      )
    : 0;

  const lifecycleMutation = useMutation({
    mutationFn: async (action: 'submit' | 'approve' | 'publish') => {
      if (action === 'submit') return reservationSeatMatrixApi.submitPolicyVersion(selectedVersionId);
      if (action === 'approve') return reservationSeatMatrixApi.approvePolicyVersion(selectedVersionId);
      return reservationSeatMatrixApi.publishPolicyVersion(selectedVersionId);
    },
    onSuccess: (_, action) => {
      toast.success(`Policy version ${action}ed successfully.`);
      queryClient.invalidateQueries({ queryKey: ['reservation-policy-version', selectedVersionId] });
      queryClient.invalidateQueries({ queryKey: ['reservation-policy-sets'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const ver = versionDetailQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${streamCode} Reservation Policies & Simulator`}
        description={`Configure versioned reservation pools, nested subcategories, additional seats, conversion chains, and rounding rules independently for ${activeAdmissionType?.name ?? streamCode}.`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Policy Sets List + Create */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create {streamCode} Policy Set</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder={`Code (e.g. ${streamCode}-GOVT-2025)`}
                value={newSetCode}
                onChange={(e) => setNewSetCode(e.target.value)}
              />
              <Input
                placeholder="Policy Set Name"
                value={newSetName}
                onChange={(e) => setNewSetName(e.target.value)}
              />
              <Button
                onClick={() => createSetMutation.mutate()}
                disabled={!newSetCode.trim() || !newSetName.trim() || createSetMutation.isPending}
                className="w-full"
              >
                <Plus className="h-4 w-4" /> Create Policy Set
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {streamCode} Policy Sets by College Group ({policySetsQuery.data?.length ?? 0})
              </CardTitle>
              <p className="text-xs text-foreground-muted">
                Organized by college &amp; management pattern (Government, Aided, Self-Financing / Private).
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {(policySetsQuery.data ?? []).length === 0 ? (
                <p className="text-sm text-foreground-muted">
                  No reservation policies configured for {streamCode} yet. Policies are never auto-copied from UG.
                </p>
              ) : (
                (() => {
                  const sets = policySetsQuery.data ?? [];
                  const classify = (s: (typeof sets)[number]) => {
                    const text = `${s.code} ${s.name}`.toUpperCase();
                    if (text.includes('GOVT') || text.includes('GOVERNMENT')) return 'GOVT';
                    if (text.includes('AIDED') && !text.includes('UNAIDED')) return 'AIDED';
                    if (
                      text.includes('SF') ||
                      text.includes('SELF') ||
                      text.includes('UNAIDED') ||
                      text.includes('PRIVATE')
                    ) {
                      return 'SF';
                    }
                    return 'OTHER';
                  };
                  const sections = [
                    { key: 'GOVT', label: 'Government Colleges Pattern' },
                    { key: 'AIDED', label: 'Aided Colleges Pattern (Management / Minority)' },
                    { key: 'SF', label: 'Self-Financing / Unaided & Aided SF Courses Pattern' },
                    { key: 'OTHER', label: 'Other / Custom Policy Sets' },
                  ];

                  return sections
                    .map((sec) => ({
                      ...sec,
                      items: sets.filter((s) => classify(s) === sec.key),
                    }))
                    .filter((sec) => sec.items.length > 0)
                    .map((sec) => (
                      <div key={sec.key} className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                          {sec.label} ({sec.items.length})
                        </p>
                        {sec.items.map((set) => (
                          <div
                            key={set.publicId}
                            className="rounded-md border border-border bg-slate-50/40 p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-foreground">{set.name}</p>
                              <Badge variant="default">{set.code}</Badge>
                            </div>
                            {set.description && (
                              <p className="mt-1 text-xs text-foreground-muted">
                                {set.description}
                              </p>
                            )}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {(set.versions ?? []).map((v) => (
                                <button
                                  key={v.publicId}
                                  type="button"
                                  onClick={() => {
                                    setSelectedVersionId(v.publicId);
                                    setSimOutput(null);
                                  }}
                                  className={`rounded border px-2 py-1 text-xs font-medium transition-colors ${
                                    selectedVersionId === v.publicId
                                      ? 'border-primary bg-primary text-white'
                                      : 'border-border bg-surface text-foreground hover:bg-slate-50'
                                  }`}
                                >
                                  v{v.versionNumber} · {v.status}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ));
                })()
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Version Inspector, Rounding, Pools, Conversion & Simulator */}
        <div className="space-y-4 lg:col-span-7">
          {!selectedVersionId || !ver ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-foreground-muted">
                Select a policy version on the left to inspect pools, nested allocations, rounding rules, conversion chains, and run live seat simulations.
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      {ver.policySet?.name} (v{ver.versionNumber})
                    </CardTitle>
                    <p className="mt-1 text-xs text-foreground-muted">
                      Source: {ver.sourceReference || 'Not specified'}
                    </p>
                  </div>
                  <Badge variant={ver.status === 'PUBLISHED' ? 'success' : 'warning'}>
                    {ver.status}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label className="mb-1 block text-xs font-medium text-foreground-muted">
                        Fractional-Seat Rounding &amp; Remainder Method
                      </label>
                      <select
                        value={ver.roundingMethod}
                        disabled={ver.status !== 'DRAFT'}
                        onChange={(e) => updateRoundingMutation.mutate(e.target.value)}
                        className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs"
                      >
                        {ROUNDING_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      {ver.status === 'DRAFT' && (
                        <Button
                          size="sm"
                          onClick={() => lifecycleMutation.mutate('submit')}
                          disabled={lifecycleMutation.isPending}
                        >
                          Submit
                        </Button>
                      )}
                      {ver.status === 'SUBMITTED' && (
                        <Button
                          size="sm"
                          onClick={() => lifecycleMutation.mutate('approve')}
                          disabled={lifecycleMutation.isPending}
                        >
                          Approve
                        </Button>
                      )}
                      {ver.status === 'APPROVED' && (
                        <Button
                          size="sm"
                          onClick={() => lifecycleMutation.mutate('publish')}
                          disabled={lifecycleMutation.isPending}
                        >
                          Publish
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Regular Pools */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                      Regular Seat Pools ({ver.pools?.length ?? 0})
                    </h4>
                    <div className="space-y-2">
                      {(ver.pools ?? []).map((pool) => (
                        <div key={pool.publicId} className="rounded border border-border p-2.5 text-xs">
                          <div className="flex items-center justify-between font-semibold">
                            <span>
                              {pool.poolName} ({pool.poolCode})
                            </span>
                            <span>
                              {pool.basePercentage !== null ? `${Number(pool.basePercentage)}%` : `${pool.fixedSeatCount} fixed`}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {(pool.allocations ?? []).map((a) => (
                              <Badge key={a.publicId} variant="default">
                                {a.subcategory?.code || a.category?.code}: {Number(a.allocationValue ?? 0)}% (
                                {a.percentageBase === 'PARENT_POOL' ? 'of pool' : 'of intake'})
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Additional Seats */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                      Additional Seats Over &amp; Above Intake ({ver.additionalSeatRules?.length ?? 0})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {(ver.additionalSeatRules ?? []).map((r) => (
                        <Badge key={r.publicId} variant="accent">
                          {r.category?.code}: {Number(r.seatValue)}
                          {r.seatBasis === 'PERCENTAGE' ? '%' : ' seats'} ({r.unitScope})
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Conversion Rules */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                      Vacancy Conversion Chain ({ver.conversionRules?.length ?? 0})
                    </h4>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {(ver.conversionRules ?? []).map((c) => (
                        <span
                          key={c.publicId}
                          className="rounded border border-border bg-slate-50 px-2 py-1"
                        >
                          #{c.conversionSequence}: {c.sourceCategory?.code} → {c.targetCategory?.code}
                          {c.requiresSpecialAllotment ? ' (Special Allotment)' : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Live Policy Simulator */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-accent" />
                    Live Seat Matrix Simulator
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-end gap-3">
                    <div className="w-44">
                      <label className="mb-1 block text-xs font-medium text-foreground-muted">
                        Test Sanctioned Intake
                      </label>
                      <Input
                        type="number"
                        min={1}
                        value={simIntake}
                        onChange={(e) => setSimIntake(Number(e.target.value) || 1)}
                      />
                    </div>
                    <Button
                      onClick={() => simulateMutation.mutate()}
                      disabled={simulateMutation.isPending}
                    >
                      <Play className="h-4 w-4" /> Simulate Matrix
                    </Button>
                  </div>

                  {simOutput && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-slate-50 p-3 text-xs">
                        <Badge
                          variant={
                            simOutput.status === 'GENERATED' ? 'success' : 'warning'
                          }
                        >
                          {simOutput.status}
                        </Badge>
                        <span>Sanctioned Intake: <strong>{simOutput.sanctionedIntake}</strong></span>
                        <span>Regular Total: <strong>{simOutput.regularSeatTotal}</strong></span>
                        <span>Additional: <strong>{simOutput.additionalSeatTotal}</strong></span>
                        <span>Grand Total: <strong>{simOutput.grandTotal}</strong></span>
                      </div>

                      {simOutput.validationIssues.length > 0 && (
                        <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold">
                              <AlertTriangle className="h-4 w-4" /> Fractional Seat Resolution Needed
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={applySuggestedToSimulator}
                            >
                              Apply Suggested Seats
                            </Button>
                          </div>
                          <p className="text-[11px] text-amber-800">
                            Either switch the policy rounding method above to <strong>LARGEST_REMAINDER</strong>, or use the manual seat boxes below (with suggested counts) to balance Regular seats to <strong>{simOutput.sanctionedIntake}</strong>.
                          </p>
                          <div className="flex flex-wrap items-center gap-3 rounded bg-white/70 px-2.5 py-1.5 font-medium">
                            <span>
                              Manual Regular Total:{' '}
                              <strong
                                className={
                                  manualSimRegularTotal === simOutput.sanctionedIntake
                                    ? 'text-status-success'
                                    : 'text-status-danger'
                                }
                              >
                                {manualSimRegularTotal} / {simOutput.sanctionedIntake}
                              </strong>
                            </span>
                            <span>
                              Difference:{' '}
                              <strong>
                                {simOutput.sanctionedIntake - manualSimRegularTotal === 0
                                  ? 'Balanced ✓'
                                  : `${simOutput.sanctionedIntake - manualSimRegularTotal > 0 ? '+' : ''}${simOutput.sanctionedIntake - manualSimRegularTotal} seat(s)`}
                              </strong>
                            </span>
                            <span>
                              Manual Additional: <strong>+{manualSimAdditionalTotal}</strong>
                            </span>
                          </div>
                        </div>
                      )}

                      {simOutput.validationIssues.length === 0 && (
                        <div className="flex items-center gap-1.5 text-xs font-medium text-status-success">
                          <CheckCircle2 className="h-4 w-4" /> Exact intake reconciliation verified.
                        </div>
                      )}

                      <div className="overflow-x-auto rounded border border-border">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-foreground-muted">
                            <tr>
                              <th className="px-3 py-2">Pool</th>
                              <th className="px-3 py-2">Category</th>
                              <th className="px-3 py-2">Type</th>
                              <th className="px-3 py-2 text-right">Raw</th>
                              <th className="px-3 py-2 text-right">Suggested</th>
                              <th className="px-3 py-2 text-right">
                                {simOutput.hasUnresolvedFractions ? 'Manual Seats' : 'Final Seats'}
                              </th>
                              <th className="px-3 py-2">Explanation</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {simOutput.details.map((row, idx) => (
                              <tr key={idx}>
                                <td className="px-3 py-1.5 font-medium">{row.poolCode}</td>
                                <td className="px-3 py-1.5">
                                  {row.subcategoryCode ? `${row.categoryCode} / ${row.subcategoryCode}` : row.categoryCode}
                                </td>
                                <td className="px-3 py-1.5">
                                  <Badge variant={row.seatType === 'ADDITIONAL' ? 'accent' : 'default'}>
                                    {row.seatType}
                                  </Badge>
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums">
                                  {row.unroundedValue.toFixed(4)}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-accent font-medium">
                                  {row.suggestedSeatCount}
                                </td>
                                <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                                  {simOutput.hasUnresolvedFractions ? (
                                    <input
                                      type="number"
                                      min={0}
                                      value={manualSimCounts[idx] ?? row.allocatedSeatCount}
                                      onChange={(e) =>
                                        setManualSimCounts((prev) => ({
                                          ...prev,
                                          [idx]: Math.max(0, parseInt(e.target.value, 10) || 0),
                                        }))
                                      }
                                      className="h-7 w-16 rounded border border-border bg-surface px-2 text-right text-xs font-semibold"
                                    />
                                  ) : (
                                    row.allocatedSeatCount
                                  )}
                                </td>
                                <td className="px-3 py-1.5 text-foreground-muted">{row.explanation}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
