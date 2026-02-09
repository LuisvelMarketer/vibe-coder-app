'use client'

import { useState, useEffect } from 'react'
import { Plus, FolderCode, Trash2, MoreVertical } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Project } from '@/lib/types'

interface SidebarProps {
  onCreateProject?: () => void
}

export function Sidebar({ onCreateProject }: SidebarProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects')
      if (res.ok) {
        const data = await res.json()
        setProjects(data?.data ?? [])
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project?')) return

    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
      if (res.ok) {
        setProjects(prev => prev.filter(p => p.id !== projectId))
        setMenuOpen(null)
      }
    } catch (error) {
      console.error('Failed to delete project:', error)
    }
  }

  return (
    <aside className="w-64 h-full bg-slate-800/50 dark:bg-slate-900/50 border-r border-slate-700/50 flex flex-col">
      <div className="p-4 border-b border-slate-700/50">
        <button
          onClick={onCreateProject}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          Nuevo Proyecto
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="text-xs font-medium text-slate-400 uppercase tracking-wide px-2 py-2">
          Mis Proyectos
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : projects?.length === 0 ? (
          <div className="text-center py-8 px-4">
            <FolderCode className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No projects yet</p>
            <p className="text-xs text-slate-500 mt-1">Create your first project to get started</p>
          </div>
        ) : (
          <div className="space-y-1">
            {projects?.map((project) => {
              const isActive = pathname === `/project/${project.id}`
              return (
                <div
                  key={project.id}
                  className={`group relative rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-500/10 border border-blue-500/30'
                      : 'hover:bg-slate-700/30'
                  }`}
                >
                  <Link
                    href={`/project/${project.id}`}
                    className="flex items-center gap-3 px-3 py-2.5"
                  >
                    <FolderCode className={`w-5 h-5 flex-shrink-0 ${
                      isActive ? 'text-blue-400' : 'text-slate-400'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${
                        isActive ? 'text-blue-300 font-medium' : 'text-slate-300'
                      }`}>
                        {project?.name ?? 'Untitled'}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {project?.updated_at ? new Date(project.updated_at).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </Link>

                  <button
                    onClick={() => setMenuOpen(menuOpen === project.id ? null : project.id)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded opacity-0 group-hover:opacity-100 hover:bg-slate-600/50 transition-all"
                  >
                    <MoreVertical className="w-4 h-4 text-slate-400" />
                  </button>

                  {menuOpen === project.id && (
                    <div className="absolute right-2 top-full mt-1 z-10 py-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl min-w-[120px]">
                      <button
                        onClick={() => handleDelete(project.id)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-slate-700/50"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}
