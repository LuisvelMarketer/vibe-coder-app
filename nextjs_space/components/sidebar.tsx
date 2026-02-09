'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  FolderKanban, Plus, Trash2, MoreVertical, Loader2,
  Home, Search, Grid3X3, Sparkles, Settings, HelpCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AuraLogo } from '@/components/aura-logo'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { CreateProjectModal } from './create-project-modal'
import { toast } from 'sonner'

interface Project {
  id: string
  name: string
  description: string | null
  created_at: string
}

const navItems = [
  { icon: Home, label: 'Inicio', href: '/dashboard' },
  { icon: Search, label: 'Buscar', href: '#' },
  { icon: Grid3X3, label: 'Proyectos', href: '/dashboard' },
  { icon: Sparkles, label: 'Templates', href: '#' },
]

const bottomItems = [
  { icon: Settings, label: 'Configuración', href: '#' },
  { icon: HelpCircle, label: 'Ayuda', href: '#' },
]

export function Sidebar() {
  const pathname = usePathname()
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const fetchProjects = async () => {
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
  }

  useEffect(() => {
    fetchProjects()
  }, [])

  const handleDeleteProject = async (projectId: string, projectName: string) => {
    if (!confirm(`¿Eliminar "${projectName}"?`)) return

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setProjects(prev => prev.filter(p => p.id !== projectId))
        toast.success('Proyecto eliminado')
      }
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const activeProjectId = pathname.startsWith('/project/') 
    ? pathname.split('/')[2] 
    : null

  return (
    <TooltipProvider delayDuration={0}>
      <div 
        className={`h-screen flex flex-col aura-glass border-r border-white/5 transition-all duration-300 ${
          expanded ? 'w-64' : 'w-16'
        }`}
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
      >
        {/* Logo */}
        <div className="p-3 flex items-center justify-center h-16 border-b border-white/5">
          <Link href="/dashboard" className="flex items-center gap-2">
            <AuraLogo size="sm" showGlow={true} />
            {expanded && (
              <span className="text-lg font-bold aura-gradient-text whitespace-nowrap">
                Aura
              </span>
            )}
          </Link>
        </div>

        {/* Navigation */}
        <div className="p-2">
          {navItems.map((item) => (
            <Tooltip key={item.label}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                    pathname === item.href
                      ? 'bg-white/10 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  {expanded && (
                    <span className="text-sm whitespace-nowrap">{item.label}</span>
                  )}
                </Link>
              </TooltipTrigger>
              {!expanded && (
                <TooltipContent side="right" className="aura-glass border-white/10">
                  {item.label}
                </TooltipContent>
              )}
            </Tooltip>
          ))}
        </div>

        {/* Projects */}
        <div className="flex-1 flex flex-col min-h-0 px-2">
          {expanded && (
            <>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Proyectos
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 hover:bg-white/10"
                  onClick={() => setShowCreateModal(true)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <ScrollArea className="flex-1">
                <div className="space-y-1">
                  {isLoading ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-5 w-5 animate-spin text-aura-indigo" />
                    </div>
                  ) : projects.length === 0 ? (
                    <p className="text-center text-gray-500 text-sm py-4 px-2">
                      Sin proyectos
                    </p>
                  ) : (
                    projects.map((project) => (
                      <div
                        key={project.id}
                        className={`group flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                          activeProjectId === project.id
                            ? 'bg-gradient-to-r from-aura-indigo/20 to-aura-cyan/10 border-l-2 border-aura-indigo'
                            : 'hover:bg-white/5'
                        }`}
                      >
                        <FolderKanban className={`h-4 w-4 flex-shrink-0 ${
                          activeProjectId === project.id ? 'text-aura-cyan' : 'text-gray-400'
                        }`} />
                        <Link
                          href={`/project/${project.id}`}
                          className="flex-1 truncate text-sm text-gray-300 hover:text-white"
                        >
                          {project.name}
                        </Link>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:bg-white/10"
                            >
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="aura-glass border-white/10">
                            <DropdownMenuItem
                              className="text-red-400 focus:text-red-400"
                              onClick={() => handleDeleteProject(project.id, project.name)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </>
          )}

          {!expanded && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mx-auto mt-2 hover:bg-white/10"
                  onClick={() => setShowCreateModal(true)}
                >
                  <Plus className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="aura-glass border-white/10">
                Nuevo Proyecto
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="p-2 border-t border-white/5">
          {bottomItems.map((item) => (
            <Tooltip key={item.label}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className="flex items-center gap-3 p-3 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  {expanded && (
                    <span className="text-sm whitespace-nowrap">{item.label}</span>
                  )}
                </Link>
              </TooltipTrigger>
              {!expanded && (
                <TooltipContent side="right" className="aura-glass border-white/10">
                  {item.label}
                </TooltipContent>
              )}
            </Tooltip>
          ))}
        </div>

        <CreateProjectModal
          isOpen={showCreateModal}
          onClose={() => {
            fetchProjects()
            setShowCreateModal(false)
          }}
        />
      </div>
    </TooltipProvider>
  )
}
