'use client'

import { useState, useEffect, useRef } from 'react'
import { PanelLeftClose, PanelLeft, FolderKanban, ChevronDown } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { Sidebar } from '@/components/sidebar'
import { Button } from '@/components/ui/button'
import { OmniChat } from '@/components/omni-chat'
import { ProjectGrid } from '@/components/project-grid'
import { createClient } from '@/lib/supabase/client'

export default function DashboardPage() {
  const [showSidebar, setShowSidebar] = useState(true)
  const [userName, setUserName] = useState('Developer')
  const [showProjects, setShowProjects] = useState(false)
  const projectsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        const name = user.email.split('@')[0]
        setUserName(name.charAt(0).toUpperCase() + name.slice(1))
      }
    }
    fetchUser()
  }, [])

  const scrollToProjects = () => {
    setShowProjects(true)
    setTimeout(() => {
      projectsRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden relative">
      {/* Animated Mesh Gradient Background */}
      <div className="fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[#0a0a14]" />
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[120px] animate-blob" />
        <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] animate-blob animation-delay-2000" />
        <div className="absolute bottom-1/4 left-1/3 w-[550px] h-[550px] bg-indigo-600/15 rounded-full blur-[120px] animate-blob animation-delay-4000" />
        <div className="absolute bottom-0 right-1/3 w-[450px] h-[450px] bg-violet-500/15 rounded-full blur-[100px] animate-blob animation-delay-3000" />
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0a0a14]/80" />
      </div>

      {/* Content Layer */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />
        
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar */}
          {showSidebar && (
            <div className="w-64 flex-shrink-0 border-r border-white/5 bg-[#0d0d1a]/80 backdrop-blur-xl">
              <Sidebar />
            </div>
          )}

          {/* Main Content */}
          <div className="flex-1 flex flex-col overflow-auto">
            {/* Mobile Toggle */}
            <div className="flex items-center justify-between p-3 border-b border-white/5 bg-[#0d0d1a]/60 backdrop-blur-sm lg:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSidebar(!showSidebar)}
                className="text-gray-400 hover:text-white"
              >
                {showSidebar ? (
                  <PanelLeftClose className="h-5 w-5" />
                ) : (
                  <PanelLeft className="h-5 w-5" />
                )}
              </Button>
              <span className="text-sm text-gray-400">Vibe Coding</span>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-gray-400 hover:text-white"
                onClick={scrollToProjects}
              >
                <FolderKanban className="h-5 w-5" />
              </Button>
            </div>

            {/* Desktop Toggle */}
            <div className="hidden lg:flex items-center justify-between p-2 border-b border-white/5 bg-transparent">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSidebar(!showSidebar)}
                className="text-gray-400 hover:text-white hover:bg-white/5"
              >
                {showSidebar ? (
                  <PanelLeftClose className="h-5 w-5" />
                ) : (
                  <PanelLeft className="h-5 w-5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={scrollToProjects}
                className="text-gray-400 hover:text-white hover:bg-white/5 gap-2"
              >
                <FolderKanban className="h-4 w-4" />
                Ver proyectos
              </Button>
            </div>

            {/* OmniChat Container */}
            <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] px-4">
              <OmniChat userName={userName} />
              
              {/* Scroll indicator */}
              <button 
                onClick={scrollToProjects}
                className="mt-8 flex flex-col items-center gap-2 text-gray-500 hover:text-gray-400 transition-colors"
              >
                <span className="text-xs">Tus proyectos</span>
                <ChevronDown className="h-5 w-5 animate-bounce" />
              </button>
            </div>

            {/* Projects Section */}
            <div 
              ref={projectsRef}
              className={`transition-all duration-500 ${showProjects ? 'min-h-screen' : 'min-h-[50vh]'}`}
            >
              <div className="max-w-7xl mx-auto px-6 py-12">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Tus Proyectos</h2>
                    <p className="text-gray-500 text-sm mt-1">Gestiona y accede a todos tus proyectos</p>
                  </div>
                </div>
                
                <ProjectGrid />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
