// Agentic Actions Parser - FASE 2 Implementation (Updated for JSON format)
// Parses and executes agentic actions from LLM responses

import type { AgenticAction, AgenticActionType } from '../types'

// JSON response structure from LLM
export interface LLMJsonResponse {
  thinking: string
  actions: LLMAction[]
  summary: string
}

export interface LLMAction {
  type: 'CREATE_FILE' | 'UPDATE_FILE' | 'DELETE_FILE' | 'INSTALL_PACKAGE'
  path?: string
  content?: string
  package?: string
  description?: string
}

// Action patterns for parsing LLM responses (legacy format support)
const ACTION_PATTERNS: Record<AgenticActionType, RegExp> = {
  CREATE_FILE: /```create_file:([\w\/._\-]+)\n([\s\S]*?)```/g,
  UPDATE_FILE: /```update_file:([\w\/._\-]+)\n([\s\S]*?)```/g,
  DELETE_FILE: /```delete_file:([\w\/._\-]+)```/g,
  INSTALL_PACKAGE: /```install:([\w@\/._\-]+)```/g,
  RUN_COMMAND: /```run:(.+)```/g,
  EXPLAIN_CODE: /```explain\n([\s\S]*?)```/g,
}

// Extract JSON from response (handles ```json blocks)
export function extractJsonFromResponse(response: string): LLMJsonResponse | null {
  try {
    // Try to extract JSON from markdown code block
    const jsonMatch = response.match(/```json\s*([\s\S]*?)```/)
    if (jsonMatch && jsonMatch[1]) {
      const jsonStr = jsonMatch[1].trim()
      return JSON.parse(jsonStr) as LLMJsonResponse
    }
    
    // Try to parse entire response as JSON
    const trimmed = response.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      return JSON.parse(trimmed) as LLMJsonResponse
    }
    
    return null
  } catch (error) {
    console.error('Failed to parse JSON response:', error)
    return null
  }
}

// Parse LLM response for agentic actions (supports both JSON and legacy formats)
export function parseActions(response: string): AgenticAction[] {
  const timestamp = new Date().toISOString()
  
  // First try JSON format
  const jsonResponse = extractJsonFromResponse(response)
  if (jsonResponse && jsonResponse.actions && Array.isArray(jsonResponse.actions)) {
    return jsonResponse.actions.map((action: LLMAction) => {
      if (action.type === 'DELETE_FILE') {
        return {
          type: action.type as AgenticActionType,
          payload: {
            file_path: action.path || ''
          },
          timestamp
        }
      } else if (action.type === 'INSTALL_PACKAGE') {
        return {
          type: action.type as AgenticActionType,
          payload: {
            package_name: action.package || ''
          },
          timestamp
        }
      } else {
        return {
          type: action.type as AgenticActionType,
          payload: {
            file_path: action.path || '',
            content: action.content || ''
          },
          timestamp
        }
      }
    })
  }
  
  // Fallback to legacy text format parsing
  return parseLegacyActions(response)
}

// Parse legacy text format (backward compatibility)
function parseLegacyActions(response: string): AgenticAction[] {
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
  // First try to extract from JSON format
  const jsonResponse = extractJsonFromResponse(response)
  if (jsonResponse) {
    let display = ''
    
    if (jsonResponse.thinking) {
      display += `💭 ${jsonResponse.thinking}\n\n`
    }
    
    if (jsonResponse.actions && jsonResponse.actions.length > 0) {
      for (const action of jsonResponse.actions) {
        const icons: Record<string, string> = {
          CREATE_FILE: '📄',
          UPDATE_FILE: '📝',
          DELETE_FILE: '🗑️',
          INSTALL_PACKAGE: '📦'
        }
        const icon = icons[action.type] || '🔧'
        const path = action.path || action.package || ''
        const desc = action.description ? ` - ${action.description}` : ''
        display += `${icon} **${action.type}:** \`${path}\`${desc}\n`
      }
      display += '\n'
    }
    
    if (jsonResponse.summary) {
      display += jsonResponse.summary
    }
    
    return display.trim()
  }
  
  // Fallback to legacy format cleaning
  let clean = response
  clean = clean.replace(/```create_file:([\w\/._\-]+)\n[\s\S]*?```/g, '\n📄 **Archivo creado:** `$1`\n')
  clean = clean.replace(/```update_file:([\w\/._\-]+)\n[\s\S]*?```/g, '\n📝 **Archivo actualizado:** `$1`\n')
  clean = clean.replace(/```delete_file:([\w\/._\-]+)```/g, '\n🗑️ **Archivo eliminado:** `$1`\n')
  clean = clean.replace(/```install:([\w@\/._\-]+)```/g, '\n📦 **Paquete instalado:** `$1`\n')
  
  return clean.trim()
}

// Get streaming display content (shows partial JSON nicely)
export function getStreamingDisplay(partialContent: string): string {
  // Try to show thinking if available
  const thinkingMatch = partialContent.match(/"thinking"\s*:\s*"([^"]*)"/)
  if (thinkingMatch) {
    return `💭 ${thinkingMatch[1]}...`
  }
  
  // Show that we're generating
  if (partialContent.includes('"actions"')) {
    return '⚡ Generando acciones de código...'
  }
  
  // If it looks like JSON is starting
  if (partialContent.includes('```json')) {
    return '🔄 Procesando respuesta...'
  }
  
  // Otherwise show partial content
  return partialContent.length > 200 
    ? partialContent.substring(0, 200) + '...' 
    : partialContent
}

export { ACTION_PATTERNS }
