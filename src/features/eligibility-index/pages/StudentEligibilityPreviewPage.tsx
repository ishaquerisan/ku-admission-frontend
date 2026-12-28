import * as React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calculator } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { coursesApi } from '@/features/courses/api/courses.api';
import {
  eligibilityIndexApi,
  StudentCoursePreviewResult,
} from '../api/eligibility-index.api';
import { extractErrorMessage } from '@/lib/utils';
import { ROUTE_PATHS } from '@/app/router/route-paths';

export function StudentEligibilityPreviewPage() {
  const { applicationPublicId = '' } = useParams();
  const [coursePublicId, setCoursePublicId] = React.useState('');
  const [preview, setPreview] = React.useState<StudentCoursePreviewResult | null>(null);

  const { data: coursesData } = useQuery({
    queryKey: ['courses', 'student-preview'],
    queryFn: () => coursesApi.list({ page: 1, limit: 100 }),
  });

  const previewMutation = useMutation({
    mutationFn: () =>
      eligibilityIndexApi.previewCourseForStudent(applicationPublicId, coursePublicId),
    onSuccess: (res) => setPreview(res),
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const courses = coursesData?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Eligibility & Index Preview"
        description="Check your provisional eligibility and estimated index mark for a specific programme using published university rules."
        actions={
          <Link to={ROUTE_PATHS.STUDENT_HOME}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select a Programme to Preview</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-foreground-muted">Programme / Course</label>
            <Select
              value={coursePublicId}
              onChange={(e) => setCoursePublicId(e.target.value)}
            >
              <option value="">Select programme...</option>
              {courses.map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.programmeCode} — {c.programmeName}
                </option>
              ))}
            </Select>
          </div>
          <Button
            disabled={!coursePublicId || previewMutation.isPending}
            onClick={() => previewMutation.mutate()}
          >
            <Calculator className="mr-2 h-4 w-4" />
            Calculate Preview
          </Button>
        </CardContent>
      </Card>

      {preview && (
        <Card className="border-accent">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">
                {preview.courseCode} — {preview.courseName}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="accent">PREVIEW — PROVISIONAL</Badge>
                <Badge
                  variant={preview.eligibilityStatus === 'ELIGIBLE' ? 'success' : 'danger'}
                >
                  {preview.eligibilityStatus}
                </Badge>
              </div>
            </div>
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mt-2">
              {preview.disclaimer}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded border border-border p-3">
                <p className="text-xs text-foreground-muted">Base Index</p>
                <p className="text-lg font-semibold">{preview.baseIndexMark ?? '—'}</p>
              </div>
              <div className="rounded border border-border p-3">
                <p className="text-xs text-foreground-muted">Weightage</p>
                <p className="text-lg font-semibold">+{preview.totalWeightage}</p>
              </div>
              <div className="rounded border border-border p-3">
                <p className="text-xs text-foreground-muted">Attempt Deduction</p>
                <p className="text-lg font-semibold">-{preview.attemptDeduction}</p>
              </div>
              <div className="rounded border border-border bg-primary/5 p-3">
                <p className="text-xs text-foreground-muted">Estimated Ranking Mark</p>
                <p className="text-lg font-bold text-primary">
                  {preview.finalRankingMark ?? '—'}
                </p>
              </div>
            </div>

            {preview.eligibilityChecks.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase text-foreground-muted">
                  Eligibility Summary
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {preview.eligibilityChecks.map((c, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded border border-border p-2"
                    >
                      <span>{c.description}</span>
                      <Badge variant={c.result === 'PASS' ? 'success' : 'danger'}>
                        {c.result}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
