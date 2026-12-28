import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, Info } from 'lucide-react';
import { level3Api } from '@/features/education-boards/api/level3.api';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';

export function StudentConfigPreviewPage() {
  const [boardId, setBoardId] = React.useState('');
  const [boardStreamId, setBoardStreamId] = React.useState('');

  const boardsQuery = useQuery({
    queryKey: ['public-config', 'boards'],
    queryFn: level3Api.getPublicBoards,
  });

  const streamsQuery = useQuery({
    queryKey: ['public-config', 'streams-by-board', boardId],
    queryFn: () => level3Api.getPublicStreamsByBoard(boardId),
    enabled: Boolean(boardId),
  });

  const subjectsQuery = useQuery({
    queryKey: ['public-config', 'subjects', boardStreamId],
    queryFn: () => level3Api.getPublicSubjects(boardStreamId),
    enabled: Boolean(boardStreamId),
  });

  return (
    <div>
      <PageHeader
        title="Student Marks Configuration Preview"
        description="Preview how students see stream-wise subjects and auto-configured read-only maximum marks based on their selected Education Board and Stream."
        actions={<Badge variant="warning">Admin Preview — Not Live Registration</Badge>}
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondaryAccent" />
        <p>
          Students select their Education Board and Stream; the portal loads these
          authoritative subjects and <strong>read-only maximum marks</strong> from
          the database for mark entry and board-based index calculation.
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <Select
            label="1. Education Board"
            value={boardId}
            onChange={(e) => {
              setBoardId(e.target.value);
              setBoardStreamId('');
            }}
          >
            <option value="">Select recognised board...</option>
            {(boardsQuery.data || []).map((b) => (
              <option key={b.publicId} value={b.publicId}>
                {b.boardName}
              </option>
            ))}
          </Select>

          <Select
            label="2. Stream"
            value={boardStreamId}
            disabled={!boardId}
            onChange={(e) => setBoardStreamId(e.target.value)}
          >
            <option value="">Select stream...</option>
            {(streamsQuery.data || []).map((st) => (
              <option key={st.publicId} value={st.publicId}>
                {st.streamName}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {boardStreamId ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-accent" />
              Authoritative Subject List (Read-Only Maximum Marks)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {(subjectsQuery.data || []).length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No active subjects found for this stream"
                  description="Map subjects and maximum marks in Board-Stream Subjects first."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                    <tr>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Classification</th>
                      <th className="px-4 py-3">Max Marks (Read-Only)</th>
                      <th className="px-4 py-3">Student Input (Preview Disabled)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(subjectsQuery.data || []).map((subj) => (
                      <tr key={subj.publicId}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {subj.boardSubjectName}
                          </p>
                          <p className="font-mono text-xs text-foreground-muted">
                            {subj.boardSubjectCode}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="default">{subj.subjectType}</Badge>
                            {subj.isLanguage && (
                              <Badge variant="accent">{subj.languageType}</Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className="font-semibold text-primary">
                            {subj.totalMaxMarks}
                          </span>
                          {subj.marksStructureType !== 'TOTAL_ONLY' && (
                            <span className="ml-2 text-xs text-foreground-muted">
                              (T:{subj.theoryMaxMarks ?? 0} / P:{subj.practicalMaxMarks ?? 0}
                              {subj.internalMaxMarks !== null
                                ? ` / I:${subj.internalMaxMarks}`
                                : ''}
                              )
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            disabled
                            placeholder={`0 – ${subj.totalMaxMarks} (Level 4)`}
                            className="h-8 w-40 rounded-md border border-border bg-slate-100 px-2.5 text-xs text-foreground-muted"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={<Eye className="h-5 w-5" />}
          title="Select a board, exam year, scheme, and stream"
          description="Only approved, active examination schemes and recognised boards are shown in this student-facing preview."
        />
      )}
    </div>
  );
}
