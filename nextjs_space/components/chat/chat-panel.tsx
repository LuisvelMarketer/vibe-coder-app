'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot, User, Loader2, Sparkles, AlertCircle, CheckCircle2, FileCode, Trash2, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { DiffViewer } from '@/components/diff-viewer'
import { TokenTracker, useSessionStats } from '@/components/token-tracker'
import type { ChatMessage, AgenticAction, FileChange, PendingChanges, SessionStats } from '@/lib/types'
import { parseActions, getCleanResponse, getStreamingDisplay, extractJsonFromResponse } from '@/lib/ai/actions'

interface ChatPanelProps {
  projectId?: string
  onFilesChanged?: () => void
  existingFiles?: Map<string, string>
  onRealtimeFileUpdate?: (path: string, content: string) => void // For real-time Sandpack updates
  initialPrompt?: string // Auto-send this prompt on mount
}

export function ChatPanel({ projectId, onFilesChanged, existingFiles = new Map(), onRealtimeFileUpdate, initialPrompt }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [pendingChanges, setPendingChanges] = useState<PendingChanges | null>(null)
  const [isApplyingChanges, setIsApplyingChanges] = useState(false)
  const [filesMap, setFilesMap] = useState<Map<string, string>>(existingFiles)
  const [realtimeFiles, setRealtimeFiles] = useState<Map<string, string>>(new Map()) // For real-time preview
  const [hasProcessedInitialPrompt, setHasProcessedInitialPrompt] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  const { stats, addTokens, addMessage, addFileCreated, addFileUpdated, resetStats } = useSessionStats()
  
  // Parse partial JSON during streaming to extract files for real-time preview
  const parseRealtimeFiles = useCallback((content: string) => {
    try {
      const jsonResponse = extractJsonFromResponse(content)
      if (jsonResponse && jsonResponse.actions) {
        const newFiles = new Map<string, string>()
        for (const action of jsonResponse.actions) {
          if ((action.type === 'CREATE_FILE' || action.type === 'UPDATE_FILE') && action.path && action.content) {
            newFiles.set(action.path, action.content)
            // Call real-time update callback
            onRealtimeFileUpdate?.(action.path, action.content)
          }
        }
        if (newFiles.size > 0) {
          setRealtimeFiles(newFiles)
        }
      }
    } catch {
      // Partial JSON, skip
    }
  }, [onRealtimeFileUpdate])

  // Fetch existing files when projectId changes
  useEffect(() => {
    const fetchFiles = async () => {
      if (!projectId) return
      try {
        const response = await fetch(`/api/projects/${projectId}/files`)
        const data = await response.json()
        if (data.success && data.data) {
          const map = new Map<string, string>()
          for (const file of data.data) {
            map.set(file.file_path, file.file_content)
          }
          setFilesMap(map)
        }
      } catch (error) {
        console.error('Failed to fetch files:', error)
      }
    }
    fetchFiles()
  }, [projectId])
  
  // Auto-send initial prompt if provided
  useEffect(() => {
    if (initialPrompt && projectId && !hasProcessedInitialPrompt && !isLoading) {
      setHasProcessedInitialPrompt(true)
      // Small delay to ensure component is fully mounted
      const timer = setTimeout(() => {
        setInput(initialPrompt)
        // Trigger the submit programmatically
        const submitEvent = new Event('submit', { cancelable: true, bubbles: true })
        const form = document.querySelector('form')
        if (form) {
          // Set input and then submit
          setInput(initialPrompt)
        }
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [initialPrompt, projectId, hasProcessedInitialPrompt, isLoading])
  
  // Effect to actually send when input is set from initialPrompt
  useEffect(() => {
    if (hasProcessedInitialPrompt && input === initialPrompt && initialPrompt && !isLoading && messages.length === 0) {
      // Auto submit the initial prompt
      const autoSubmit = async () => {
        const userMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'user',
          content: initialPrompt.trim(),
          timestamp: new Date().toISOString()
        }

        setMessages(prev => [...prev, userMessage])
        setInput('')
        setIsLoading(true)
        setStreamingContent('')
        addMessage()

        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: userMessage.content,
              project_id: projectId,
              conversation_history: []
            })
          })

          if (!response.ok) {
            throw new Error('Failed to send message')
          }

          const reader = response.body?.getReader()
          const decoder = new TextDecoder()
          let fullContent = ''
          let partialRead = ''

          while (true) {
            const { done, value } = await reader!.read()
            if (done) break

            partialRead += decoder.decode(value, { stream: true })
            const lines = partialRead.split('\n')
            partialRead = lines.pop() || ''

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6)
                try {
                  const parsed = JSON.parse(data)
                  
                  if (parsed.type === 'chunk') {
                    fullContent += parsed.content
                    setStreamingContent(fullContent)
                    parseRealtimeFiles(fullContent)
                  } else if (parsed.type === 'done') {
                    const actions: AgenticAction[] = parsed.actions || []
                    const fileChanges = extractFileChanges(actions)
                    
                    const promptTokens = Math.ceil(userMessage.content.length / 4)
                    const completionTokens = Math.ceil(fullContent.length / 4)
                    addTokens(promptTokens, completionTokens)
                    
                    const assistantMessage: ChatMessage = {
                      id: crypto.randomUUID(),
                      role: 'assistant',
                      content: parsed.content,
                      actions: actions,
                      timestamp: new Date().toISOString(),
                      tokensUsed: promptTokens + completionTokens
                    }
                    
                    setMessages(prev => [...prev, assistantMessage])
                    setStreamingContent('')
                    
                    if (fileChanges.length > 0) {
                      setPendingChanges({
                        changes: fileChanges,
                        messageId: assistantMessage.id
                      })
                    }
                  } else if (parsed.type === 'error') {
                    throw new Error(parsed.error)
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            }
          }
        } catch (error) {
          console.error('Auto-chat error:', error)
          const errorMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: '❌ Error al procesar tu mensaje. Por favor, inténtalo de nuevo.',
            timestamp: new Date().toISOString()
          }
          setMessages(prev => [...prev, errorMessage])
          setStreamingContent('')
        } finally {
          setIsLoading(false)
        }
      }
      
      autoSubmit()
    }
  }, [hasProcessedInitialPrompt, input, initialPrompt, isLoading, messages.length, projectId, addMessage, addTokens, parseRealtimeFiles])

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, streamingContent, pendingChanges, scrollToBottom])

  const extractFileChanges = (actions: AgenticAction[]): FileChange[] => {
    const changes: FileChange[] = []
    
    for (const action of actions) {
      if (action.type === 'CREATE_FILE' && action.payload.file_path) {
        changes.push({
          path: action.payload.file_path,
          oldContent: filesMap.get(action.payload.file_path) || '',
          newContent: action.payload.content || '',
          type: filesMap.has(action.payload.file_path) ? 'update' : 'create'
        })
      } else if (action.type === 'UPDATE_FILE' && action.payload.file_path) {
        changes.push({
          path: action.payload.file_path,
          oldContent: filesMap.get(action.payload.file_path) || '',
          newContent: action.payload.content || '',
          type: 'update'
        })
      } else if (action.type === 'DELETE_FILE' && action.payload.file_path) {
        changes.push({
          path: action.payload.file_path,
          oldContent: filesMap.get(action.payload.file_path) || '',
          newContent: '',
          type: 'delete'
        })
      }
    }
    
    return changes
  }

  const applyChanges = async (changes: FileChange[]) => {
    setIsApplyingChanges(true)
    
    try {
      for (const change of changes) {
        if (change.type === 'delete') {
          await fetch(`/api/projects/${projectId}/files?path=${encodeURIComponent(change.path)}`, {
            method: 'DELETE'
          })
          filesMap.delete(change.path)
        } else {
          await fetch(`/api/projects/${projectId}/files`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              file_path: change.path,
              file_content: change.newContent
            })
          })
          filesMap.set(change.path, change.newContent)
          
          if (change.type === 'create') {
            addFileCreated()
          } else {
            addFileUpdated()
          }
        }
      }
      
      setFilesMap(new Map(filesMap))
      setPendingChanges(null)
      onFilesChanged?.()
    } catch (error) {
      console.error('Failed to apply changes:', error)
    } finally {
      setIsApplyingChanges(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!input.trim() || isLoading || !projectId) return

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)
    setStreamingContent('')
    addMessage()

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          project_id: projectId,
          conversation_history: messages.slice(-10)
        })
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''
      let partialRead = ''

      while (true) {
        const { done, value } = await reader!.read()
        if (done) break

        partialRead += decoder.decode(value, { stream: true })
        const lines = partialRead.split('\n')
        partialRead = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            try {
              const parsed = JSON.parse(data)
              
              if (parsed.type === 'chunk') {
                fullContent += parsed.content
                setStreamingContent(fullContent)
                // Try to parse files in real-time for preview
                parseRealtimeFiles(fullContent)
              } else if (parsed.type === 'done') {
                // Parse actions from complete response
                const actions: AgenticAction[] = parsed.actions || []
                const fileChanges = extractFileChanges(actions)
                
                // Estimate tokens (rough approximation)
                const promptTokens = Math.ceil(userMessage.content.length / 4)
                const completionTokens = Math.ceil(fullContent.length / 4)
                addTokens(promptTokens, completionTokens)
                
                const assistantMessage: ChatMessage = {
                  id: crypto.randomUUID(),
                  role: 'assistant',
                  content: parsed.content,
                  actions: actions,
                  timestamp: new Date().toISOString(),
                  tokensUsed: promptTokens + completionTokens
                }
                
                setMessages(prev => [...prev, assistantMessage])
                setStreamingContent('')
                
                // If there are file changes, show diff viewer
                if (fileChanges.length > 0) {
                  setPendingChanges({
                    changes: fileChanges,
                    messageId: assistantMessage.id
                  })
                }
              } else if (parsed.type === 'error') {
                throw new Error(parsed.error)
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: '❌ Error al procesar tu mensaje. Por favor, inténtalo de nuevo.',
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, errorMessage])
      setStreamingContent('')
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const renderActionBadge = (action: AgenticAction) => {
    const icons: Record<string, React.ReactNode> = {
      CREATE_FILE: <FileCode className="h-3 w-3" />,
      UPDATE_FILE: <FileCode className="h-3 w-3" />,
      DELETE_FILE: <Trash2 className="h-3 w-3" />,
    }

    const labels: Record<string, string> = {
      CREATE_FILE: 'Crear',
      UPDATE_FILE: 'Modificar',
      DELETE_FILE: 'Eliminar',
    }

    return (
      <Badge 
        key={action.timestamp + action.payload.file_path}
        variant={action.result?.success ? 'default' : 'secondary'}
        className="flex items-center gap-1 text-xs"
      >
        {icons[action.type]}
        <span>{labels[action.type] || action.type}</span>
        <span className="font-mono text-[10px]">{action.payload.file_path}</span>
      </Badge>
    )
  }

  const renderMessage = (message: ChatMessage) => {
    const isUser = message.role === 'user'
    const displayContent = isUser ? message.content : getCleanResponse(message.content)

    return (
      <div
        key={message.id}
        className={`flex gap-3 p-4 ${isUser ? 'bg-muted/30' : 'bg-background'}`}
      >
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? 'bg-primary text-primary-foreground' : 'bg-violet-600 text-white'
        }`}>
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </div>
        <div className="flex-1 space-y-2 overflow-hidden">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <p className="whitespace-pre-wrap break-words text-sm">{displayContent}</p>
          </div>
          {message.actions && message.actions.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {message.actions.map(renderActionBadge)}
            </div>
          )}
          {message.tokensUsed && (
            <div className="text-xs text-muted-foreground mt-1">
              ~{message.tokensUsed} tokens
            </div>
          )}
        </div>
      </div>
    )
  }

  if (!projectId) {
    return (
      <div className="flex flex-col h-full bg-background border-l border-border">
        <div className="flex items-center gap-2 p-4 border-b border-border bg-muted/30">
          <Sparkles className="h-5 w-5 text-violet-500" />
          <h2 className="font-semibold">Chat Agéntico</h2>
        </div>
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <p>Selecciona un proyecto para comenzar</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background border-l border-border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-violet-500" />
          <h2 className="font-semibold">Chat Agéntico</h2>
        </div>
        <TokenTracker sessionStats={stats} />
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1" ref={scrollRef}>
        <div className="divide-y divide-border">
          {messages.length === 0 && !streamingContent && (
            <div className="p-8 text-center text-muted-foreground">
              <Bot className="h-12 w-12 mx-auto mb-4 text-violet-500/50" />
              <p className="text-sm">¡Hola! Soy tu asistente de desarrollo.</p>
              <p className="text-xs mt-2">Puedo crear archivos, modificar código y explicarte conceptos.</p>
              <p className="text-xs mt-1 text-violet-400">Verás un diff de los cambios antes de aplicarlos.</p>
            </div>
          )}
          
          {messages.map(renderMessage)}
          
          {/* Streaming message */}
          {streamingContent && (
            <div className="flex gap-3 p-4 bg-background">
              <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-violet-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="whitespace-pre-wrap break-words text-sm">
                  {getStreamingDisplay(streamingContent)}
                </p>
                <span className="inline-block w-2 h-4 bg-violet-500 animate-pulse ml-1" />
              </div>
            </div>
          )}

          {/* Diff Viewer for pending changes */}
          {pendingChanges && pendingChanges.changes.length > 0 && (
            <div className="p-4">
              <DiffViewer
                changes={pendingChanges.changes}
                onAccept={(selectedChanges) => applyChanges(selectedChanges)}
                onReject={() => setPendingChanges(null)}
                isApplying={isApplyingChanges}
              />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-border bg-muted/30">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escribe tu mensaje... (Enter para enviar, Shift+Enter para nueva línea)"
            className="min-h-[60px] max-h-[200px] resize-none"
            disabled={isLoading || !!pendingChanges}
          />
          <Button 
            type="submit" 
            size="icon"
            className="h-[60px] w-[60px] bg-violet-600 hover:bg-violet-700"
            disabled={isLoading || !input.trim() || !!pendingChanges}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </form>
        {pendingChanges && (
          <p className="text-xs text-amber-500 mt-2">
            ⚠️ Revisa y acepta/rechaza los cambios antes de continuar
          </p>
        )}
      </div>
    </div>
  )
}
