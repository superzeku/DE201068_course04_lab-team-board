import { z } from 'zod';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;

const assigneeSchema = z
  .string()
  .trim()
  .max(40, 'Assignee must be at most 40 characters')
  .transform((val) => (val.length === 0 ? null : val));

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .max(80, 'Title must be at most 80 characters'),
  status: z.enum(TASK_STATUSES).optional().default('todo'),
  assignee: assigneeSchema.nullable().optional().default(null),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title is required')
      .max(80, 'Title must be at most 80 characters')
      .optional(),
    status: z.enum(TASK_STATUSES).optional(),
    assignee: assigneeSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });
