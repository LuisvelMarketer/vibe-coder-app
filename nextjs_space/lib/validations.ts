import { z } from 'zod'

// Project validations
export const createProjectSchema = z.object({
  name: z.string()
    .min(1, 'Project name is required')
    .max(100, 'Project name must be 100 characters or less')
    .regex(/^[a-zA-Z0-9\s\-_]+$/, 'Project name can only contain letters, numbers, spaces, hyphens, and underscores'),
  description: z.string().max(500, 'Description must be 500 characters or less').optional(),
  template_id: z.string().uuid().optional(),
})

export const updateProjectSchema = z.object({
  name: z.string()
    .min(1, 'Project name is required')
    .max(100, 'Project name must be 100 characters or less')
    .regex(/^[a-zA-Z0-9\s\-_]+$/, 'Project name can only contain letters, numbers, spaces, hyphens, and underscores')
    .optional(),
  description: z.string().max(500, 'Description must be 500 characters or less').optional(),
})

// File validations
export const createFileSchema = z.object({
  file_path: z.string()
    .min(1, 'File path is required')
    .max(500, 'File path must be 500 characters or less')
    .regex(/^[a-zA-Z0-9\/\-_.]+$/, 'Invalid file path'),
  file_content: z.string().max(1000000, 'File content must be 1MB or less'),
})

export const updateFileSchema = z.object({
  file_content: z.string().max(1000000, 'File content must be 1MB or less'),
})

// Auth validations
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

// Chat validation for FASE 2
export const chatMessageSchema = z.object({
  message: z.string().min(1, 'Message is required').max(10000, 'Message too long'),
  project_id: z.string().uuid('Invalid project ID'),
})

// UUID validation helper
export const uuidSchema = z.string().uuid('Invalid ID format')

export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>
export type CreateFileInput = z.infer<typeof createFileSchema>
export type UpdateFileInput = z.infer<typeof updateFileSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type SignupInput = z.infer<typeof signupSchema>
export type ChatMessageInput = z.infer<typeof chatMessageSchema>
