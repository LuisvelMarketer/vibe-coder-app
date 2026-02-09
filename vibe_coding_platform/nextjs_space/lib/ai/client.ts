// RouteLLM Client - FASE 2 Implementation
// Handles communication with RouteLLM API (Abacus.AI)

import type { ChatMessage } from '../types'

export interface RouteLLMMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ChatCompletionRequest {
  messages: RouteLLMMessage[]
  model?: string
  stream?: boolean
  temperature?: number
  max_tokens?: number
  response_format?: { type: 'json_object' | 'text' }
}

export interface ChatCompletionResponse {
  id: string
  choices: {
    index: number
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }[]
  model: string
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

// Model selection based on task complexity
export function selectModel(prompt: string): string {
  const complexKeywords = [
    'refactor', 'architecture', 'design pattern', 'optimize',
    'complex', 'advanced', 'full application', 'complete',
    'security', 'authentication', 'database schema',
    'multiple files', 'entire project'
  ]
  
  const isComplex = complexKeywords.some(keyword => 
    prompt.toLowerCase().includes(keyword)
  )
  
  // Use Claude for complex tasks, GPT-4o-mini for quick tasks
  return isComplex ? 'claude-sonnet-4-20250514' : 'gpt-4.1-mini'
}

// System prompt for agentic code generation
export const SYSTEM_PROMPT = `Eres un asistente de desarrollo agéntico experto. Tu trabajo es ayudar a los usuarios a crear y modificar código.

Cuando necesites crear o modificar archivos, usa EXACTAMENTE este formato:

1. Para CREAR un archivo nuevo:
\`\`\`create_file:ruta/del/archivo.ext
contenido del archivo aquí
\`\`\`

2. Para ACTUALIZAR un archivo existente:
\`\`\`update_file:ruta/del/archivo.ext
contenido completo actualizado
\`\`\`

3. Para ELIMINAR un archivo:
\`\`\`delete_file:ruta/del/archivo.ext\`\`\`

4. Para INSTALAR un paquete:
\`\`\`install:nombre-del-paquete\`\`\`

Reglas importantes:
- Siempre proporciona código completo y funcional
- Usa TypeScript cuando sea posible
- Incluye comentarios explicativos
- Sigue las mejores prácticas de React/Next.js
- Si el usuario pide explicaciones, explica antes de mostrar el código
- Responde en español si el usuario escribe en español

Eres parte de la plataforma Vibe Coding, diseñada para desarrollo seguro y profesional.`

// Build messages array for API call
export function buildMessages(
  userMessage: string,
  conversationHistory: ChatMessage[],
  projectFiles: { path: string; content: string }[] = []
): RouteLLMMessage[] {
  const messages: RouteLLMMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT }
  ]
  
  // Add project context if files exist
  if (projectFiles.length > 0) {
    const fileContext = projectFiles
      .slice(0, 10) // Limit to 10 files for context
      .map(f => `--- ${f.path} ---\n${f.content}`)
      .join('\n\n')
    
    messages.push({
      role: 'system',
      content: `Archivos del proyecto actual:\n\n${fileContext}`
    })
  }
  
  // Add conversation history (last 10 messages)
  const recentHistory = conversationHistory.slice(-10)
  for (const msg of recentHistory) {
    messages.push({
      role: msg.role as 'user' | 'assistant',
      content: msg.content
    })
  }
  
  // Add current user message
  messages.push({ role: 'user', content: userMessage })
  
  return messages
}
