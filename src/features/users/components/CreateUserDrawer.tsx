import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usersApi } from '../api/users.api';
import {
  createUserSchema,
  type CreateUserFormValues,
} from '../schemas/user.schema';
import type { RoleListItem } from '@/features/roles-permissions/api/roles-permissions.api';
import { ROLE_CODES } from '@/constants/permissions';
import { useAuth } from '@/app/providers/AuthProvider';
import { isSuperAdmin } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { Drawer } from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface CreateUserDrawerProps {
  open: boolean;
  onClose: () => void;
  roles: RoleListItem[];
}

export function CreateUserDrawer({
  open,
  onClose,
  roles,
}: CreateUserDrawerProps) {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const actorIsSuperAdmin = isSuperAdmin(currentUser);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      fullName: '',
      email: '',
      mobile: '',
      password: '',
      roleCodes: [],
    },
  });

  const selectedRoles = watch('roleCodes') || [];

  const createMutation = useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => {
      toast.success('User account created successfully.');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      reset();
      onClose();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });

  const toggleRole = (code: string) => {
    const next = selectedRoles.includes(code)
      ? selectedRoles.filter((c) => c !== code)
      : [...selectedRoles, code];
    setValue('roleCodes', next, { shouldValidate: true });
  };

  const onSubmit = (values: CreateUserFormValues) => {
    createMutation.mutate({
      fullName: values.fullName,
      email: values.email || undefined,
      mobile: values.mobile || undefined,
      password: values.password,
      roleCodes: values.roleCodes,
    });
  };

  const assignableRoles = roles.filter(
    (r) => r.isActive && (actorIsSuperAdmin || r.code !== ROLE_CODES.SUPER_ADMIN),
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Create User Account"
      description="Provision a new authorized portal user and assign one or more roles."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Full Name"
          placeholder="e.g., Dr. Priya Nair"
          error={errors.fullName?.message}
          {...register('fullName')}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="user@kannuruniversity.ac.in"
          helperText="Required if mobile number is left blank."
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Mobile Number"
          placeholder="9876543210"
          error={errors.mobile?.message}
          {...register('mobile')}
        />

        <Input
          label="Initial Password"
          type="password"
          helperText="Minimum 10 characters. User can change this after signing in."
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Assign Roles</p>
          <div className="space-y-2 rounded-md border border-border p-3">
            {assignableRoles.map((role) => (
              <label
                key={role.publicId}
                className="flex cursor-pointer items-start gap-2.5 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(role.code)}
                  onChange={() => toggleRole(role.code)}
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <span>
                  <span className="font-medium text-foreground">{role.name}</span>
                  <span className="ml-1.5 text-xs text-foreground-muted">
                    ({role.code})
                  </span>
                  {role.description && (
                    <span className="block text-xs text-foreground-muted">
                      {role.description}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
          {errors.roleCodes && (
            <p className="text-xs text-status-danger" role="alert">
              {errors.roleCodes.message}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={createMutation.isPending}>
            Create User
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
