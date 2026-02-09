// Input Validations with Zod - FASE 2

import { z } from 'zod'

// UUID validation
export const uuidSchema = z.string().uuid('Invalid UUID format')

// Project validations
export const createProjectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(100, 'Project name must be less than 100 characters')
    .regex(/^[a-zA-Z0-9\s\-_áéíóúÁÉÍÓÚñÑ]+$/, 'Project name contains invalid characters'),
  description: z
    .string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
  template_id: z.string().optional(),
  initial_prompt: z
    .string()
    .max(10000, 'Initial prompt must be less than 10,000 characters')
    .optional(),
})

export const updateProjectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(100, 'Project name must be less than 100 characters')
    .regex(/^[a-zA-Z0-9\s\-_áéíóúÁÉÍÓÚñÑ]+$/, 'Project name contains invalid characters')
    .optional(),
  description: z
    .string()
    .max(500, 'Description must be less than 500 characters')
    .nullable()
    .optional(),
})

// File validations
export const createFileSchema = z.object({
  file_path: z
    .string()
    .min(1, 'File path is required')
    .max(255, 'File path must be less than 255 characters')
    .regex(/^[a-zA-Z0-9\/._\-]+$/, 'File path contains invalid characters'),
  file_content: z
    .string()
    .max(1000000, 'File content must be less than 1MB'),
})

export const updateFileSchema = z.object({
  file_content: z
    .string()
    .max(1000000, 'File content must be less than 1MB'),
})

// Auth validations
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
})

// Chat validations - FASE 2
export const chatMessageSchema = z.object({
  message: z
    .string()
    .min(1, 'Message is required')
    .max(10000, 'Message must be less than 10,000 characters'),
  project_id: uuidSchema,
  conversation_history: z.array(z.object({
    id: z.string(),
    role: z.enum(['user', 'assistant', 'system']),
    content: z.string(),
    timestamp: z.string()
  })).optional().default([]),
})

// Snapshot validations - FASE 2
export const createSnapshotSchema = z.object({
  name: z
    .string()
    .min(1, 'Snapshot name is required')
    .max(100, 'Snapshot name must be less than 100 characters'),
  project_id: uuidSchema,
})
