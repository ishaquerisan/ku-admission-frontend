import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { academicYearsApi } from '@/features/academic-years/api/academic-years.api';
import { admissionsPlatformApi } from '../api/admissions-platform.api';
import { extractErrorMessage } from '@/lib/utils';

type Tab = 'streams' | 'structures' | 'cycles' | 'qualifications';

export function MultiAdmissionSetupPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<Tab>('streams');

  // Admission Type form
  const [typeCode, setTypeCode] = React.useState('');
  const [typeName, setTypeName] = React.useState('');
  const [typeDesc, setTypeDesc] = React.useState('');

  // Programme Structure form
  const [structCode, setStructCode] = React.useState('');
  const [structName, setStructName] = React.useState('');
  const [structDur, setStructDur] = React.useState('4');
  const [structUnit, setStructUnit] = React.useState<'YEARS' | 'SEMESTERS' | 'MONTHS'>('YEARS');

  // Cycle form
  const [cycleTypeId, setCycleTypeId] = React.useState('');
  const [cycleYearId, setCycleYearId] = React.useState('');
  const [cycleCode, setCycleCode] = React.useState('');
  const [cycleName, setCycleName] = React.useState('');

  // Qualification form
  const [qualCode, setQualCode] = React.useState('');
  const [qualName, setQualName] = React.useState('');
  const [qualLevel, setQualLevel] = React.useState('UNDERGRADUATE');
  const [qualFormat, setQualFormat] = React.useState('SEMESTER_WISE');

  const typesQuery = useQuery({
    queryKey: ['admission-types'],
    queryFn: admissionsPlatformApi.listAdmissionTypes,
  });
  const structuresQuery = useQuery({
    queryKey: ['programme-structures'],
    queryFn: admissionsPlatformApi.listProgrammeStructures,
  });
  const cyclesQuery = useQuery({
    queryKey: ['admission-cycles'],
    queryFn: () => admissionsPlatformApi.listAdmissionCycles(),
  });
  const qualsQuery = useQuery({
    queryKey: ['qualification-types'],
    queryFn: admissionsPlatformApi.listQualificationTypes,
  });
  const yearsQuery = useQuery({
    queryKey: ['academic-years', 'all'],
    queryFn: () => academicYearsApi.list({ page: 1, limit: 50 }),
  });

  const createTypeMutation = useMutation({
    mutationFn: () =>
      admissionsPlatformApi.createAdmissionType({
        code: typeCode,
        name: typeName,
        description: typeDesc || undefined,
      }),
    onSuccess: () => {
      toast.success('Admission stream created.');
      setTypeCode('');
      setTypeName('');
      setTypeDesc('');
      queryClient.invalidateQueries({ queryKey: ['admission-types'] });
      queryClient.invalidateQueries({ queryKey: ['admission-context'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createStructMutation = useMutation({
    mutationFn: () =>
      admissionsPlatformApi.createProgrammeStructure({
        code: structCode,
        name: structName,
        durationValue: Number(structDur) || 4,
        durationUnit: structUnit,
      }),
    onSuccess: () => {
      toast.success('Programme structure created.');
      setStructCode('');
      setStructName('');
      queryClient.invalidateQueries({ queryKey: ['programme-structures'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createCycleMutation = useMutation({
    mutationFn: () =>
      admissionsPlatformApi.createAdmissionCycle({
        admissionTypePublicId: cycleTypeId,
        academicYearPublicId: cycleYearId,
        code: cycleCode,
        name: cycleName,
      }),
    onSuccess: () => {
      toast.success('Admission cycle created.');
      setCycleCode('');
      setCycleName('');
      queryClient.invalidateQueries({ queryKey: ['admission-cycles'] });
      queryClient.invalidateQueries({ queryKey: ['admission-context'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateCycleStatusMutation = useMutation({
    mutationFn: ({ publicId, status }: { publicId: string; status: string }) =>
      admissionsPlatformApi.updateCycleStatus(publicId, status),
    onSuccess: () => {
      toast.success('Cycle status updated.');
      queryClient.invalidateQueries({ queryKey: ['admission-cycles'] });
      queryClient.invalidateQueries({ queryKey: ['admission-context'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createQualMutation = useMutation({
    mutationFn: () =>
      admissionsPlatformApi.createQualificationType({
        code: qualCode,
        name: qualName,
        level: qualLevel,
        resultFormat: qualFormat,
      }),
    onSuccess: () => {
      toast.success('Qualification type created.');
      setQualCode('');
      setQualName('');
      queryClient.invalidateQueries({ queryKey: ['qualification-types'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'streams', label: 'Admission Streams (UG/PG/B.Ed/PG Dept)' },
    { key: 'structures', label: 'Programme Structures (FYUGP/Diploma/etc.)' },
    { key: 'cycles', label: 'Admission Cycles' },
    { key: 'qualifications', label: 'Qualification Types' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Multi-Admission Platform Configuration"
        description="Manage central admission streams, independent programme structures, admission cycles, and reusable qualification types across UG, PG, B.Ed, PG Department, and future streams."
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.key
                ? 'bg-primary text-white'
                : 'text-foreground-muted hover:bg-slate-100 hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'streams' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Admission Stream</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-4 md:items-end">
              <Input label="Code" placeholder="e.g., DIPLOMA_ADM" value={typeCode} onChange={(e) => setTypeCode(e.target.value.toUpperCase())} />
              <Input label="Name" placeholder="e.g., Diploma Admission" value={typeName} onChange={(e) => setTypeName(e.target.value)} />
              <Input label="Description" value={typeDesc} onChange={(e) => setTypeDesc(e.target.value)} />
              <Button disabled={!typeCode || !typeName} loading={createTypeMutation.isPending} onClick={() => createTypeMutation.mutate()}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Stream
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Admission Stream</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(typesQuery.data || []).map((at) => (
                    <tr key={at.publicId}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{at.code}</td>
                      <td className="px-4 py-3 font-medium">{at.name}</td>
                      <td className="px-4 py-3 text-xs text-foreground-muted">{at.description || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={at.isActive ? 'success' : 'default'}>
                          {at.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'structures' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Programme Structure</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-5 md:items-end">
              <Input label="Code" placeholder="e.g., FYUGP" value={structCode} onChange={(e) => setStructCode(e.target.value.toUpperCase())} />
              <Input label="Name" placeholder="Programme structure name" value={structName} onChange={(e) => setStructName(e.target.value)} />
              <Input label="Duration" type="number" min={1} value={structDur} onChange={(e) => setStructDur(e.target.value)} />
              <Select label="Unit" value={structUnit} onChange={(e) => setStructUnit(e.target.value as 'YEARS' | 'SEMESTERS' | 'MONTHS')}>
                <option value="YEARS">Years</option>
                <option value="SEMESTERS">Semesters</option>
                <option value="MONTHS">Months</option>
              </Select>
              <Button disabled={!structCode || !structName} loading={createStructMutation.isPending} onClick={() => createStructMutation.mutate()}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Structure
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Structure Name</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Award / Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(structuresQuery.data || []).map((ps) => (
                    <tr key={ps.publicId}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{ps.code}</td>
                      <td className="px-4 py-3 font-medium">{ps.name}</td>
                      <td className="px-4 py-3 text-xs">{ps.durationValue} {ps.durationUnit}</td>
                      <td className="px-4 py-3 text-xs text-foreground-muted">{ps.levelOrAward || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'cycles' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create Admission Cycle</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-5 md:items-end">
              <Select label="Admission Stream" value={cycleTypeId} onChange={(e) => setCycleTypeId(e.target.value)}>
                <option value="">Select stream...</option>
                {(typesQuery.data || []).map((t) => (
                  <option key={t.publicId} value={t.publicId}>{t.code} — {t.name}</option>
                ))}
              </Select>
              <Select label="Academic Year" value={cycleYearId} onChange={(e) => setCycleYearId(e.target.value)}>
                <option value="">Select year...</option>
                {(yearsQuery.data?.items || []).map((y) => (
                  <option key={y.publicId} value={y.publicId}>{y.name}</option>
                ))}
              </Select>
              <Input label="Cycle Code" placeholder="e.g., PG-2026-27" value={cycleCode} onChange={(e) => setCycleCode(e.target.value.toUpperCase())} />
              <Input label="Cycle Name" placeholder="PG Admission 2026-27" value={cycleName} onChange={(e) => setCycleName(e.target.value)} />
              <Button disabled={!cycleTypeId || !cycleYearId || !cycleCode || !cycleName} loading={createCycleMutation.isPending} onClick={() => createCycleMutation.mutate()}>
                <Plus className="mr-1.5 h-4 w-4" />
                Create Cycle
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Cycle</th>
                    <th className="px-4 py-3">Stream</th>
                    <th className="px-4 py-3">Academic Year</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(cyclesQuery.data || []).map((c) => (
                    <tr key={c.publicId}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{c.name}</p>
                        <p className="font-mono text-xs text-foreground-muted">{c.code}</p>
                      </td>
                      <td className="px-4 py-3"><Badge variant="accent">{c.admissionType?.code}</Badge></td>
                      <td className="px-4 py-3 text-xs">{c.academicYear?.name}</td>
                      <td className="px-4 py-3">
                        <Badge variant={c.status === 'OPEN' ? 'success' : 'default'}>{c.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {c.status !== 'OPEN' && (
                          <Button size="sm" variant="outline" onClick={() => updateCycleStatusMutation.mutate({ publicId: c.publicId, status: 'OPEN' })}>
                            Open
                          </Button>
                        )}
                        {c.status === 'OPEN' && (
                          <Button size="sm" variant="outline" onClick={() => updateCycleStatusMutation.mutate({ publicId: c.publicId, status: 'CLOSED' })}>
                            Close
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
      )}

      {tab === 'qualifications' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Qualification Type</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-5 md:items-end">
              <Input label="Code" placeholder="e.g., BTECH_DEGREE" value={qualCode} onChange={(e) => setQualCode(e.target.value.toUpperCase())} />
              <Input label="Name" placeholder="Qualification name" value={qualName} onChange={(e) => setQualName(e.target.value)} />
              <Select label="Level" value={qualLevel} onChange={(e) => setQualLevel(e.target.value)}>
                <option value="HIGHER_SECONDARY">Higher Secondary</option>
                <option value="UNDERGRADUATE">Undergraduate</option>
                <option value="DIPLOMA">Diploma</option>
                <option value="POSTGRADUATE">Postgraduate</option>
                <option value="OTHER">Other</option>
              </Select>
              <Select label="Result Format" value={qualFormat} onChange={(e) => setQualFormat(e.target.value)}>
                <option value="SUBJECT_WISE">Subject-Wise</option>
                <option value="SEMESTER_WISE">Semester-Wise</option>
                <option value="YEAR_WISE">Year-Wise</option>
                <option value="CONSOLIDATED">Consolidated</option>
                <option value="CGPA">CGPA</option>
              </Select>
              <Button disabled={!qualCode || !qualName} loading={createQualMutation.isPending} onClick={() => createQualMutation.mutate()}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Type
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Qualification</th>
                    <th className="px-4 py-3">Level</th>
                    <th className="px-4 py-3">Result Format</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(qualsQuery.data || []).map((q) => (
                    <tr key={q.publicId}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{q.code}</td>
                      <td className="px-4 py-3 font-medium">{q.name}</td>
                      <td className="px-4 py-3 text-xs">{q.level}</td>
                      <td className="px-4 py-3"><Badge variant="default">{q.resultFormat}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
