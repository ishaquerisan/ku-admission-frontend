import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { level3Api } from '@/features/education-boards/api/level3.api';
import { applicationsApi } from '@/features/applications/api/applications.api';
import {
  courseEligibilityRulesApi,
  FindEligibleCoursesResponse,
} from '../api/course-eligibility-rules.api';
import { extractErrorMessage } from '@/lib/utils';
import { ROUTE_PATHS } from '@/app/router/route-paths';

export function StudentFindEligibleCoursesPage() {
  const navigate = useNavigate();

  const [boardPublicId, setBoardPublicId] = React.useState('');
  const [boardStreamPublicId, setBoardStreamPublicId] = React.useState('');
  const [qualification, setQualification] = React.useState('Higher Secondary (Plus Two)');
  const [resultStatus, setResultStatus] = React.useState<'PASSED' | 'RESULT_AWAITED'>('PASSED');
  const [marksBySubject, setMarksBySubject] = React.useState<Record<string, string>>({});
  const [result, setResult] = React.useState<FindEligibleCoursesResponse | null>(null);
  const [systemError, setSystemError] = React.useState<string | null>(null);

  const openWindowsQuery = useQuery({
    queryKey: ['student', 'open-windows'],
    queryFn: applicationsApi.listOpenWindows,
  });

  const boardsQuery = useQuery({
    queryKey: ['public-config', 'boards'],
    queryFn: level3Api.getPublicBoards,
  });

  const streamsQuery = useQuery({
    queryKey: ['public-config', 'streams-by-board', boardPublicId],
    queryFn: () => level3Api.getPublicStreamsByBoard(boardPublicId),
    enabled: Boolean(boardPublicId),
  });

  const subjectsQuery = useQuery({
    queryKey: ['public-config', 'subjects', boardStreamPublicId],
    queryFn: () => level3Api.getPublicSubjects(boardStreamPublicId),
    enabled: Boolean(boardStreamPublicId),
  });

  const findMutation = useMutation({
    mutationFn: () => {
      setSystemError(null);
      const enteredMarks = (subjectsQuery.data || [])
        .filter((s) => marksBySubject[s.publicId] !== undefined && marksBySubject[s.publicId] !== '')
        .map((s) => ({
          boardStreamSubjectPublicId: s.publicId,
          obtainedMarks: Number(marksBySubject[s.publicId]),
        }));

      return courseEligibilityRulesApi.findEligibleCourses({
        boardPublicId,
        boardStreamPublicId,
        qualification,
        resultStatus,
        subjectMarks: enteredMarks,
      });
    },
    onSuccess: (res) => {
      setResult(res);
    },
    onError: (err) => {
      const msg = extractErrorMessage(err);
      setSystemError(msg);
      toast.error(msg);
    },
  });

  const startApplicationMutation = useMutation({
    mutationFn: async () => {
      const firstOpen = openWindowsQuery.data?.[0];
      if (!firstOpen || !firstOpen.academicYear) {
        throw new Error('No open admission window is available right now.');
      }
      return applicationsApi.createApplication({
        academicYearPublicId: firstOpen.academicYear.publicId,
        applicationRouteCode: firstOpen.applicationRouteCode,
      });
    },
    onSuccess: (created) => {
      toast.success(`Application ${created.applicationNumber} ready.`);
      navigate(`/student/applications/${created.publicId}`);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const subjects = subjectsQuery.data || [];
  const enteredCount = subjects.filter(
    (s) => marksBySubject[s.publicId] !== undefined && marksBySubject[s.publicId] !== '',
  ).length;
  const canSearch = Boolean(boardPublicId && boardStreamPublicId && enteredCount > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find Eligible Courses"
        description="Enter your qualifying examination board, stream, and subject marks to see which FYUGP programmes you are eligible for before applying."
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
          <CardTitle className="text-base">Qualifying Examination Details</CardTitle>
          <CardDescription>
            Maximum marks are loaded automatically from university-approved board configurations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label="1. Education Board"
              value={boardPublicId}
              onChange={(e) => {
                setBoardPublicId(e.target.value);
                setBoardStreamPublicId('');
                setMarksBySubject({});
                setResult(null);
              }}
            >
              <option value="">Select board...</option>
              {(boardsQuery.data || []).map((b) => (
                <option key={b.publicId} value={b.publicId}>
                  {b.boardName}
                </option>
              ))}
            </Select>

            <Select
              label="2. Stream"
              value={boardStreamPublicId}
              disabled={!boardPublicId}
              onChange={(e) => {
                setBoardStreamPublicId(e.target.value);
                setMarksBySubject({});
                setResult(null);
              }}
            >
              <option value="">Select stream...</option>
              {(streamsQuery.data || []).map((st) => (
                <option key={st.publicId} value={st.publicId}>
                  {st.streamName}
                </option>
              ))}
            </Select>

            <Input
              label="3. Qualification"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
            />

            <Select
              label="4. Result Status"
              value={resultStatus}
              onChange={(e) =>
                setResultStatus(e.target.value as 'PASSED' | 'RESULT_AWAITED')
              }
            >
              <option value="PASSED">Passed</option>
              <option value="RESULT_AWAITED">Result Awaited</option>
            </Select>
          </div>

          {boardStreamPublicId && (
            <div className="space-y-3 pt-2">
              <h4 className="text-sm font-semibold text-foreground">
                Subject Marks (Enter Obtained Marks Only)
              </h4>
              {subjects.length === 0 ? (
                <p className="text-xs text-foreground-muted">
                  No subjects are configured for this board and stream yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50 text-xs uppercase text-foreground-muted">
                      <tr>
                        <th className="px-4 py-2.5">Subject</th>
                        <th className="px-4 py-2.5">Max Marks (Read-Only)</th>
                        <th className="px-4 py-2.5">Obtained Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {subjects.map((subj) => (
                        <tr key={subj.publicId}>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-foreground">{subj.boardSubjectName}</p>
                            <p className="font-mono text-xs text-foreground-muted">
                              {subj.boardSubjectCode}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 font-mono font-semibold text-primary">
                            {subj.totalMaxMarks}
                          </td>
                          <td className="px-4 py-2.5">
                            <input
                              type="number"
                              min={0}
                              max={subj.totalMaxMarks}
                              step="0.01"
                              placeholder={`0 - ${subj.totalMaxMarks}`}
                              value={marksBySubject[subj.publicId] ?? ''}
                              onChange={(e) =>
                                setMarksBySubject((prev) => ({
                                  ...prev,
                                  [subj.publicId]: e.target.value,
                                }))
                              }
                              className="h-8 w-32 rounded-md border border-border bg-surface px-2.5 text-sm tabular-nums focus:border-primary focus:outline-none"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {!canSearch && boardStreamPublicId && (
            <p className="text-xs text-amber-700">
              Enter obtained marks for at least one subject to enable course eligibility search.
            </p>
          )}

          <div className="flex justify-end">
            <Button
              disabled={!canSearch}
              loading={findMutation.isPending}
              onClick={() => findMutation.mutate()}
            >
              <Search className="mr-1.5 h-4 w-4" />
              Find Eligible Courses
            </Button>
          </div>
        </CardContent>
      </Card>

      {systemError && (
        <Card className="border-status-danger/40 bg-red-50/50">
          <CardContent className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-2 text-sm text-status-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{systemError}</span>
            </div>
            <Button size="sm" variant="outline" onClick={() => findMutation.mutate()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {result && (
        <Card className="border-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-status-success" />
              Eligible Courses ({result.eligibleCourses.length})
            </CardTitle>
            <CardDescription>
              Only courses for which you satisfy all active university eligibility rules are shown below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {result.activeRulesEvaluated === 0 ? (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3">
                No active eligibility rules are currently published for this academic year. Please check back later or contact the university admission helpdesk.
              </p>
            ) : result.eligibleCourses.length === 0 ? (
              <p className="text-sm text-foreground-muted">
                No courses matched your entered academic details. Please verify your board, stream, and subject marks or contact the admission helpdesk.
              </p>
            ) : (
              <div className="space-y-3">
                {result.eligibleCourses.map((course) => (
                  <div
                    key={course.coursePublicId}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {course.courseCode}
                        </span>
                        <Badge variant="success">ELIGIBLE</Badge>
                        <Badge variant="default">{course.programmeLevel}</Badge>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-foreground">
                        {course.courseName}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      loading={startApplicationMutation.isPending}
                      onClick={() => startApplicationMutation.mutate()}
                    >
                      Select Course / Apply
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
