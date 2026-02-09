// Core Types for Vibe Coding Platform

export interface User {
  id: string
  email: string
  created_at: string
}

export interface Project {
  id: string
  user_id: string
  name: string
  description: string | null
  template_id: string | null
  created_at: string
  updated_at: string
}

export interface ProjectFile {
  id: string
  project_id: string
  user_id: string
  file_path: string
  file_content: string
  created_at: string
  updated_at: string
}

// Agentic Actions for FASE 2
export type AgenticActionType = 
  | 'CREATE_FILE'
  | 'UPDATE_FILE'
  | 'DELETE_FILE'
  | 'INSTALL_PACKAGE'
  | 'RUN_COMMAND'
  | 'EXPLAIN_CODE'

export interface AgenticAction {
  type: AgenticActionType
  payload: {
    file_path?: string
    content?: string
    package_name?: string
    command?: string
    code_snippet?: string
  }
  timestamp: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  actions?: AgenticAction[]
  timestamp: string
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Template Types
export interface Template {
  id: string
  name: string
  description: string
  files: TemplateFile[]
}

export interface TemplateFile {
  path: string
  content: string
}
