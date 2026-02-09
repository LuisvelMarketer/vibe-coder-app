'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/navbar'
import { Sidebar } from '@/components/sidebar'
import { PreviewPanel } from '@/components/preview/preview-panel'
import { ChatPanel } from '@/components/chat/chat-panel'
import { CreateProjectModal } from '@/components/create-project-modal'
import { PanelLeftClose, PanelLeft, MessageSquare, Monitor, Settings, Loader2 } from 'lucide-react'
import type { Project } from '@/lib/types'

export default function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params)
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activePanel, setActivePanel] = useState<'preview' | 'chat'>('preview')
  const router = useRouter()

  useEffect(() => {
    fetchProject()
  }, [projectId])

  const fetchProject = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`)
      if (res.status === 404) {
        router.push('/dashboard')
        return
      }
      if (res.ok) {
        const data = await res.json()
        setProject(data?.data ?? null)
      }
    } catch (error) {
      console.error('Failed to fetch project:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="h-screen flex flex-col bg-slate-900">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className={`transition-all duration-300 ${sidebarCollapsed ? 'w-0' : 'w-64'} overflow-hidden`}>
          <Sidebar onCreateProject={() => setShowCreateModal(true)} />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <div className="h-12 bg-slate-800/50 border-b border-slate-700/50 flex items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
                title={sidebarCollapsed ? 'Show Sidebar' : 'Hide Sidebar'}
              >
                {sidebarCollapsed ? (
                  <PanelLeft className="w-5 h-5 text-slate-400" />
                ) : (
                  <PanelLeftClose className="w-5 h-5 text-slate-400" />
                )}
              </button>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-white">{project?.name ?? 'Project'}</span>
                {project?.description && (
                  <span className="text-xs text-slate-500 hidden sm:inline">- {project.description}</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Mobile Panel Toggle */}
              <div className="flex items-center gap-1 md:hidden">
                <button
                  onClick={() => setActivePanel('preview')}
                  className={`p-2 rounded-lg transition-colors ${activePanel === 'preview' ? 'bg-blue-500/20 text-blue-400' : 'text-slate-400 hover:bg-slate-700/50'}`}
                >
                  <Monitor className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setActivePanel('chat')}
                  className={`p-2 rounded-lg transition-colors ${activePanel === 'chat' ? 'bg-purple-500/20 text-purple-400' : 'text-slate-400 hover:bg-slate-700/50'}`}
                >
                  <MessageSquare className="w-5 h-5" />
                </button>
              </div>

              <button
                className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
                title="Project Settings"
              >
                <Settings className="w-5 h-5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Panels */}
          <div className="flex-1 flex overflow-hidden p-4 gap-4">
            {/* Preview Panel */}
            <div className={`flex-1 ${activePanel === 'chat' ? 'hidden md:block' : ''}`}>
              <PreviewPanel projectId={projectId} />
            </div>

            {/* Chat Panel */}
            <div className={`w-full md:w-96 flex-shrink-0 ${activePanel === 'preview' ? 'hidden md:block' : ''}`}>
              <ChatPanel projectId={projectId} />
            </div>
          </div>
        </div>
      </div>

      <CreateProjectModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  )
}
