import { z } from 'zod';

export const taskSchema = z.object({
  title: z.string().trim()
    .min(3, 'Task title must contain at least 3 characters.')
    .max(80, 'Task title cannot exceed 80 characters.'),
  description: z.string().trim()
    .max(300, 'Description cannot exceed 300 characters.')
    .optional()
    .or(z.literal('')),
  priority: z.enum(['Low', 'Medium', 'High']),
  status: z.enum(['To do', 'In progress', 'Review', 'Done']),
  dueDate: z.string().min(1, 'Please choose a due date.')
    .refine(value => !Number.isNaN(Date.parse(value)), 'Enter a valid date.')
    .refine(value => value >= new Date().toISOString().slice(0, 10), 'Due date cannot be in the past.'),
  assignee: z.string().trim().min(2, 'Assignee must contain at least 2 characters.').max(30, 'Assignee is too long.'),
  tag: z.string().trim().min(2, 'Add a category (at least 2 characters).').max(24, 'Category is too long.')
});

export function validateTask(values, { allowPastDueDate = false } = {}) {
  if (allowPastDueDate && values.dueDate < new Date().toISOString().slice(0, 10)) {
    const result = taskSchema.safeParse({ ...values, dueDate: new Date().toISOString().slice(0, 10) });
    return result.success
      ? { ...result, data: { ...result.data, dueDate: values.dueDate } }
      : result;
  }
  return taskSchema.safeParse(values);
}
