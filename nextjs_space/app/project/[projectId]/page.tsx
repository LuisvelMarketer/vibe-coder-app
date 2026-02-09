'use client'

import { useEffect, useState, use, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Settings, History, Save, Loader2 } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { Sidebar } from '@/components/sidebar'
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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'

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
  const [showSidebar, setShowSidebar] = useState(true)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  
  // Snapshot state
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [showSnapshotDialog, setShowSnapshotDialog] = useState(false)
  const [snapshotName, setSnapshotName] = useState('')
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [isRestoringSnapshot, setIsRestoringSnapshot] = useState(false)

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
      }
    } catch (error) {
      console.error('Failed to save snapshot:', error)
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
      }
    } catch (error) {
      console.error('Failed to restore snapshot:', error)
    } finally {
      setIsRestoringSnapshot(false)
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
          <h1 className="font-semibold text-lg">{project.name}</h1>
          <Badge variant="outline" className="text-xs">
            FASE 2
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
            Guardar Versión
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
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Settings className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowSidebar(!showSidebar)}>
                {showSidebar ? 'Ocultar' : 'Mostrar'} Sidebar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {showSidebar && (
          <div className="w-64 flex-shrink-0 border-r border-border">
            <Sidebar />
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Preview Panel */}
          <div className="flex-1 min-w-0">
            <PreviewPanel 
              projectId={projectId} 
              refreshTrigger={refreshTrigger}
            />
          </div>

          {/* Chat Panel */}
          <div className="w-96 flex-shrink-0">
            <ChatPanel 
              projectId={projectId}
              onFilesChanged={handleFilesChanged}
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
              {isSavingSnapshot ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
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
    </div>
  )
}
