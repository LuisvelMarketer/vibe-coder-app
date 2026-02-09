'use client'

import { useEffect, useState, use, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { 
  History, Save, Loader2, Rocket, 
  PanelLeftClose, PanelLeft, FileCode, Eye, MessageSquare, X
} from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { FileTree } from '@/components/file-tree'
import { PreviewPanel } from '@/components/preview/preview-panel'
import { ChatPanel } from '@/components/chat/chat-panel'
import { MultiFileEditor, type OpenFile } from '@/components/editor/multi-file-editor'
import { HistoryPanel } from '@/components/history-panel'
import { DeployPanel } from '@/components/deploy-panel'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/resizable'
import { toast } from 'sonner'

interface Project {
  id: string
  name: string
  description: string | null
  initial_prompt: string | null
  created_at: string
  updated_at: string
}

const getLanguageFromPath = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase() || ''
  const languageMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    json: 'json',
    css: 'css',
    scss: 'scss',
    html: 'html',
    md: 'markdown',
    yaml: 'yaml',
    yml: 'yaml',
    sql: 'sql',
    py: 'python',
    sh: 'shell',
    bash: 'shell',
    env: 'plaintext',
    gitignore: 'plaintext',
    prisma: 'prisma',
  }
  return languageMap[ext] || 'plaintext'
}

export default function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params)
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showFileTree, setShowFileTree] = useState(true)
  const [showChat, setShowChat] = useState(true)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [activeTab, setActiveTab] = useState<'preview' | 'editor'>('preview')
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined)
  
  // Multi-file editor state
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([])
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null)
  
  // AI modified files tracking
  const [aiModifiedFiles, setAiModifiedFiles] = useState<Set<string>>(new Set())
  
  // Dialogs state
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [showDeployDialog, setShowDeployDialog] = useState(false)
  
  // Real-time preview files from chat
  const [realtimeFiles, setRealtimeFiles] = useState<Map<string, string>>(new Map())
  
  // Self-Healing state
  const [autoFixMessage, setAutoFixMessage] = useState<string | undefined>(undefined)
  
  // Handle real-time file updates from chat for instant preview
  const handleRealtimeFileUpdate = useCallback((path: string, content: string) => {
    setRealtimeFiles(prev => {
      const newMap = new Map(prev)
      newMap.set(path, content)
      return newMap
    })
    
    setAiModifiedFiles(prev => new Set([...prev, path]))
    
    setOpenFiles(prev => {
      const existingIndex = prev.findIndex(f => f.path === path)
      if (existingIndex >= 0) {
        const updated = [...prev]
        updated[existingIndex] = {
          ...updated[existingIndex],
          content: content,
          originalContent: content,
          isDirty: false,
          isModifiedByAI: true,
          aiModifiedAt: Date.now()
        }
        return updated
      }
      return prev
    })
  }, [])

  // Handle Self-Healing: Preview sends error to AI
  const handleAutoFix = useCallback((errorMessage: string) => {
    if (!showChat) {
      setShowChat(true)
    }
    setAutoFixMessage(errorMessage)
  }, [showChat])

  const handleAutoFixComplete = useCallback(() => {
    setAutoFixMessage(undefined)
  }, [])

  // Check for initial prompt from OmniChat (sessionStorage)
  useEffect(() => {
    if (typeof window !== 'undefined' && projectId) {
      const storedPrompt = sessionStorage.getItem(`initial_prompt_${projectId}`)
      if (storedPrompt) {
        setInitialPrompt(storedPrompt)
        sessionStorage.removeItem(`initial_prompt_${projectId}`)
      }
    }
  }, [projectId])

  // Fetch project and use initial_prompt from API as fallback
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}`)
        const data = await response.json()
        
        if (data.success) {
          setProject(data.data)
          
          // If no initialPrompt from sessionStorage, use from API
          if (!initialPrompt && data.data.initial_prompt) {
            setInitialPrompt(data.data.initial_prompt)
            // Mark as used by setting to null in the project data 
            // so it doesn't trigger again on subsequent loads
          }
        } else {
          router.push('/dashboard')
        }
      } catch (error) {
        console.error('Failed to fetch project:', error)
        router.push('/dashboard')
      } finally {
        setIsLoading(false)
      }
    }

    fetchProject()
  }, [projectId, router, initialPrompt])

  const handleFilesChanged = useCallback(() => {
    setRefreshTrigger(prev => prev + 1)
    setRealtimeFiles(new Map())
    setAiModifiedFiles(new Set())
  }, [])

  const handleSnapshotCreated = useCallback(() => {
    toast.success('Versión guardada automáticamente', {
      description: 'Puedes restaurarla desde el historial',
      duration: 3000
    })
  }, [])

  const handleRestore = useCallback(() => {
    setRefreshTrigger(prev => prev + 1)
    setOpenFiles([])
    setActiveFilePath(null)
    setActiveTab('preview')
  }, [])

  const handleFileSelect = useCallback((path: string, content: string) => {
    setActiveTab('editor')
    setActiveFilePath(path)
    
    setOpenFiles(prev => {
      const existingIndex = prev.findIndex(f => f.path === path)
      if (existingIndex >= 0) {
        return prev
      }
      
      return [...prev, {
        path,
        content,
        originalContent: content,
        language: getLanguageFromPath(path),
        isDirty: false,
        isModifiedByAI: aiModifiedFiles.has(path)
      }]
    })
  }, [aiModifiedFiles])

  const handleFileChange = useCallback((path: string, content: string) => {
    setOpenFiles(prev => prev.map(f => {
      if (f.path === path) {
        return {
          ...f,
          content,
          isDirty: content !== f.originalContent,
          isModifiedByAI: false
        }
      }
      return f
    }))
    
    setRealtimeFiles(prev => {
      const newMap = new Map(prev)
      newMap.set(path, content)
      return newMap
    })
  }, [])

  const handleFileSave = useCallback(async (path: string, content: string) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: path,
          file_content: content
        })
      })
      
      if (response.ok) {
        setOpenFiles(prev => prev.map(f => {
          if (f.path === path) {
            return {
              ...f,
              originalContent: content,
              isDirty: false
            }
          }
          return f
        }))
        
        setRefreshTrigger(prev => prev + 1)
      }
    } catch (error) {
      console.error('Failed to save file:', error)
      throw error
    }
  }, [projectId])

  const handleFileClose = useCallback((path: string) => {
    setOpenFiles(prev => {
      const filtered = prev.filter(f => f.path !== path)
      
      if (path === activeFilePath) {
        const newActive = filtered.length > 0 ? filtered[filtered.length - 1].path : null
        setActiveFilePath(newActive)
        if (!newActive) {
          setActiveTab('preview')
        }
      }
      
      return filtered
    })
  }, [activeFilePath])

  const handleAIModificationAcknowledged = useCallback((path: string) => {
    setAiModifiedFiles(prev => {
      const next = new Set(prev)
      next.delete(path)
      return next
    })
  }, [])

  const handleQuickSave = async () => {
    try {
      const timestamp = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      await fetch(`/api/projects/${projectId}/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `Manual: Guardado rápido (${timestamp})` })
      })
      toast.success('Versión guardada')
    } catch (error) {
      toast.error('Error al guardar')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-aura-indigo" />
      </div>
    )
  }

  if (!project) {
    return null
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* Project Header */}
      <div className="border-b border-white/5 aura-glass px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowFileTree(!showFileTree)}
            className="h-8 w-8 hover:bg-white/5"
          >
            {showFileTree ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
          </Button>
          <h1 className="font-semibold text-lg text-white">{project.name}</h1>
          <Badge className="text-xs bg-aura-indigo/20 text-aura-cyan border-aura-indigo/50">
            Aura
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center border border-white/10 rounded-md overflow-hidden mr-2">
            <Button
              variant={activeTab === 'preview' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('preview')}
              className="rounded-none gap-1.5 h-8"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </Button>
            <Button
              variant={activeTab === 'editor' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('editor')}
              className="rounded-none gap-1.5 h-8"
            >
              <FileCode className="h-3.5 w-3.5" />
              Editor
            </Button>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleQuickSave}
            className="gap-2 border-white/10 hover:bg-white/5"
          >
            <Save className="h-4 w-4" />
            Guardar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowHistoryDialog(true)}
            className="gap-2 border-white/10 hover:bg-white/5"
          >
            <History className="h-4 w-4" />
            Historial
          </Button>
          <button
            onClick={() => setShowDeployDialog(true)}
            className="aura-btn-primary h-8 px-3 text-sm rounded-md gap-2 flex items-center"
          >
            <Rocket className="h-4 w-4" />
            <span>Deploy</span>
          </button>
          <Button
            variant={showChat ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setShowChat(!showChat)}
            className="h-8 w-8 lg:flex hidden"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* File Tree Sidebar */}
          {showFileTree && (
            <>
              <ResizablePanel defaultSize={15} minSize={10} maxSize={25}>
                <FileTree 
                  projectId={projectId}
                  activeFilePath={activeFilePath}
                  onFileSelect={handleFileSelect}
                  onRefresh={handleFilesChanged}
                  aiModifiedFiles={aiModifiedFiles}
                  externalFiles={realtimeFiles}
                />
              </ResizablePanel>
              <ResizableHandle withHandle />
            </>
          )}

          {/* Main Content - Preview/Editor */}
          <ResizablePanel defaultSize={showChat ? 55 : 70}>
            <div className="h-full flex flex-col">
              {activeTab === 'preview' ? (
                <PreviewPanel 
                  projectId={projectId} 
                  refreshTrigger={refreshTrigger}
                  realtimeFiles={realtimeFiles}
                  onAutoFix={handleAutoFix}
                />
              ) : (
                <MultiFileEditor
                  projectId={projectId}
                  openFiles={openFiles}
                  activeFilePath={activeFilePath}
                  onFileChange={handleFileChange}
                  onFileSave={handleFileSave}
                  onFileClose={handleFileClose}
                  onActiveFileChange={setActiveFilePath}
                  aiModifiedFiles={aiModifiedFiles}
                  onAIModificationAcknowledged={handleAIModificationAcknowledged}
                />
              )}
            </div>
          </ResizablePanel>

          {/* Chat Panel */}
          {showChat && (
            <>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={30} minSize={20} maxSize={45}>
                <ChatPanel 
                  projectId={projectId}
                  onFilesChanged={handleFilesChanged}
                  onRealtimeFileUpdate={handleRealtimeFileUpdate}
                  initialPrompt={initialPrompt}
                  onSnapshotCreated={handleSnapshotCreated}
                  autoFixMessage={autoFixMessage}
                  onAutoFixComplete={handleAutoFixComplete}
                />
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>

      {/* Mobile Chat Button */}
      <button
        className="fixed bottom-4 right-4 h-14 w-14 rounded-full shadow-lg lg:hidden aura-btn-primary flex items-center justify-center aura-glow"
        onClick={() => setShowChat(!showChat)}
      >
        {showChat ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>

      {/* History Panel */}
      <HistoryPanel
        projectId={projectId}
        isOpen={showHistoryDialog}
        onClose={() => setShowHistoryDialog(false)}
        onRestore={handleRestore}
      />

      {/* Deploy Panel */}
      <DeployPanel
        projectId={projectId}
        projectName={project.name}
        isOpen={showDeployDialog}
        onClose={() => setShowDeployDialog(false)}
      />
    </div>
  )
}
