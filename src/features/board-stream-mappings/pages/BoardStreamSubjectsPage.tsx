import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Link2, Plus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { level3Api } from '@/features/education-boards/api/level3.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export function BoardStreamSubjectsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canMapStream = hasPermission(user, PERMISSIONS.BOARD_STREAMS_MANAGE);
  const canMapSubject = hasPermission(user, PERMISSIONS.BOARD_STREAM_SUBJECTS_MANAGE);

  const [selectedBoardId, setSelectedBoardId] = React.useState('');
  const [selectedStreamPublicId, setSelectedStreamPublicId] = React.useState('');

  // Inline quick-add subject state
  const [subjectPublicId, setSubjectPublicId] = React.useState('');
  const [subjectType, setSubjectType] = React.useState('ELECTIVE');
  const [totalMaxMarks, setTotalMaxMarks] = React.useState<string>('200');

  // Inline row edits for Total Max Marks
  const [editedMarks, setEditedMarks] = React.useState<Record<string, string>>({});

  const boardsQuery = useQuery({
    queryKey: ['education-boards', 'all'],
    queryFn: () => level3Api.listBoards({ page: 1, limit: 100 }),
  });

  const allStreamsQuery = useQuery({
    queryKey: ['academic-streams'],
    queryFn: level3Api.listStreams,
  });

  const allSubjectsQuery = useQuery({
    queryKey: ['academic-subjects', 'all'],
    queryFn: () => level3Api.listSubjects({ page: 1, limit: 100 }),
  });

  const boardStreamsQuery = useQuery({
    queryKey: ['board-streams', selectedBoardId],
    queryFn: () => level3Api.listBoardStreams({ boardPublicId: selectedBoardId }),
    enabled: Boolean(selectedBoardId),
  });

  // Find the boardStream mapping matching the selected common stream (if already connected)
  const activeBoardStream = React.useMemo(() => {
    if (!selectedStreamPublicId || !boardStreamsQuery.data) return null;
    return (
      boardStreamsQuery.data.find(
        (bs) => bs.stream?.publicId === selectedStreamPublicId,
      ) ?? null
    );
  }, [selectedStreamPublicId, boardStreamsQuery.data]);

  const mappedSubjectsQuery = useQuery({
    queryKey: ['board-stream-subjects', activeBoardStream?.publicId],
    queryFn: () => level3Api.listBoardStreamSubjects(activeBoardStream!.publicId),
    enabled: Boolean(activeBoardStream?.publicId),
  });

  const connectStreamMutation = useMutation({
    mutationFn: async () => {
      const streamObj = (allStreamsQuery.data || []).find(
        (s) => s.publicId === selectedStreamPublicId,
      );
      return level3Api.createBoardStream({
        boardPublicId: selectedBoardId,
        streamPublicId: selectedStreamPublicId,
        boardStreamCode: streamObj?.streamCode,
        boardStreamName: streamObj?.streamName,
      });
    },
    onSuccess: () => {
      toast.success('Stream connected to board.');
      queryClient.invalidateQueries({ queryKey: ['board-streams', selectedBoardId] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const addSubjectMutation = useMutation({
    mutationFn: async () => {
      if (!selectedBoardId || !selectedStreamPublicId || !subjectPublicId) {
        throw new Error('Select a board, stream, and subject first.');
      }
      const parsedTotal = Number(totalMaxMarks);
      if (!Number.isFinite(parsedTotal) || parsedTotal < 1) {
        throw new Error('Total maximum marks must be a positive number.');
      }

      // Auto-connect board + stream if not connected yet
      let boardStreamPublicId = activeBoardStream?.publicId;
      if (!boardStreamPublicId) {
        const streamObj = (allStreamsQuery.data || []).find(
          (s) => s.publicId === selectedStreamPublicId,
        );
        const createdBs = await level3Api.createBoardStream({
          boardPublicId: selectedBoardId,
          streamPublicId: selectedStreamPublicId,
          boardStreamCode: streamObj?.streamCode,
          boardStreamName: streamObj?.streamName,
        });
        boardStreamPublicId = createdBs.publicId;
      }

      const subj = (allSubjectsQuery.data?.items || []).find(
        (s) => s.publicId === subjectPublicId,
      );
      if (!subj) throw new Error('Selected subject not found.');

      return level3Api.createBoardStreamSubject({
        boardStreamPublicId,
        subjectPublicId: subj.publicId,
        boardSubjectCode: subj.subjectCode,
        boardSubjectName: subj.subjectName,
        subjectType,
        marksStructureType: 'TOTAL_ONLY',
        totalMaxMarks: parsedTotal,
        isCompulsory: subjectType === 'COMPULSORY' || subjectType === 'LANGUAGE',
        isOptional: subjectType === 'OPTIONAL',
      });
    },
    onSuccess: () => {
      toast.success('Subject and total maximum marks saved.');
      setSubjectPublicId('');
      queryClient.invalidateQueries({ queryKey: ['board-streams', selectedBoardId] });
      queryClient.invalidateQueries({ queryKey: ['board-stream-subjects'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateSubjectMarksMutation = useMutation({
    mutationFn: async ({ publicId, marks }: { publicId: string; marks: number }) =>
      level3Api.updateBoardStreamSubject(publicId, {
        marksStructureType: 'TOTAL_ONLY',
        totalMaxMarks: marks,
      }),
    onSuccess: (_, vars) => {
      toast.success('Subject total maximum marks updated.');
      setEditedMarks((prev) => {
        const next = { ...prev };
        delete next[vars.publicId];
        return next;
      });
      queryClient.invalidateQueries({
        queryKey: ['board-stream-subjects', activeBoardStream?.publicId],
      });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const boards = boardsQuery.data?.items || [];
  const allStreams = allStreamsQuery.data || [];
  const allSubjects = allSubjectsQuery.data?.items || [];
  const mappedSubjects = mappedSubjectsQuery.data || [];
  const connectedStreamIds = new Set(
    (boardStreamsQuery.data || []).map((bs) => bs.stream?.publicId).filter(Boolean),
  );
  const mappedSubjectIds = new Set(mappedSubjects.map((m) => m.subject?.publicId).filter(Boolean));

  const calculatedStreamTotal = mappedSubjects.reduce(
    (sum, row) => sum + Number(row.totalMaxMarks || 0),
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Board-Stream & Subject Marks Mapping"
        description="Connect Education Boards with Streams and set each subject's Total Maximum Marks for automatic student marks setup and board-based index calculation."
      />

      {/* Step 1 & 2: Board and Stream */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          <div>
            <Select
              label="1. Education Board"
              value={selectedBoardId}
              onChange={(e) => {
                setSelectedBoardId(e.target.value);
                setSelectedStreamPublicId('');
                setEditedMarks({});
              }}
            >
              <option value="">Select education board...</option>
              {boards.map((b) => (
                <option key={b.publicId} value={b.publicId}>
                  {b.boardCode} · {b.boardName}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Select
              label="2. Stream"
              value={selectedStreamPublicId}
              disabled={!selectedBoardId}
              onChange={(e) => {
                setSelectedStreamPublicId(e.target.value);
                setEditedMarks({});
              }}
            >
              <option value="">
                {selectedBoardId ? 'Select stream...' : 'Select board first...'}
              </option>
              {allStreams.map((s) => (
                <option key={s.publicId} value={s.publicId}>
                  {s.streamName} ({s.streamCode})
                  {connectedStreamIds.has(s.publicId) ? ' ✓ Connected' : ''}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>

        {/* Quick status bar for connected streams */}
        {selectedBoardId && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-slate-50/70 px-5 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground-muted">Connected Streams:</span>
              {(boardStreamsQuery.data || []).length === 0 ? (
                <span className="text-foreground-muted">
                  None yet — select a stream above to connect it.
                </span>
              ) : (
                (boardStreamsQuery.data || []).map((bs) => (
                  <button
                    key={bs.publicId}
                    type="button"
                    onClick={() => {
                      if (bs.stream?.publicId) {
                        setSelectedStreamPublicId(bs.stream.publicId);
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium transition-colors ${
                      bs.stream?.publicId === selectedStreamPublicId
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-white text-foreground hover:bg-slate-100'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    {bs.boardStreamName || bs.stream?.streamName}
                  </button>
                ))
              )}
            </div>

            {selectedStreamPublicId && !activeBoardStream && canMapStream && (
              <Button
                size="sm"
                variant="outline"
                loading={connectStreamMutation.isPending}
                onClick={() => connectStreamMutation.mutate()}
              >
                <Link2 className="mr-1.5 h-3.5 w-3.5" />
                Connect Stream Now
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Step 3: Add Subject & Total Max Marks + Subject List */}
      {selectedBoardId && selectedStreamPublicId ? (
        <div className="space-y-4">
          {canMapSubject && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Add Subject &amp; Total Maximum Marks</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSubjectMutation.mutate();
                  }}
                  className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end"
                >
                  <div className="md:col-span-5">
                    <Select
                      label="Subject"
                      value={subjectPublicId}
                      onChange={(e) => setSubjectPublicId(e.target.value)}
                      required
                    >
                      <option value="">
                        {allSubjectsQuery.isLoading
                          ? 'Loading subjects...'
                          : allSubjectsQuery.isError
                            ? 'Failed to load subjects'
                            : 'Select subject...'}
                      </option>
                      {allSubjects.map((s) => {
                        const alreadyMapped = mappedSubjectIds.has(s.publicId);
                        return (
                          <option
                            key={s.publicId}
                            value={s.publicId}
                            disabled={alreadyMapped}
                          >
                            {s.subjectName} ({s.subjectCode})
                            {alreadyMapped ? ' — Already added' : ''}
                          </option>
                        );
                      })}
                    </Select>
                  </div>

                  <div className="md:col-span-3">
                    <Select
                      label="Subject Type"
                      value={subjectType}
                      onChange={(e) => setSubjectType(e.target.value)}
                    >
                      <option value="ELECTIVE">Elective</option>
                      <option value="COMPULSORY">Compulsory</option>
                      <option value="LANGUAGE">Language</option>
                      <option value="OPTIONAL">Optional</option>
                      <option value="VOCATIONAL">Vocational</option>
                      <option value="ADDITIONAL">Additional</option>
                    </Select>
                  </div>

                  <div className="md:col-span-2">
                    <Input
                      label="Total Max Marks"
                      type="number"
                      min={1}
                      value={totalMaxMarks}
                      onChange={(e) => setTotalMaxMarks(e.target.value)}
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button
                      type="submit"
                      className="w-full"
                      loading={addSubjectMutation.isPending}
                      disabled={!subjectPublicId}
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Add
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">
                Stream Subjects &amp; Maximum Marks ({mappedSubjects.length})
              </CardTitle>
              <div className="flex items-center gap-2 text-xs">
                <Badge variant="accent">
                  Total Max Marks: {calculatedStreamTotal}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {mappedSubjects.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No subjects added to this stream yet"
                    description="Use the form above to select subjects and enter each subject's Total Maximum Marks."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                      <tr>
                        <th className="px-4 py-3">Subject</th>
                        <th className="px-4 py-3">Type &amp; Language</th>
                        <th className="px-4 py-3">Total Maximum Marks</th>
                        {canMapSubject && <th className="px-4 py-3 text-right">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {mappedSubjects.map((row) => {
                        const draftVal =
                          editedMarks[row.publicId] ?? String(row.totalMaxMarks);
                        const isDirty =
                          editedMarks[row.publicId] !== undefined &&
                          Number(editedMarks[row.publicId]) !== Number(row.totalMaxMarks);

                        return (
                          <tr key={row.publicId} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {row.boardSubjectName}
                              </p>
                              <p className="font-mono text-xs text-foreground-muted">
                                Code: {row.boardSubjectCode}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1">
                                <Badge variant="default">{row.subjectType}</Badge>
                                {row.effectiveIsLanguage && (
                                  <Badge variant="accent">{row.effectiveLanguageType}</Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min={1}
                                value={draftVal}
                                disabled={!canMapSubject}
                                onChange={(e) =>
                                  setEditedMarks((prev) => ({
                                    ...prev,
                                    [row.publicId]: e.target.value,
                                  }))
                                }
                                className="h-8 w-28 rounded-md border border-border bg-surface px-2.5 text-sm font-semibold tabular-nums text-primary focus:border-primary focus:outline-none"
                              />
                            </td>
                            {canMapSubject && (
                              <td className="px-4 py-3 text-right">
                                <Button
                                  size="sm"
                                  variant={isDirty ? 'primary' : 'outline'}
                                  disabled={!isDirty || updateSubjectMarksMutation.isPending}
                                  onClick={() =>
                                    updateSubjectMarksMutation.mutate({
                                      publicId: row.publicId,
                                      marks: Number(draftVal),
                                    })
                                  }
                                >
                                  <Save className="mr-1 h-3.5 w-3.5" />
                                  Save
                                </Button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <EmptyState
          title="Select an education board and stream"
          description="Choose an Education Board and Stream above to view or add subjects and their Total Maximum Marks."
        />
      )}
    </div>
  );
}
