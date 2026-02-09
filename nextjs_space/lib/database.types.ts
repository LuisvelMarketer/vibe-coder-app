// Database Types for Supabase - FASE 2
// These types match the Supabase schema

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          template_id: string | null
          initial_prompt: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          template_id?: string | null
          initial_prompt?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          template_id?: string | null
          initial_prompt?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_files: {
        Row: {
          id: string
          project_id: string
          user_id: string
          file_path: string
          file_content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          user_id: string
          file_path: string
          file_content: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          user_id?: string
          file_path?: string
          file_content?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_snapshots: {
        Row: {
          id: string
          project_id: string
          user_id: string
          name: string
          files_snapshot: Json
          created_at: string
        }
        Insert: {
          id?: string
          project_id: string
          user_id: string
          name: string
          files_snapshot: Json
          created_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          user_id?: string
          name?: string
          files_snapshot?: Json
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Helper type for table names
export type TableName = keyof Database['public']['Tables']

// Helper types for table rows
export type Project = Database['public']['Tables']['projects']['Row']
export type ProjectFile = Database['public']['Tables']['project_files']['Row']
export type ProjectSnapshot = Database['public']['Tables']['project_snapshots']['Row']
