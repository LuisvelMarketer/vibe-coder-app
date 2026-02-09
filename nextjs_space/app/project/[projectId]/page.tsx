'use client'

import { useEffect, useState, use, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Settings, History, Save, Loader2, Download, Rocket, 
  PanelLeftClose, PanelLeft, FileCode, Eye 
} from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { FileTree } from '@/components/file-tree'
import { PreviewPanel } from '@/components/preview/preview-panel'
import { ChatPanel } from '@/components/chat/chat-panel'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'

interface Project {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

interface Snapshot {
  id: string
  name: string
  created_at: string
}

export default function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params)
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showFileTree, setShowFileTree] = useState(true)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [selectedFile, setSelectedFile] = useState<{ path: string; content: string } | null>(null)
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview')
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined)
  
  // Snapshot state
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [showSnapshotDialog, setShowSnapshotDialog] = useState(false)
  const [snapshotName, setSnapshotName] = useState('')
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [isRestoringSnapshot, setIsRestoringSnapshot] = useState(false)
  
  // Export state
  const [isExporting, setIsExporting] = useState(false)
  
  // Deploy dialog
  const [showDeployDialog, setShowDeployDialog] = useState(false)
  
  // Real-time preview files from chat
  const [realtimeFiles, setRealtimeFiles] = useState<Map<string, string>>(new Map())
  
  // Handle real-time file updates from chat for instant preview
  const handleRealtimeFileUpdate = useCallback((path: string, content: string) => {
    setRealtimeFiles(prev => {
      const newMap = new Map(prev)
      newMap.set(path, content)
      return newMap
    })
  }, [])

  // Check for initial prompt from OmniChat
  useEffect(() => {
    if (typeof window !== 'undefined' && projectId) {
      const storedPrompt = sessionStorage.getItem(`initial_prompt_${projectId}`)
      if (storedPrompt) {
        setInitialPrompt(storedPrompt)
        // Remove from sessionStorage after reading
        sessionStorage.removeItem(`initial_prompt_${projectId}`)
      }
    }
  }, [projectId])

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}`)
        const data = await response.json()
        
        if (data.success) {
          setProject(data.data)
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
  }, [projectId, router])

  const fetchSnapshots = useCallback(async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}/snapshots`)
      const data = await response.json()
      if (data.success) {
        setSnapshots(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch snapshots:', error)
    }
  }, [projectId])

  useEffect(() => {
    if (showHistoryDialog) {
      fetchSnapshots()
    }
  }, [showHistoryDialog, fetchSnapshots])

  const handleFilesChanged = () => {
    setRefreshTrigger(prev => prev + 1)
    // Clear realtime files when changes are committed to database
    setRealtimeFiles(new Map())
  }

  const handleFileSelect = (path: string, content: string) => {
    setSelectedFile({ path, content })
    setActiveTab('code')
  }

  const handleSaveSnapshot = async () => {
    if (!snapshotName.trim()) return
    
    setIsSavingSnapshot(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: snapshotName })
      })
      const data = await response.json()
      
      if (data.success) {
        setShowSnapshotDialog(false)
        setSnapshotName('')
        fetchSnapshots()
        toast.success('Versión guardada correctamente')
      }
    } catch (error) {
      console.error('Failed to save snapshot:', error)
      toast.error('Error al guardar la versión')
    } finally {
      setIsSavingSnapshot(false)
    }
  }

  const handleRestoreSnapshot = async (snapshotId: string) => {
    setIsRestoringSnapshot(true)
    try {
      const response = await fetch(
        `/api/projects/${projectId}/snapshots/${snapshotId}/restore`,
        { method: 'POST' }
      )
      const data = await response.json()
      
      if (data.success) {
        setShowHistoryDialog(false)
        setRefreshTrigger(prev => prev + 1)
        toast.success('Proyecto restaurado correctamente')
      }
    } catch (error) {
      console.error('Failed to restore snapshot:', error)
      toast.error('Error al restaurar la versión')
    } finally {
      setIsRestoringSnapshot(false)
    }
  }

  const handleExportZip = async () => {
    setIsExporting(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/export`)
      
      if (!response.ok) {
        throw new Error('Export failed')
      }
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project?.name || 'project'}_export.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      toast.success('Proyecto exportado correctamente')
    } catch (error) {
      console.error('Export failed:', error)
      toast.error('Error al exportar el proyecto')
    } finally {
      setIsExporting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
      </div>
    )
  }

  if (!project) {
    return null
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      {/* Project Header */}
      <div className="border-b border-border bg-muted/30 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowFileTree(!showFileTree)}
            className="h-8 w-8"
          >
            {showFileTree ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
          </Button>
          <h1 className="font-semibold text-lg">{project.name}</h1>
          <Badge variant="outline" className="text-xs bg-violet-600/20 text-violet-400 border-violet-600">
            FASE 3
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSnapshotDialog(true)}
            className="gap-2"
          >
            <Save className="h-4 w-4" />
            Guardar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowHistoryDialog(true)}
            className="gap-2"
          >
            <History className="h-4 w-4" />
            Historial
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportZip}
            disabled={isExporting}
            className="gap-2"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Exportar ZIP
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => setShowDeployDialog(true)}
            className="gap-2 bg-green-600 hover:bg-green-700"
          >
            <Rocket className="h-4 w-4" />
            Deploy
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* File Tree Sidebar */}
        {showFileTree && (
          <div className="w-56 flex-shrink-0 border-r border-border">
            <FileTree 
              projectId={projectId}
              onFileSelect={handleFileSelect}
              onRefresh={handleFilesChanged}
              refreshTrigger={refreshTrigger}
            />
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Preview/Code Panel */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Tab Switcher for mobile */}
            <div className="lg:hidden flex items-center gap-2 p-2 border-b border-border">
              <Button
                variant={activeTab === 'preview' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('preview')}
                className="gap-2"
              >
                <Eye className="h-4 w-4" />
                Preview
              </Button>
              <Button
                variant={activeTab === 'code' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('code')}
                className="gap-2"
              >
                <FileCode className="h-4 w-4" />
                Código
              </Button>
            </div>
            
            {/* Desktop: Always show preview */}
            <div className="hidden lg:flex flex-1">
              <PreviewPanel 
                projectId={projectId} 
                refreshTrigger={refreshTrigger}
                realtimeFiles={realtimeFiles}
              />
            </div>
            
            {/* Mobile: Show based on tab */}
            <div className="flex-1 lg:hidden">
              {activeTab === 'preview' ? (
                <PreviewPanel 
                  projectId={projectId} 
                  refreshTrigger={refreshTrigger}
                  realtimeFiles={realtimeFiles}
                />
              ) : (
                <div className="h-full bg-[#0d1117] p-4">
                  {selectedFile ? (
                    <div>
                      <div className="text-xs text-muted-foreground mb-2 font-mono">
                        {selectedFile.path}
                      </div>
                      <pre className="text-sm text-gray-300 overflow-auto">
                        <code>{selectedFile.content}</code>
                      </pre>
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground">
                      Selecciona un archivo del árbol
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Chat Panel */}
          <div className="w-96 flex-shrink-0 hidden lg:block">
            <ChatPanel 
              projectId={projectId}
              onFilesChanged={handleFilesChanged}
              onRealtimeFileUpdate={handleRealtimeFileUpdate}
              initialPrompt={initialPrompt}
            />
          </div>
        </div>
      </div>

      {/* Save Snapshot Dialog */}
      <Dialog open={showSnapshotDialog} onOpenChange={setShowSnapshotDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Guardar Versión</DialogTitle>
            <DialogDescription>
              Guarda el estado actual del proyecto como una versión que podrás restaurar después.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Nombre de la versión (ej: v1.0, antes de refactor...)"
            value={snapshotName}
            onChange={(e) => setSnapshotName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveSnapshot()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSnapshotDialog(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSaveSnapshot}
              disabled={!snapshotName.trim() || isSavingSnapshot}
            >
              {isSavingSnapshot && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Historial de Versiones</DialogTitle>
            <DialogDescription>
              Selecciona una versión para restaurar el proyecto a ese estado.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[300px]">
            {snapshots.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay versiones guardadas aún.
              </p>
            ) : (
              <div className="space-y-2">
                {snapshots.map(snapshot => (
                  <div
                    key={snapshot.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-sm">{snapshot.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(snapshot.created_at).toLocaleString()}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRestoreSnapshot(snapshot.id)}
                      disabled={isRestoringSnapshot}
                    >
                      Restaurar
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowHistoryDialog(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deploy Dialog */}
      <Dialog open={showDeployDialog} onOpenChange={setShowDeployDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Deploy a Producción</DialogTitle>
            <DialogDescription>
              Conecta tu cuenta de Vercel o Netlify para desplegar tu proyecto.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 border border-border rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">▲</span>
                </div>
                <div>
                  <h4 className="font-semibold">Vercel</h4>
                  <p className="text-xs text-muted-foreground">Deploy instantáneo con preview</p>
                </div>
              </div>
              <Button variant="outline" className="w-full" disabled>
                Conectar Vercel (Próximamente)
              </Button>
            </div>
            
            <div className="p-4 border border-border rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-[#00c7b7] rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">N</span>
                </div>
                <div>
                  <h4 className="font-semibold">Netlify</h4>
                  <p className="text-xs text-muted-foreground">CI/CD y funciones serverless</p>
                </div>
              </div>
              <Button variant="outline" className="w-full" disabled>
                Conectar Netlify (Próximamente)
              </Button>
            </div>

            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">
                <strong>Alternativa:</strong> Puedes exportar tu proyecto como ZIP y 
                desplegarlo manualmente en cualquier plataforma.
              </p>
              <Button 
                variant="secondary" 
                size="sm" 
                className="mt-2 gap-2"
                onClick={() => {
                  setShowDeployDialog(false)
                  handleExportZip()
                }}
              >
                <Download className="h-4 w-4" />
                Exportar ZIP
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeployDialog(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
