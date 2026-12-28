import { z } from 'zod';

export const academicYearSchema = z
  .object({
    name: z.string().trim().min(2, 'Academic year name is required.'),
    code: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z0-9_-]+$/,
        'Code may contain only letters, numbers, hyphens, and underscores.',
      ),
    startDate: z.string().min(1, 'Start date is required.'),
    endDate: z.string().min(1, 'End date is required.'),
  })
  .refine((data) => new Date(data.startDate) < new Date(data.endDate), {
    message: 'Start date must be strictly before end date.',
    path: ['endDate'],
  });

export type AcademicYearFormValues = z.infer<typeof academicYearSchema>;
