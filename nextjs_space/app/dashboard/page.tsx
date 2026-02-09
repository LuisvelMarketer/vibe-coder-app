'use client'

import { useState, useEffect } from 'react'
import { PanelLeftClose, PanelLeft, Plus, FolderKanban } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { Sidebar } from '@/components/sidebar'
import { Button } from '@/components/ui/button'
import { OmniChat } from '@/components/omni-chat'
import { createClient } from '@/lib/supabase/client'

export default function DashboardPage() {
  const [showSidebar, setShowSidebar] = useState(true)
  const [userName, setUserName] = useState('Developer')

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        // Extract name from email (before @)
        const name = user.email.split('@')[0]
        // Capitalize first letter
        setUserName(name.charAt(0).toUpperCase() + name.slice(1))
      }
    }
    fetchUser()
  }, [])

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden relative">
      {/* Animated Mesh Gradient Background */}
      <div className="fixed inset-0 z-0 overflow-hidden">
        {/* Base gradient */}
        <div className="absolute inset-0 bg-[#0a0a14]" />
        
        {/* Animated gradient blobs */}
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[120px] animate-blob" />
        <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] animate-blob animation-delay-2000" />
        <div className="absolute bottom-1/4 left-1/3 w-[550px] h-[550px] bg-indigo-600/15 rounded-full blur-[120px] animate-blob animation-delay-4000" />
        <div className="absolute bottom-0 right-1/3 w-[450px] h-[450px] bg-violet-500/15 rounded-full blur-[100px] animate-blob animation-delay-3000" />
        
        {/* Subtle grid overlay */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}
        />
        
        {/* Radial fade */}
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
          <div className="flex-1 flex flex-col overflow-hidden">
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
              <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                <FolderKanban className="h-5 w-5" />
              </Button>
            </div>

            {/* Desktop Toggle */}
            <div className="hidden lg:flex items-center p-2 border-b border-white/5 bg-transparent">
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
            </div>

            {/* OmniChat Container */}
            <div className="flex-1 flex items-center justify-center overflow-auto">
              <OmniChat userName={userName} />
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
