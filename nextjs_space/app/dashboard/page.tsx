'use client'

import { useState } from 'react'
import { Navbar } from '@/components/navbar'
import { Sidebar } from '@/components/sidebar'
import { PreviewPanel } from '@/components/preview/preview-panel'
import { ChatPanel } from '@/components/chat/chat-panel'
import { CreateProjectModal } from '@/components/create-project-modal'
import { PanelLeftClose, PanelLeft, MessageSquare, Monitor } from 'lucide-react'

export default function DashboardPage() {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activePanel, setActivePanel] = useState<'preview' | 'chat'>('preview')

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
            <div className="flex items-center gap-2">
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
              <span className="text-sm text-slate-400">Dashboard</span>
            </div>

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
          </div>

          {/* Panels */}
          <div className="flex-1 flex overflow-hidden p-4 gap-4">
            {/* Preview Panel - Hidden on mobile when chat is active */}
            <div className={`flex-1 ${activePanel === 'chat' ? 'hidden md:block' : ''}`}>
              <PreviewPanel />
            </div>

            {/* Chat Panel - Hidden on mobile when preview is active */}
            <div className={`w-full md:w-96 flex-shrink-0 ${activePanel === 'preview' ? 'hidden md:block' : ''}`}>
              <ChatPanel />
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
