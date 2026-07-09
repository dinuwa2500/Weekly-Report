const { z } = require('zod');

/**
 * Reusable validation middleware that checks request payloads against a Zod schema.
 * Supports validation of body, query, and params.
 */
const validate = (schema) => (req, res, next) => {
  try {
    schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    next();
  } catch (error) {
    next(error); // Pass Zod validation error to global error handler
  }
};

// Helper for validating MongoDB Object ID strings
const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId format');

// Schema for User Registration
const createUserSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name cannot exceed 50 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address format'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(6, 'Password must be at least 6 characters'),
    role: z
      .enum(['team_member', 'manager'], {
        errorMap: () => ({ message: "Role must be either 'team_member' or 'manager'" }),
      })
      .default('team_member'),
  }),
});

// Schema for User Login
const loginUserSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address format'),
    password: z
      .string({ required_error: 'Password is required' }),
  }),
});

// Schema for Project Creation
const createProjectSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Project name is required' })
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(100, 'Project name cannot exceed 100 characters'),
    description: z
      .string()
      .trim()
      .max(500, 'Description cannot exceed 500 characters')
      .optional(),
    isActive: z
      .boolean()
      .optional()
      .default(true),
  }),
});

// Schema for Weekly Report Creation
const createReportSchema = z.object({
  body: z
    .object({
      user: objectIdSchema.describe('User ObjectId'),
      project: objectIdSchema.describe('Project ObjectId'),
      weekStartDate: z
        .string({ required_error: 'Week start date is required' })
        .refine((val) => !isNaN(Date.parse(val)), {
          message: 'Invalid week start date format',
        }),
      weekEndDate: z
        .string({ required_error: 'Week end date is required' })
        .refine((val) => !isNaN(Date.parse(val)), {
          message: 'Invalid week end date format',
        }),
      tasksCompleted: z
        .array(z.string().min(1, 'Task description cannot be empty'), {
          required_error: 'Tasks completed array is required',
        })
        .min(1, 'At least one completed task is required'),
      tasksPlanned: z
        .array(z.string(), {
          required_error: 'Tasks planned array is required',
        }),
      blockers: z
        .array(z.string(), {
          required_error: 'Blockers array is required',
        }),
      hoursWorked: z
        .number()
        .min(0, 'Hours worked cannot be negative')
        .max(168, 'Hours worked cannot exceed weekly limit (168)')
        .optional(),
      notes: z
        .string()
        .trim()
        .optional(),
      links: z
        .array(z.string().url('Invalid URL format in links'))
        .optional(),
      status: z
        .enum(['submitted', 'pending', 'late'], {
          errorMap: () => ({ message: "Status must be 'submitted', 'pending', or 'late'" }),
        })
        .optional()
        .default('submitted'),
    })
    .refine((data) => new Date(data.weekEndDate) >= new Date(data.weekStartDate), {
      message: 'Week end date must be greater than or equal to week start date',
      path: ['weekEndDate'],
    }),
});

module.exports = {
  validate,
  createUserSchema,
  loginUserSchema,
  createProjectSchema,
  createReportSchema,
};
