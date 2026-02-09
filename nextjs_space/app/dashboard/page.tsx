'use client'

import { useState } from 'react'
import { PanelLeftClose, PanelLeft, MessageSquare, Eye } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { Sidebar } from '@/components/sidebar'
import { PreviewPanel } from '@/components/preview/preview-panel'
import { ChatPanel } from '@/components/chat/chat-panel'
import { Button } from '@/components/ui/button'
import { CreateProjectModal } from '@/components/create-project-modal'

export default function DashboardPage() {
  const [showSidebar, setShowSidebar] = useState(true)
  const [activePanel, setActivePanel] = useState<'preview' | 'chat'>('preview')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {showSidebar && (
          <div className="w-64 flex-shrink-0 border-r border-border">
            <Sidebar />
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Mobile Toggle & Panel Switcher */}
          <div className="flex items-center justify-between p-2 border-b border-border bg-muted/30 lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              {showSidebar ? (
                <PanelLeftClose className="h-5 w-5" />
              ) : (
                <PanelLeft className="h-5 w-5" />
              )}
            </Button>
            <div className="flex gap-2">
              <Button
                variant={activePanel === 'preview' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActivePanel('preview')}
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button
                variant={activePanel === 'chat' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActivePanel('chat')}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Chat
              </Button>
            </div>
          </div>

          {/* Desktop: Side by Side */}
          <div className="hidden lg:flex flex-1 overflow-hidden">
            {/* Preview Panel */}
            <div className="flex-1 min-w-0">
              <PreviewPanel />
            </div>

            {/* Chat Panel */}
            <div className="w-96 flex-shrink-0">
              <ChatPanel />
            </div>
          </div>

          {/* Mobile: Single Panel */}
          <div className="flex-1 lg:hidden overflow-hidden">
            {activePanel === 'preview' ? (
              <PreviewPanel />
            ) : (
              <ChatPanel />
            )}
          </div>
        </div>
      </div>

      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  )
}
