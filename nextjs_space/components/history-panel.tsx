'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  History, Clock, RotateCcw, Trash2, Loader2, 
  GitBranch, Sparkles, User, ChevronRight, Plus,
  CheckCircle2, AlertCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Snapshot {
  id: string
  name: string
  created_at: string
  type?: 'manual' | 'auto' | 'ai'
}

interface HistoryPanelProps {
  projectId: string
  onRestore: () => void
  isOpen: boolean
  onClose: () => void
}

export function HistoryPanel({ projectId, onRestore, isOpen, onClose }: HistoryPanelProps) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRestoring, setIsRestoring] = useState<string | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [snapshotName, setSnapshotName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [deleteSnapshotId, setDeleteSnapshotId] = useState<string | null>(null)
  const [selectedSnapshot, setSelectedSnapshot] = useState<string | null>(null)

  const fetchSnapshots = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/projects/${projectId}/snapshots`)
      const data = await response.json()
      if (data.success) {
        // Infer type from name
        const snapshotsWithType = (data.data || []).map((s: Snapshot) => {
          let type: 'manual' | 'auto' | 'ai' = 'manual'
          if (s.name.toLowerCase().includes('auto') || s.name.toLowerCase().includes('automático')) {
            type = 'auto'
          } else if (s.name.toLowerCase().includes('ia') || s.name.toLowerCase().includes('ai') || s.name.toLowerCase().includes('generado')) {
            type = 'ai'
          }
          return { ...s, type }
        })
        setSnapshots(snapshotsWithType)
      }
    } catch (error) {
      console.error('Failed to fetch snapshots:', error)
    } finally {
      setIsLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    if (isOpen) {
      fetchSnapshots()
    }
  }, [isOpen, fetchSnapshots])

  const handleCreate = async () => {
    if (!snapshotName.trim()) return
    
    setIsCreating(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: snapshotName })
      })
      const data = await response.json()
      
      if (data.success) {
        toast.success('Versión guardada')
        setShowCreateDialog(false)
        setSnapshotName('')
        fetchSnapshots()
      } else {
        toast.error('Error al guardar versión')
      }
    } catch (error) {
      toast.error('Error al guardar versión')
    } finally {
      setIsCreating(false)
    }
  }

  const handleRestore = async (snapshotId: string) => {
    setIsRestoring(snapshotId)
    try {
      const response = await fetch(
        `/api/projects/${projectId}/snapshots/${snapshotId}/restore`,
        { method: 'POST' }
      )
      const data = await response.json()
      
      if (data.success) {
        toast.success('Proyecto restaurado')
        onRestore()
        onClose()
      } else {
        toast.error('Error al restaurar')
      }
    } catch (error) {
      toast.error('Error al restaurar')
    } finally {
      setIsRestoring(null)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    let relative = ''
    if (diffMins < 1) relative = 'Ahora mismo'
    else if (diffMins < 60) relative = `Hace ${diffMins} min`
    else if (diffHours < 24) relative = `Hace ${diffHours}h`
    else if (diffDays < 7) relative = `Hace ${diffDays}d`
    else relative = date.toLocaleDateString()
    
    const time = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    
    return { relative, time, full: date.toLocaleString() }
  }

  const getTypeIcon = (type?: 'manual' | 'auto' | 'ai') => {
    switch (type) {
      case 'ai':
        return <Sparkles className="h-3.5 w-3.5 text-violet-400" />
      case 'auto':
        return <Clock className="h-3.5 w-3.5 text-blue-400" />
      default:
        return <User className="h-3.5 w-3.5 text-gray-400" />
    }
  }

  const getTypeBadge = (type?: 'manual' | 'auto' | 'ai') => {
    switch (type) {
      case 'ai':
        return <Badge variant="outline" className="text-[10px] bg-violet-500/10 text-violet-400 border-violet-500/30">IA</Badge>
      case 'auto':
        return <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/30">Auto</Badge>
      default:
        return <Badge variant="outline" className="text-[10px] bg-gray-500/10 text-gray-400 border-gray-500/30">Manual</Badge>
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-violet-500" />
              Time Machine
            </DialogTitle>
            <DialogDescription>
              Historial de versiones del proyecto. Restaura cualquier versión anterior.
            </DialogDescription>
          </DialogHeader>
          
          {/* Create Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCreateDialog(true)}
            className="gap-2 w-full"
          >
            <Plus className="h-4 w-4" />
            Crear versión actual
          </Button>
          
          {/* Timeline */}
          <ScrollArea className="flex-1 max-h-[400px] pr-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : snapshots.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <GitBranch className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No hay versiones guardadas</p>
                <p className="text-xs mt-1">Crea una para poder restaurar después</p>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
                
                <div className="space-y-1">
                  {snapshots.map((snapshot, index) => {
                    const date = formatDate(snapshot.created_at)
                    const isSelected = selectedSnapshot === snapshot.id
                    const isFirst = index === 0
                    
                    return (
                      <div
                        key={snapshot.id}
                        className={cn(
                          "relative pl-10 pr-2 py-3 rounded-lg transition-colors cursor-pointer group",
                          isSelected ? "bg-violet-500/10" : "hover:bg-muted/50"
                        )}
                        onClick={() => setSelectedSnapshot(isSelected ? null : snapshot.id)}
                      >
                        {/* Timeline dot */}
                        <div className={cn(
                          "absolute left-2.5 top-4 w-3 h-3 rounded-full border-2 transition-colors",
                          isFirst ? "bg-violet-500 border-violet-500" : "bg-background border-border group-hover:border-violet-500"
                        )} />
                        
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              {getTypeIcon(snapshot.type)}
                              <span className="font-medium text-sm truncate">
                                {snapshot.name}
                              </span>
                              {getTypeBadge(snapshot.type)}
                              {isFirst && (
                                <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-400 border-green-500/30">
                                  Última
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground">
                                {date.relative}
                              </span>
                              <span className="text-xs text-muted-foreground/50">
                                {date.time}
                              </span>
                            </div>
                          </div>
                          
                          <ChevronRight className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform",
                            isSelected && "rotate-90"
                          )} />
                        </div>
                        
                        {/* Expanded actions */}
                        {isSelected && (
                          <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleRestore(snapshot.id)
                              }}
                              disabled={isRestoring === snapshot.id}
                              className="flex-1 gap-2"
                            >
                              {isRestoring === snapshot.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                              Restaurar
                            </Button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </ScrollArea>
          
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Create Snapshot Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Versión</DialogTitle>
            <DialogDescription>
              Guarda el estado actual del proyecto.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Nombre (ej: Antes de cambios en login)"
            value={snapshotName}
            onChange={e => setSnapshotName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={!snapshotName.trim() || isCreating}>
              {isCreating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default HistoryPanel
