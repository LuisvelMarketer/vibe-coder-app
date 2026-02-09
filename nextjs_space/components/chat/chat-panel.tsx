'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot, User, Loader2, Sparkles, FileCode, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { DiffViewer } from '@/components/diff-viewer'
import { ActionTerminal, type ActionTask } from '@/components/action-terminal'
import { TokenTracker, useSessionStats } from '@/components/token-tracker'
import type { ChatMessage, AgenticAction, FileChange, PendingChanges } from '@/lib/types'
import { parseActions, getCleanResponse, getStreamingDisplay, extractJsonFromResponse } from '@/lib/ai/actions'

interface ChatPanelProps {
  projectId?: string
  onFilesChanged?: () => void
  existingFiles?: Map<string, string>
  onRealtimeFileUpdate?: (path: string, content: string) => void
  initialPrompt?: string
  autoApplyChanges?: boolean // When true, auto-apply changes without diff viewer
  onSnapshotCreated?: () => void // Called when auto-snapshot is created
  autoFixMessage?: string // Message from Self-Healing system to auto-fix errors
  onAutoFixComplete?: () => void // Called when auto-fix is complete
}

export function ChatPanel({ 
  projectId, 
  onFilesChanged, 
  existingFiles = new Map(), 
  onRealtimeFileUpdate, 
  initialPrompt,
  autoApplyChanges = false,
  onSnapshotCreated,
  autoFixMessage,
  onAutoFixComplete
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [pendingChanges, setPendingChanges] = useState<PendingChanges | null>(null)
  const [isApplyingChanges, setIsApplyingChanges] = useState(false)
  const [filesMap, setFilesMap] = useState<Map<string, string>>(existingFiles)
  const [hasProcessedInitialPrompt, setHasProcessedInitialPrompt] = useState(false)
  
  // Action Terminal state
  const [actionTasks, setActionTasks] = useState<ActionTask[]>([])
  const [isProcessingActions, setIsProcessingActions] = useState(false)
  
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  const { stats, addTokens, addMessage, addFileCreated, addFileUpdated } = useSessionStats()

  // Parse partial JSON during streaming to extract files and update action terminal
  const parseRealtimeFiles = useCallback((content: string) => {
    try {
      const jsonResponse = extractJsonFromResponse(content)
      if (jsonResponse && jsonResponse.actions) {
        const newTasks: ActionTask[] = []
        
        for (const action of jsonResponse.actions) {
          const taskId = `${action.type}-${action.path}`
          const existingTask = actionTasks.find(t => t.id === taskId)
          
          if (!existingTask && action.path) {
            newTasks.push({
              id: taskId,
              type: action.type as ActionTask['type'],
              path: action.path,
              description: action.description,
              status: action.content ? 'completed' : 'processing',
              timestamp: Date.now()
            })
          }
          
          // Update realtime preview
          if ((action.type === 'CREATE_FILE' || action.type === 'UPDATE_FILE') && action.path && action.content) {
            onRealtimeFileUpdate?.(action.path, action.content)
          }
        }
        
        if (newTasks.length > 0) {
          setActionTasks(prev => {
            const existingIds = new Set(prev.map(t => t.id))
            const uniqueNewTasks = newTasks.filter(t => !existingIds.has(t.id))
            return [...prev, ...uniqueNewTasks]
          })
        }
        
        // Update existing tasks status
        setActionTasks(prev => prev.map(task => {
          const matchingAction = jsonResponse.actions.find(
            (a) => `${a.type}-${a.path}` === task.id
          )
          if (matchingAction && matchingAction.content && task.status !== 'completed') {
            return { ...task, status: 'completed' as const }
          }
          return task
        }))
      }
    } catch {
      // Partial JSON, skip
    }
  }, [actionTasks, onRealtimeFileUpdate])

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
      const timer = setTimeout(() => {
        setInput(initialPrompt)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [initialPrompt, projectId, hasProcessedInitialPrompt, isLoading])
  
  // Effect to actually send when input is set from initialPrompt
  useEffect(() => {
    if (hasProcessedInitialPrompt && input === initialPrompt && initialPrompt && !isLoading && messages.length === 0) {
      handleSendMessage(initialPrompt)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProcessedInitialPrompt, input, initialPrompt, isLoading, messages.length])

  // Auto-fix effect: When Self-Healing sends an error message, automatically process it
  useEffect(() => {
    if (autoFixMessage && projectId && !isLoading) {
      // Add a small delay to allow UI to update
      const timer = setTimeout(() => {
        handleSendMessage(autoFixMessage)
        onAutoFixComplete?.()
      }, 500)
      return () => clearTimeout(timer)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFixMessage, projectId])

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, streamingContent, pendingChanges, actionTasks, scrollToBottom])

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

  // Batch save files using the new API
  const batchSaveFiles = async (changes: FileChange[]) => {
    if (!projectId || changes.length === 0) return
    
    setIsApplyingChanges(true)
    
    // Update action tasks to processing
    setActionTasks(prev => prev.map(task => ({
      ...task,
      status: task.status === 'completed' ? 'completed' : 'processing'
    })))
    
    try {
      const files = changes.map(change => ({
        file_path: change.path,
        file_content: change.newContent,
        action: change.type === 'delete' ? 'delete' : (change.type === 'create' ? 'create' : 'update')
      }))
      
      const response = await fetch(`/api/projects/${projectId}/files/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files })
      })
      
      const result = await response.json()
      
      if (result.success) {
        // Update local files map
        for (const change of changes) {
          if (change.type === 'delete') {
            filesMap.delete(change.path)
          } else {
            filesMap.set(change.path, change.newContent)
            if (change.type === 'create') addFileCreated()
            else addFileUpdated()
          }
        }
        setFilesMap(new Map(filesMap))
        
        // Mark all tasks as completed
        setActionTasks(prev => prev.map(task => ({ ...task, status: 'completed' as const })))
        
        onFilesChanged?.()
        
        // Auto-create snapshot after successful AI generation (3+ files)
        if (changes.length >= 3) {
          try {
            const timestamp = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
            const fileCount = changes.filter(c => c.type !== 'delete').length
            const snapshotName = `IA: ${fileCount} archivos generados (${timestamp})`
            
            await fetch(`/api/projects/${projectId}/snapshots`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: snapshotName })
            })
            onSnapshotCreated?.()
          } catch (err) {
            // Silent fail for auto-snapshot
            console.log('Auto-snapshot skipped:', err)
          }
        }
      } else {
        // Mark failed tasks
        setActionTasks(prev => prev.map(task => ({ ...task, status: 'error' as const })))
      }
    } catch (error) {
      console.error('Failed to batch save files:', error)
      setActionTasks(prev => prev.map(task => ({ ...task, status: 'error' as const })))
    } finally {
      setIsApplyingChanges(false)
    }
  }

  const applyChanges = async (changes: FileChange[]) => {
    await batchSaveFiles(changes)
    setPendingChanges(null)
  }

  const handleSendMessage = async (messageContent: string) => {
    if (!messageContent.trim() || isLoading || !projectId) return

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: messageContent.trim(),
      timestamp: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)
    setStreamingContent('')
    setActionTasks([]) // Reset action tasks for new message
    setIsProcessingActions(true)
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
                setIsProcessingActions(false)
                
                // If auto-apply is enabled, save files automatically
                if (autoApplyChanges && fileChanges.length > 0) {
                  await batchSaveFiles(fileChanges)
                } else if (fileChanges.length > 0) {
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
      setIsProcessingActions(false)
      setActionTasks(prev => prev.map(task => ({ ...task, status: 'error' as const })))
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await handleSendMessage(input)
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
          
          {/* Streaming message with Action Terminal */}
          {(streamingContent || isProcessingActions) && (
            <div className="p-4 bg-background space-y-3">
              {/* Action Terminal */}
              {actionTasks.length > 0 && (
                <ActionTerminal 
                  tasks={actionTasks} 
                  isProcessing={isProcessingActions}
                />
              )}
              
              {/* Streaming content */}
              {streamingContent && (
                <div className="flex gap-3">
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
