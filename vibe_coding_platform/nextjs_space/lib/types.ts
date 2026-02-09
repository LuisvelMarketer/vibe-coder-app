// Core Types for Vibe Coding Platform - FASE 3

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

// Project Snapshot for versioning
export interface ProjectSnapshot {
  id: string
  project_id: string
  user_id: string
  name: string
  files_snapshot: ProjectFile[]
  created_at: string
}

// Agentic Actions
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
    old_content?: string // For diff viewing
    package_name?: string
    command?: string
    code_snippet?: string
  }
  timestamp: string
  executed?: boolean
  result?: {
    success: boolean
    error?: string
  }
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  actions?: AgenticAction[]
  timestamp: string
  isStreaming?: boolean
  tokensUsed?: number
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Template Types - FASE 3
export interface Template {
  id: string
  name: string
  description: string
  icon?: string
  category?: string
  files: TemplateFile[]
}

export interface TemplateFile {
  path: string
  content: string
}

// Sandpack file format
export interface SandpackFile {
  code: string
  hidden?: boolean
  active?: boolean
  readOnly?: boolean
}

export type SandpackFiles = Record<string, SandpackFile | string>

// Chat state for the panel
export interface ChatState {
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
}

// Token tracking - FASE 3
export interface TokenUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  estimatedCost: number // In USD
}

export interface SessionStats {
  totalTokens: number
  totalCost: number
  messageCount: number
  filesCreated: number
  filesUpdated: number
}

// File change tracking for diff - FASE 3
export interface FileChange {
  path: string
  oldContent: string
  newContent: string
  type: 'create' | 'update' | 'delete'
}

export interface PendingChanges {
  changes: FileChange[]
  messageId: string
}
