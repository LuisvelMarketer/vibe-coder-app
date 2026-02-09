// Agentic Actions Parser - FASE 2 Implementation
// Parses and executes agentic actions from LLM responses

import type { AgenticAction, AgenticActionType } from '../types'

// Action patterns for parsing LLM responses
const ACTION_PATTERNS: Record<AgenticActionType, RegExp> = {
  CREATE_FILE: /```create_file:([\w\/._\-]+)\n([\s\S]*?)```/g,
  UPDATE_FILE: /```update_file:([\w\/._\-]+)\n([\s\S]*?)```/g,
  DELETE_FILE: /```delete_file:([\w\/._\-]+)```/g,
  INSTALL_PACKAGE: /```install:([\w@\/._\-]+)```/g,
  RUN_COMMAND: /```run:(.+)```/g,
  EXPLAIN_CODE: /```explain\n([\s\S]*?)```/g,
}

// Parse LLM response for agentic actions
export function parseActions(response: string): AgenticAction[] {
  const actions: AgenticAction[] = []
  const timestamp = new Date().toISOString()
  
  // Parse CREATE_FILE actions
  let match
  const createPattern = /```create_file:([\w\/._\-]+)\n([\s\S]*?)```/g
  while ((match = createPattern.exec(response)) !== null) {
    actions.push({
      type: 'CREATE_FILE',
      payload: {
        file_path: match[1].trim(),
        content: match[2]
      },
      timestamp
    })
  }
  
  // Parse UPDATE_FILE actions
  const updatePattern = /```update_file:([\w\/._\-]+)\n([\s\S]*?)```/g
  while ((match = updatePattern.exec(response)) !== null) {
    actions.push({
      type: 'UPDATE_FILE',
      payload: {
        file_path: match[1].trim(),
        content: match[2]
      },
      timestamp
    })
  }
  
  // Parse DELETE_FILE actions
  const deletePattern = /```delete_file:([\w\/._\-]+)```/g
  while ((match = deletePattern.exec(response)) !== null) {
    actions.push({
      type: 'DELETE_FILE',
      payload: {
        file_path: match[1].trim()
      },
      timestamp
    })
  }
  
  // Parse INSTALL_PACKAGE actions
  const installPattern = /```install:([\w@\/._\-]+)```/g
  while ((match = installPattern.exec(response)) !== null) {
    actions.push({
      type: 'INSTALL_PACKAGE',
      payload: {
        package_name: match[1].trim()
      },
      timestamp
    })
  }
  
  return actions
}

// Execute a parsed action against the project
export async function executeAction(
  action: AgenticAction,
  projectId: string,
  userId: string,
  baseUrl: string
): Promise<{ success: boolean; error?: string; data?: unknown }> {
  try {
    switch (action.type) {
      case 'CREATE_FILE':
      case 'UPDATE_FILE': {
        const response = await fetch(`${baseUrl}/api/projects/${projectId}/files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file_path: action.payload.file_path,
            file_content: action.payload.content
          }),
          credentials: 'include'
        })
        
        if (!response.ok) {
          const error = await response.json()
          return { success: false, error: error.error || 'Failed to save file' }
        }
        
        return { success: true, data: await response.json() }
      }
      
      case 'DELETE_FILE': {
        const response = await fetch(
          `${baseUrl}/api/projects/${projectId}/files?path=${encodeURIComponent(action.payload.file_path || '')}`,
          {
            method: 'DELETE',
            credentials: 'include'
          }
        )
        
        if (!response.ok) {
          const error = await response.json()
          return { success: false, error: error.error || 'Failed to delete file' }
        }
        
        return { success: true }
      }
      
      case 'INSTALL_PACKAGE': {
        // For Sandpack preview, we track packages but don't actually install
        return { 
          success: true, 
          data: { 
            message: `Package ${action.payload.package_name} will be available in preview`,
            package: action.payload.package_name
          } 
        }
      }
      
      default:
        return { success: true }
    }
  } catch (error) {
    console.error('Action execution error:', error)
    return { success: false, error: 'Failed to execute action' }
  }
}

// Get clean response without action blocks (for display)
export function getCleanResponse(response: string): string {
  let clean = response
  
  // Remove action blocks but keep the path info
  clean = clean.replace(/```create_file:([\w\/._\-]+)\n[\s\S]*?```/g, '\n📄 **Archivo creado:** `$1`\n')
  clean = clean.replace(/```update_file:([\w\/._\-]+)\n[\s\S]*?```/g, '\n📝 **Archivo actualizado:** `$1`\n')
  clean = clean.replace(/```delete_file:([\w\/._\-]+)```/g, '\n🗑️ **Archivo eliminado:** `$1`\n')
  clean = clean.replace(/```install:([\w@\/._\-]+)```/g, '\n📦 **Paquete instalado:** `$1`\n')
  
  return clean.trim()
}

export { ACTION_PATTERNS }
