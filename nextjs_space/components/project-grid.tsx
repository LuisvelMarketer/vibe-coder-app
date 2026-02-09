'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { 
  MoreHorizontal, Trash2, Edit3, Copy, ExternalLink, 
  Loader2, FolderKanban, Clock, Globe, Plus
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface Project {
  id: string
  name: string
  description: string | null
  template_id: string | null
  created_at: string
  updated_at: string
  is_published?: boolean
}

interface ProjectGridProps {
  onCreateNew?: () => void
}

export function ProjectGrid({ onCreateNew }: ProjectGridProps) {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null)
  const [renameProject, setRenameProject] = useState<Project | null>(null)
  const [newName, setNewName] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [isDuplicating, setIsDuplicating] = useState<string | null>(null)

  const fetchProjects = useCallback(async () => {
    try {
      const response = await fetch('/api/projects')
      const data = await response.json()
      if (data.success) {
        setProjects(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  const handleDelete = async () => {
    if (!deleteProjectId) return
    
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/projects/${deleteProjectId}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      
      if (data.success) {
        setProjects(prev => prev.filter(p => p.id !== deleteProjectId))
        toast.success('Proyecto eliminado')
      } else {
        toast.error('Error al eliminar el proyecto')
      }
    } catch (error) {
      toast.error('Error al eliminar el proyecto')
    } finally {
      setIsDeleting(false)
      setDeleteProjectId(null)
    }
  }

  const handleRename = async () => {
    if (!renameProject || !newName.trim()) return
    
    setIsRenaming(true)
    try {
      const response = await fetch(`/api/projects/${renameProject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() })
      })
      const data = await response.json()
      
      if (data.success) {
        setProjects(prev => prev.map(p => 
          p.id === renameProject.id ? { ...p, name: newName.trim() } : p
        ))
        toast.success('Proyecto renombrado')
      } else {
        toast.error('Error al renombrar el proyecto')
      }
    } catch (error) {
      toast.error('Error al renombrar el proyecto')
    } finally {
      setIsRenaming(false)
      setRenameProject(null)
      setNewName('')
    }
  }

  const handleDuplicate = async (project: Project) => {
    setIsDuplicating(project.id)
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${project.name} (copia)`,
          description: project.description,
          template_id: project.template_id
        })
      })
      const data = await response.json()
      
      if (data.success) {
        // Copy files from original project
        const filesResponse = await fetch(`/api/projects/${project.id}/files`)
        const filesData = await filesResponse.json()
        
        if (filesData.success && filesData.data) {
          const files = filesData.data.map((f: { file_path: string; file_content: string }) => ({
            file_path: f.file_path,
            file_content: f.file_content
          }))
          
          if (files.length > 0) {
            await fetch(`/api/projects/${data.data.id}/files/batch`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ files })
            })
          }
        }
        
        await fetchProjects()
        toast.success('Proyecto duplicado')
      } else {
        toast.error('Error al duplicar el proyecto')
      }
    } catch (error) {
      toast.error('Error al duplicar el proyecto')
    } finally {
      setIsDuplicating(null)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Hace un momento'
    if (diffMins < 60) return `Hace ${diffMins} min`
    if (diffHours < 24) return `Hace ${diffHours}h`
    if (diffDays < 7) return `Hace ${diffDays}d`
    return date.toLocaleDateString()
  }

  const getTemplateColor = (templateId: string | null) => {
    const colors: Record<string, string> = {
      'dashboard': 'from-blue-500/20 to-cyan-500/20',
      'blog': 'from-green-500/20 to-emerald-500/20',
      'landing': 'from-purple-500/20 to-pink-500/20',
      'ecommerce': 'from-orange-500/20 to-yellow-500/20',
      'empty': 'from-gray-500/20 to-slate-500/20'
    }
    return colors[templateId || 'empty'] || colors.empty
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {/* Create New Card */}
        <button
          onClick={onCreateNew}
          className="group relative aspect-[4/3] rounded-xl border-2 border-dashed border-white/10 hover:border-white/20 bg-white/[0.02] hover:bg-white/[0.05] transition-all duration-300 flex flex-col items-center justify-center gap-3"
        >
          <div className="w-12 h-12 rounded-full bg-white/5 group-hover:bg-white/10 flex items-center justify-center transition-colors">
            <Plus className="h-6 w-6 text-gray-400 group-hover:text-gray-300" />
          </div>
          <span className="text-sm text-gray-400 group-hover:text-gray-300">Nuevo Proyecto</span>
        </button>

        {/* Project Cards */}
        {projects.map(project => (
          <div
            key={project.id}
            className="group relative aspect-[4/3] rounded-xl overflow-hidden cursor-pointer"
            onClick={() => router.push(`/project/${project.id}`)}
          >
            {/* Glassmorphism Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl" />
            <div className={`absolute inset-0 bg-gradient-to-br ${getTemplateColor(project.template_id)} opacity-50`} />
            <div className="absolute inset-0 border border-white/10 rounded-xl" />
            
            {/* Preview Thumbnail Area */}
            <div className="absolute inset-x-0 top-0 h-[60%] flex items-center justify-center overflow-hidden">
              <div className="w-[90%] h-[85%] rounded-lg bg-[#0d1117]/50 border border-white/5 overflow-hidden">
                {/* Mini Preview - Static representation */}
                <div className="w-full h-full flex flex-col">
                  <div className="h-6 bg-[#161b22] border-b border-white/5 flex items-center gap-1 px-2">
                    <div className="w-2 h-2 rounded-full bg-red-500/50" />
                    <div className="w-2 h-2 rounded-full bg-yellow-500/50" />
                    <div className="w-2 h-2 rounded-full bg-green-500/50" />
                  </div>
                  <div className="flex-1 p-2 flex flex-col gap-1">
                    <div className="h-2 w-3/4 bg-white/10 rounded" />
                    <div className="h-2 w-1/2 bg-white/5 rounded" />
                    <div className="h-2 w-2/3 bg-white/5 rounded" />
                    <div className="flex-1 mt-2 bg-white/[0.02] rounded" />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Info Section */}
            <div className="absolute inset-x-0 bottom-0 h-[40%] p-3 flex flex-col justify-end">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-white truncate group-hover:text-blue-400 transition-colors">
                    {project.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="h-3 w-3 text-gray-500" />
                    <span className="text-xs text-gray-500">
                      {formatDate(project.updated_at)}
                    </span>
                  </div>
                </div>
                
                {/* Menu Button */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                    <button className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-all">
                      <MoreHorizontal className="h-4 w-4 text-gray-400" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={e => {
                      e.stopPropagation()
                      router.push(`/project/${project.id}`)
                    }}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Abrir
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={e => {
                      e.stopPropagation()
                      setRenameProject(project)
                      setNewName(project.name)
                    }}>
                      <Edit3 className="h-4 w-4 mr-2" />
                      Renombrar
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={e => {
                        e.stopPropagation()
                        handleDuplicate(project)
                      }}
                      disabled={isDuplicating === project.id}
                    >
                      {isDuplicating === project.id ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Copy className="h-4 w-4 mr-2" />
                      )}
                      Duplicar
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={e => {
                        e.stopPropagation()
                        setDeleteProjectId(project.id)
                      }}
                      className="text-red-400 focus:text-red-400"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              {/* Badges */}
              <div className="flex items-center gap-2 mt-2">
                {project.is_published && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-green-500/10 text-green-400 border-green-500/30">
                    <Globe className="h-2.5 w-2.5 mr-1" />
                    Published
                  </Badge>
                )}
                {project.template_id && project.template_id !== 'empty' && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-white/5 text-gray-400 border-white/10">
                    {project.template_id}
                  </Badge>
                )}
              </div>
            </div>
            
            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl" />
          </div>
        ))}
      </div>

      {/* Empty State */}
      {projects.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <FolderKanban className="h-12 w-12 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400">No tienes proyectos aún</p>
          <p className="text-sm text-gray-500 mt-1">Escribe algo arriba para crear tu primer proyecto</p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteProjectId} onOpenChange={() => setDeleteProjectId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar proyecto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminarán todos los archivos y versiones del proyecto.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename Dialog */}
      <Dialog open={!!renameProject} onOpenChange={() => setRenameProject(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renombrar proyecto</DialogTitle>
            <DialogDescription>
              Ingresa el nuevo nombre para tu proyecto.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="Nombre del proyecto"
            onKeyDown={e => e.key === 'Enter' && handleRename()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameProject(null)} disabled={isRenaming}>
              Cancelar
            </Button>
            <Button onClick={handleRename} disabled={!newName.trim() || isRenaming}>
              {isRenaming && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ProjectGrid
