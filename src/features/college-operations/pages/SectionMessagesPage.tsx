import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  UserCog,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  collegeOperationsApi,
  type ConversationSummaryItem,
} from '../api/college-operations.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { isSectionStaffOnly } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { formatDateTimeIST } from '@/lib/formatters';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

function statusBadgeVariant(status?: string): 'success' | 'warning' | 'danger' | 'primary' | 'muted' {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'success';
  if (status === 'ESCALATED') return 'danger';
  if (status === 'AWAITING_SECTION' || status === 'AWAITING_COLLEGE') return 'warning';
  return 'primary';
}

export function SectionMessagesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isSectionOnly = isSectionStaffOnly(user);

  const [targetTypeFilter, setTargetTypeFilter] = React.useState<'ALL' | 'COLLEGE' | 'SECTION_STAFF'>('ALL');
  const [collegeFilter, setCollegeFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [selectedConvId, setSelectedConvId] = React.useState<string | null>(null);

  // Reply state
  const [replyBody, setReplyBody] = React.useState('');
  const [replyInternalNote, setReplyInternalNote] = React.useState(false);
  const [replyStatus, setReplyStatus] = React.useState('');

  // Compose New Message Modal state
  const [composeOpen, setComposeOpen] = React.useState(false);
  const [composeTarget, setComposeTarget] = React.useState<'COLLEGE' | 'SECTION_STAFF'>('COLLEGE');
  const [composeForm, setComposeForm] = React.useState({
    collegePublicId: '',
    recipientUserPublicId: '',
    sectionName: 'UG Admission Section',
    category: 'GENERAL_ENQUIRY',
    priority: 'NORMAL',
    subject: '',
    body: '',
  });

  const collegesQuery = useQuery({
    queryKey: ['section-messages', 'college-recipients'],
    queryFn: collegeOperationsApi.listCollegeRecipients,
    staleTime: 5 * 60 * 1000,
  });

  const staffRecipientsQuery = useQuery({
    queryKey: ['section-messages', 'staff-recipients'],
    queryFn: collegeOperationsApi.listSectionStaffRecipients,
    enabled: !isSectionOnly,
    staleTime: 5 * 60 * 1000,
  });

  const conversationsQuery = useQuery({
    queryKey: ['section-messages', 'list', { targetTypeFilter, collegeFilter, statusFilter }],
    queryFn: () =>
      collegeOperationsApi.listConversations({
        targetType: targetTypeFilter,
        collegePublicId: targetTypeFilter === 'SECTION_STAFF' ? undefined : collegeFilter || undefined,
        status: statusFilter || undefined,
      }),
  });

  const conversationDetailQuery = useQuery({
    queryKey: ['section-messages', 'detail', selectedConvId],
    queryFn: () => collegeOperationsApi.getConversation(selectedConvId!),
    enabled: Boolean(selectedConvId),
  });

  const createConversationMutation = useMutation({
    mutationFn: () => {
      if (composeTarget === 'COLLEGE' && !composeForm.collegePublicId) {
        throw new Error('Please select a target college.');
      }
      if (composeTarget === 'SECTION_STAFF' && !composeForm.recipientUserPublicId) {
        throw new Error('Please select a Section Staff member.');
      }
      return collegeOperationsApi.createConversation({
        collegePublicId: composeTarget === 'COLLEGE' ? composeForm.collegePublicId : undefined,
        recipientUserPublicId:
          composeTarget === 'SECTION_STAFF' ? composeForm.recipientUserPublicId : undefined,
        sectionName: composeForm.sectionName.trim() || 'UG Admission Section',
        category: composeForm.category,
        priority: composeForm.priority,
        subject: composeForm.subject.trim(),
        body: composeForm.body.trim(),
      });
    },
    onSuccess: (created) => {
      toast.success(
        composeTarget === 'SECTION_STAFF'
          ? 'Message sent to Section Staff.'
          : 'Message sent to College.',
      );
      setComposeOpen(false);
      setComposeForm({
        collegePublicId: '',
        recipientUserPublicId: '',
        sectionName: 'UG Admission Section',
        category: 'GENERAL_ENQUIRY',
        priority: 'NORMAL',
        subject: '',
        body: '',
      });
      setSelectedConvId(created.publicId);
      queryClient.invalidateQueries({ queryKey: ['section-messages', 'list'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const replyMutation = useMutation({
    mutationFn: () =>
      collegeOperationsApi.replyToConversation(selectedConvId!, {
        body: replyBody.trim(),
        isInternalSectionNote: replyInternalNote,
        status: replyStatus || undefined,
      }),
    onSuccess: () => {
      toast.success(replyInternalNote ? 'Internal note saved.' : 'Reply sent.');
      setReplyBody('');
      setReplyInternalNote(false);
      setReplyStatus('');
      queryClient.invalidateQueries({ queryKey: ['section-messages', 'detail', selectedConvId] });
      queryClient.invalidateQueries({ queryKey: ['section-messages', 'list'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const conversations = conversationsQuery.data ?? [];
  const filteredConversations = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      return (
        c.subject.toLowerCase().includes(q) ||
        c.conversationCode.toLowerCase().includes(q) ||
        (c.college?.name || '').toLowerCase().includes(q) ||
        (c.college?.collegeCode || '').toLowerCase().includes(q) ||
        (c.recipientStaff?.fullName || '').toLowerCase().includes(q) ||
        (c.receiverLabel || '').toLowerCase().includes(q) ||
        (c.startedByName || '').toLowerCase().includes(q) ||
        (c.lastMessagePreview || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, search]);

  const activeDetail = conversationDetailQuery.data;

  const renderParticipantBadge = (c: ConversationSummaryItem) => {
    if (c.targetType === 'SECTION_STAFF' || c.recipientStaff) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
          <UserCog className="h-3 w-3" />
          Section Staff: {c.recipientStaff?.fullName || 'Staff'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
        <Building2 className="h-3 w-3" />
        {c.college?.name || 'College'}
        {c.college?.collegeCode ? ` (${c.college.collegeCode})` : ''}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Section Messages"
        description="Official communication desk between University Administration, Affiliated Colleges, and Section Staff — showing exact college, sender, and receiver for every thread."
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                conversationsQuery.refetch();
                if (selectedConvId) conversationDetailQuery.refetch();
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setComposeTarget('COLLEGE');
                setComposeOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New Message
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-3.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {(
              [
                { key: 'ALL', label: 'All Messages' },
                { key: 'COLLEGE', label: 'Colleges' },
                { key: 'SECTION_STAFF', label: 'Section Staff' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setTargetTypeFilter(opt.key);
                  if (opt.key === 'SECTION_STAFF') setCollegeFilter('');
                }}
                className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                  targetTypeFilter === opt.key
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {targetTypeFilter !== 'SECTION_STAFF' && (
            <select
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
              className="h-9 max-w-[240px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
            >
              <option value="">All Colleges</option>
              {(collegesQuery.data ?? []).map((col) => (
                <option key={col.publicId} value={col.publicId}>
                  {col.name} ({col.collegeCode})
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
          >
            <option value="">All Statuses</option>
            <option value="AWAITING_SECTION">Awaiting Section</option>
            <option value="AWAITING_COLLEGE">Awaiting College</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, college, receiver, sender, or code..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs focus:border-accent focus:outline-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Conversations List */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border py-3">
            <CardTitle className="text-sm">
              Conversations ({filteredConversations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-[68vh] divide-y divide-border overflow-y-auto p-0">
            {conversationsQuery.isLoading ? (
              <div className="p-4 space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-foreground-muted">
                <MessageSquare className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                No conversations match your filters. Click <strong>New Message</strong> to start one.
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = selectedConvId === c.publicId;
                return (
                  <button
                    key={c.publicId}
                    type="button"
                    onClick={() => setSelectedConvId(c.publicId)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-teal-50/70 border-l-4 border-l-teal-600'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {renderParticipantBadge(c)}
                        {c.unread && (
                          <span className="h-2 w-2 rounded-full bg-teal-600" title="Unread" />
                        )}
                      </div>
                      <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
                    </div>

                    <p className="mt-1.5 text-xs font-bold text-slate-900">{c.subject}</p>

                    <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-500">From:</span>{' '}
                        {c.startedByName || 'Unknown'}{' '}
                        {c.startedBySide ? `(${c.startedBySide})` : ''}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-500">To / Receiver:</span>{' '}
                        <span className="font-semibold text-slate-800">
                          {c.receiverLabel || c.sectionName}
                        </span>
                      </p>
                    </div>

                    {c.lastMessagePreview && (
                      <p className="mt-1.5 line-clamp-1 text-[11px] text-slate-500">
                        {c.lastMessagePreview}
                      </p>
                    )}

                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-mono">{c.conversationCode}</span>
                      <span>{formatDateTimeIST(c.lastMessageAt)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* RIGHT: Selected Thread Details & Reply */}
        <Card className="lg:col-span-7 flex flex-col">
          {!selectedConvId ? (
            <CardContent className="flex min-h-[55vh] flex-col items-center justify-center p-8 text-center text-xs text-foreground-muted">
              <MessageSquare className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">Select a conversation</p>
              <p className="mt-1 max-w-sm">
                Choose a thread on the left to view the full message history, see the college and receiver details, or post a reply.
              </p>
            </CardContent>
          ) : conversationDetailQuery.isLoading || !activeDetail ? (
            <CardContent className="p-6 space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-40 w-full" />
            </CardContent>
          ) : (
            <>
              {/* Thread Header with Explicit College + Sender + Receiver */}
              <CardHeader className="border-b border-border bg-slate-50/70 py-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-primary">
                        {activeDetail.conversationCode}
                      </span>
                      <Badge variant={statusBadgeVariant(activeDetail.status)}>
                        {activeDetail.status}
                      </Badge>
                      <Badge variant="muted">{activeDetail.category}</Badge>
                      <Badge variant="default">{activeDetail.priority}</Badge>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">
                      {activeDetail.subject}
                    </h3>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      {activeDetail.targetType === 'SECTION_STAFF' ? 'Channel' : 'College'}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {activeDetail.college
                        ? `${activeDetail.college.name}${
                            activeDetail.college.collegeCode
                              ? ` (${activeDetail.college.collegeCode})`
                              : ''
                          }`
                        : 'Direct Admin ↔ Section Staff'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Started By (Sender)
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {activeDetail.startedByName || '—'}
                    </p>
                    {activeDetail.startedByEmail && (
                      <p className="truncate text-[10px] text-slate-500">
                        {activeDetail.startedByEmail}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Receiver
                    </p>
                    <p className="mt-0.5 font-semibold text-teal-800">
                      {activeDetail.receiverLabel || activeDetail.sectionName}
                    </p>
                    {activeDetail.recipientStaff?.email && (
                      <p className="truncate text-[10px] text-slate-500">
                        {activeDetail.recipientStaff.email}
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>

              {/* Messages Feed */}
              <CardContent className="flex-1 max-h-[42vh] space-y-3 overflow-y-auto p-4">
                {activeDetail.messages.map((m) => {
                  const isSectionMsg = m.senderSide === 'SECTION';
                  return (
                    <div
                      key={m.publicId}
                      className={`rounded-xl border p-3 text-xs ${
                        m.isInternalSectionNote
                          ? 'border-amber-300 bg-amber-50/70'
                          : isSectionMsg
                            ? 'border-teal-200 bg-teal-50/40 ml-6'
                            : 'border-slate-200 bg-white mr-6'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900">{m.senderName}</span>
                          {m.senderEmail && (
                            <span className="text-[10px] text-slate-500">({m.senderEmail})</span>
                          )}
                          <Badge variant={isSectionMsg ? 'accent' : 'primary'}>
                            {isSectionMsg ? 'University / Section' : 'College'}
                          </Badge>
                          {m.isInternalSectionNote && (
                            <Badge variant="warning">
                              <Lock className="mr-1 h-3 w-3" />
                              Internal Note
                            </Badge>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {formatDateTimeIST(m.sentAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-slate-800">{m.body}</p>
                    </div>
                  );
                })}
              </CardContent>

              {/* Reply Box */}
              <div className="border-t border-border bg-slate-50/60 p-3.5 space-y-2.5">
                <textarea
                  rows={3}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write your reply..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs focus:border-accent focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {activeDetail.targetType !== 'SECTION_STAFF' && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
                        <input
                          type="checkbox"
                          checked={replyInternalNote}
                          onChange={(e) => setReplyInternalNote(e.target.checked)}
                        />
                        Internal Section Note (hidden from college)
                      </label>
                    )}
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value)}
                      className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
                    >
                      <option value="">Keep / Auto Status</option>
                      <option value="AWAITING_COLLEGE">Mark Awaiting College</option>
                      <option value="AWAITING_SECTION">Mark Awaiting Section</option>
                      <option value="RESOLVED">Mark Resolved</option>
                      <option value="CLOSED">Mark Closed</option>
                    </select>
                  </div>
                  <Button
                    size="sm"
                    loading={replyMutation.isPending}
                    disabled={!replyBody.trim()}
                    onClick={() => replyMutation.mutate()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Reply
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* COMPOSE NEW MESSAGE MODAL */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="New Section Message"
        description={
          isSectionOnly
            ? 'Send an official message to an affiliated College. (You can also reply directly to messages sent to you by Admin.)'
            : 'Send an official message to an affiliated College or directly to a Section Staff officer.'
        }
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createConversationMutation.mutate();
          }}
          className="space-y-3.5"
        >
          {/* Recipient Type Switcher — Super Admin / University Admin only */}
          {!isSectionOnly && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Send Message To *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setComposeTarget('COLLEGE')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    composeTarget === 'COLLEGE'
                      ? 'border-teal-500 bg-teal-50 text-teal-900 ring-1 ring-teal-500/30'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="h-4 w-4" />
                  Affiliated College
                </button>
                <button
                  type="button"
                  onClick={() => setComposeTarget('SECTION_STAFF')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    composeTarget === 'SECTION_STAFF'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500/30'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <UserCog className="h-4 w-4" />
                  Section Staff Officer
                </button>
              </div>
            </div>
          )}

          {isSectionOnly || composeTarget === 'COLLEGE' ? (
            <Select
              label="Select Receiver College *"
              value={composeForm.collegePublicId}
              onChange={(e) =>
                setComposeForm({ ...composeForm, collegePublicId: e.target.value })
              }
              required
            >
              <option value="">Choose college...</option>
              {(collegesQuery.data ?? []).map((col) => (
                <option key={col.publicId} value={col.publicId}>
                  {col.name} ({col.collegeCode})
                </option>
              ))}
            </Select>
          ) : (
            <Select
              label="Select Receiver Section Staff *"
              value={composeForm.recipientUserPublicId}
              onChange={(e) =>
                setComposeForm({ ...composeForm, recipientUserPublicId: e.target.value })
              }
              required
            >
              <option value="">Choose section staff...</option>
              {(staffRecipientsQuery.data ?? []).map((st) => (
                <option key={st.publicId} value={st.publicId}>
                  {st.fullName} {st.email ? `(${st.email})` : ''}
                </option>
              ))}
            </Select>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Category"
              value={composeForm.category}
              onChange={(e) => setComposeForm({ ...composeForm, category: e.target.value })}
            >
              <option value="GENERAL_ENQUIRY">General Enquiry</option>
              <option value="VERIFICATION_ISSUE">Verification Issue</option>
              <option value="DEFECT_MEMO_CLARIFICATION">Defect Memo Clarification</option>
              <option value="SEAT_VACANCY_QUERY">Seat / Vacancy Query</option>
              <option value="SPOT_ADMISSION_APPROVAL">Spot Admission Approval</option>
              <option value="TC_TRANSFER_ISSUE">TC / Transfer Issue</option>
            </Select>
            <Select
              label="Priority"
              value={composeForm.priority}
              onChange={(e) => setComposeForm({ ...composeForm, priority: e.target.value })}
            >
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </div>

          <Input
            label="Subject *"
            placeholder="e.g., Clarification regarding quota verification..."
            value={composeForm.subject}
            onChange={(e) => setComposeForm({ ...composeForm, subject: e.target.value })}
            required
          />

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">Message *</label>
            <textarea
              rows={4}
              value={composeForm.body}
              onChange={(e) => setComposeForm({ ...composeForm, body: e.target.value })}
              placeholder="Write your official message..."
              required
              className="w-full rounded-md border border-border bg-surface p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="secondary" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createConversationMutation.isPending}
              disabled={!composeForm.subject.trim() || !composeForm.body.trim()}
            >
              <Send className="h-3.5 w-3.5" />
              Send Message
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
