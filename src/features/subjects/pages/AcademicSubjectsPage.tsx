import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { level3Api } from '@/features/education-boards/api/level3.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function AcademicSubjectsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission(user, PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    subjectCode: '',
    subjectName: '',
    subjectCategory: 'SCIENCE',
    isLanguage: false,
    languageType: 'ENGLISH',
  });

  const query = useQuery({
    queryKey: ['academic-subjects'],
    queryFn: () => level3Api.listSubjects({ page: 1, limit: 100 }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      level3Api.createSubject({
        subjectCode: form.subjectCode,
        subjectName: form.subjectName,
        subjectCategory: form.subjectCategory,
        isLanguage: form.isLanguage,
        languageType: form.isLanguage ? form.languageType : null,
      }),
    onSuccess: () => {
      toast.success('Subject added to common master.');
      queryClient.invalidateQueries({ queryKey: ['academic-subjects'] });
      setOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Subject Master"
        description="Common qualifying-exam subject directory with explicit language classification (is_language & language_type)."
        actions={
          canManage && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Subject
            </Button>
          )
        }
      />

      <Card>
        {query.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Subject Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Language Classification</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(query.data?.items || []).map((s) => (
                  <tr key={s.publicId}>
                    <td className="px-4 py-3 font-mono text-xs">{s.subjectCode}</td>
                    <td className="px-4 py-3 font-medium">{s.subjectName}</td>
                    <td className="px-4 py-3 text-xs">{s.subjectCategory}</td>
                    <td className="px-4 py-3">
                      {s.isLanguage ? (
                        <Badge variant="accent">
                          Language · {s.languageType}
                        </Badge>
                      ) : (
                        <span className="text-xs text-foreground-muted">Non-language</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={s.isActive ? 'success' : 'muted'}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Common Subject">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Subject Code"
            placeholder="e.g., STAT"
            value={form.subjectCode}
            onChange={(e) => setForm({ ...form, subjectCode: e.target.value.toUpperCase() })}
            required
          />
          <Input
            label="Subject Name"
            placeholder="e.g., Statistics"
            value={form.subjectName}
            onChange={(e) => setForm({ ...form, subjectName: e.target.value })}
            required
          />
          <Select
            label="Category"
            value={form.subjectCategory}
            onChange={(e) => setForm({ ...form, subjectCategory: e.target.value })}
          >
            <option value="LANGUAGE">Language</option>
            <option value="SCIENCE">Science</option>
            <option value="COMMERCE">Commerce</option>
            <option value="HUMANITIES">Humanities</option>
            <option value="VOCATIONAL">Vocational</option>
            <option value="OTHER">Other</option>
          </Select>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={form.isLanguage}
              onChange={(e) => setForm({ ...form, isLanguage: e.target.checked })}
            />
            Is Language Subject (`is_language`)
          </label>

          {form.isLanguage && (
            <Select
              label="Language Type"
              value={form.languageType}
              onChange={(e) => setForm({ ...form, languageType: e.target.value })}
            >
              <option value="ENGLISH">ENGLISH</option>
              <option value="FIRST_LANGUAGE">FIRST_LANGUAGE</option>
              <option value="SECOND_LANGUAGE">SECOND_LANGUAGE</option>
              <option value="ADDITIONAL_LANGUAGE">ADDITIONAL_LANGUAGE</option>
              <option value="OTHER_LANGUAGE">OTHER_LANGUAGE</option>
            </Select>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Subject
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
