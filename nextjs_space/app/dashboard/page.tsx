'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Home, Search, FolderKanban, LayoutTemplate, Plug2, 
  Settings, HelpCircle, Plus, Sparkles, ArrowUp,
  Paperclip, Palette, Share2, Mic, ChevronDown,
  Image, FileText, Link2, Code, Layout, Zap,
  ExternalLink, MoreHorizontal, Globe, Trash2,
  Copy, Edit3, X
} from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

interface Project {
  id: string
  name: string
  description: string | null
  template_id: string | null
  created_at: string
  updated_at: string
}

const NAV_ITEMS = [
  { icon: Home, label: 'Home', id: 'home' },
  { icon: Search, label: 'Search', id: 'search' },
  { icon: FolderKanban, label: 'All Projects', id: 'projects' },
  { icon: LayoutTemplate, label: 'Templates', id: 'templates' },
  { icon: Plug2, label: 'Connectors', id: 'connectors' },
]

const TEMPLATE_COLORS: Record<string, { gradient: string, badge: string }> = {
  dashboard: { gradient: 'from-blue-500/20 to-cyan-500/20', badge: 'bg-blue-500/20 text-blue-300' },
  blog: { gradient: 'from-emerald-500/20 to-green-500/20', badge: 'bg-emerald-500/20 text-emerald-300' },
  landing: { gradient: 'from-purple-500/20 to-pink-500/20', badge: 'bg-purple-500/20 text-purple-300' },
  ecommerce: { gradient: 'from-orange-500/20 to-amber-500/20', badge: 'bg-orange-500/20 text-orange-300' },
  empty: { gradient: 'from-gray-500/20 to-slate-500/20', badge: 'bg-gray-500/20 text-gray-300' },
}

const CATEGORY_LABELS: Record<string, string> = {
  dashboard: 'SaaS Dashboard',
  blog: 'Content Platform',
  landing: 'Marketing Site',
  ecommerce: 'Consumer App',
  empty: 'Custom Project',
}

export default function DashboardPage() {
  const router = useRouter()
  const [userName, setUserName] = useState('Developer')
  const [activeNav, setActiveNav] = useState('home')
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [showProjects, setShowProjects] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const projectsRef = useRef<HTMLDivElement>(null)
  
  // Dialog states
  const [renameProject, setRenameProject] = useState<Project | null>(null)
  const [deleteProject, setDeleteProject] = useState<Project | null>(null)
  const [newName, setNewName] = useState('')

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

  useEffect(() => {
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
        setIsLoadingProjects(false)
      }
    }
    fetchProjects()
  }, [])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [inputValue])

  const handleSubmit = async () => {
    if (!inputValue.trim() || isLoading) return
    setIsLoading(true)
    try {
      const projectName = inputValue.slice(0, 50).trim() || 'New Project'
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: projectName,
          description: inputValue,
          template_id: 'empty',
          initial_prompt: inputValue
        })
      })
      const result = await response.json()
      if (result.success && result.data?.id) {
        sessionStorage.setItem(`initial_prompt_${result.data.id}`, inputValue)
        router.push(`/project/${result.data.id}`)
      }
    } catch (error) {
      console.error('Error creating project:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const scrollToProjects = () => {
    setShowProjects(true)
    setActiveNav('projects')
    setTimeout(() => {
      projectsRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  const handleRename = async () => {
    if (!renameProject || !newName.trim()) return
    try {
      const response = await fetch(`/api/projects/${renameProject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName })
      })
      if (response.ok) {
        setProjects(prev => prev.map(p => 
          p.id === renameProject.id ? { ...p, name: newName } : p
        ))
        toast.success('Proyecto renombrado')
      }
    } catch (error) {
      toast.error('Error al renombrar')
    } finally {
      setRenameProject(null)
      setNewName('')
    }
  }

  const handleDelete = async () => {
    if (!deleteProject) return
    try {
      const response = await fetch(`/api/projects/${deleteProject.id}`, {
        method: 'DELETE'
      })
      if (response.ok) {
        setProjects(prev => prev.filter(p => p.id !== deleteProject.id))
        toast.success('Proyecto eliminado')
      }
    } catch (error) {
      toast.error('Error al eliminar')
    } finally {
      setDeleteProject(null)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffDays === 0) return 'Hoy'
    if (diffDays === 1) return 'Ayer'
    if (diffDays < 7) return `Hace ${diffDays} días`
    return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })
  }

  const quickSuggestions = [
    { label: 'SaaS Dashboard', prompt: 'Create a modern SaaS dashboard with analytics' },
    { label: 'E-commerce', prompt: 'Build an e-commerce store with cart and checkout' },
    { label: 'AI Chatbot', prompt: 'Create an AI chatbot with streaming responses' },
    { label: 'Portfolio', prompt: 'Design a portfolio with projects showcase' },
  ]

  return (
    <div className="min-h-screen bg-[#0a0a12] flex overflow-hidden">
      {/* Animated Mesh Gradient Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-blue-600/25 rounded-full blur-[150px] animate-blob" />
        <div className="absolute top-[20%] right-[-5%] w-[600px] h-[600px] bg-purple-600/25 rounded-full blur-[150px] animate-blob animation-delay-2000" />
        <div className="absolute bottom-[-10%] left-[30%] w-[700px] h-[700px] bg-pink-600/20 rounded-full blur-[150px] animate-blob animation-delay-4000" />
        <div className="absolute top-[50%] left-[50%] w-[500px] h-[500px] bg-indigo-500/15 rounded-full blur-[130px] animate-blob animation-delay-3000" />
        <div 
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px'
          }}
        />
      </div>

      {/* Left Sidebar - Lovable Style */}
      <aside className="w-16 flex-shrink-0 border-r border-white/5 bg-black/20 backdrop-blur-xl flex flex-col items-center py-4 z-20">
        {/* Logo */}
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mb-8">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        
        {/* Nav Items */}
        <nav className="flex-1 flex flex-col items-center gap-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveNav(item.id)
                if (item.id === 'projects') scrollToProjects()
                if (item.id === 'home') {
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }
              }}
              className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200",
                activeNav === item.id 
                  ? "bg-white/10 text-white" 
                  : "text-gray-500 hover:text-white hover:bg-white/5"
              )}
              title={item.label}
            >
              <item.icon className="h-5 w-5" />
            </button>
          ))}
        </nav>
        
        {/* Bottom Items */}
        <div className="flex flex-col items-center gap-2">
          <button 
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 transition-all"
            title="Settings"
          >
            <Settings className="h-5 w-5" />
          </button>
          <button 
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 transition-all"
            title="Help"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-auto relative z-10">
        {/* Top Nav */}
        <Navbar />
        
        {/* Hero Section with OmniChat */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-[85vh] px-6">
          {/* Greeting */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 border border-white/10 mb-6">
              <Sparkles className="w-8 h-8 text-violet-400" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-3">
              What&apos;s on your mind, {userName}?
            </h1>
            <p className="text-gray-400 text-lg">
              Describe your app and watch Vibe-Coder bring it to life
            </p>
          </div>

          {/* OmniChat Input - Glassmorphism */}
          <div className="w-full max-w-3xl">
            <div className="relative group">
              {/* Glow effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-violet-600/20 via-purple-600/20 to-pink-600/20 rounded-2xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
              
              {/* Input Container */}
              <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Build me a project management tool with kanban boards..."
                  className="w-full bg-transparent text-white placeholder-gray-500 px-6 py-5 pr-14 resize-none focus:outline-none text-lg min-h-[60px] max-h-[200px]"
                  rows={1}
                />
                
                {/* Bottom toolbar inside input */}
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
                  <div className="flex items-center gap-1">
                    {/* Attach */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 px-3 text-gray-400 hover:text-white hover:bg-white/5 gap-2 text-xs">
                          <Paperclip className="h-4 w-4" />
                          Attach
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-48 p-2 bg-[#1a1a2e] border-white/10" align="start">
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Image className="h-4 w-4 text-blue-400" />
                          Image
                        </button>
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <FileText className="h-4 w-4 text-green-400" />
                          Document
                        </button>
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Link2 className="h-4 w-4 text-purple-400" />
                          URL
                        </button>
                      </PopoverContent>
                    </Popover>
                    
                    {/* Design */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 px-3 text-gray-400 hover:text-white hover:bg-white/5 gap-2 text-xs">
                          <Palette className="h-4 w-4" />
                          Design
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-48 p-2 bg-[#1a1a2e] border-white/10" align="start">
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Layout className="h-4 w-4 text-cyan-400" />
                          Layout
                        </button>
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Code className="h-4 w-4 text-orange-400" />
                          Components
                        </button>
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Palette className="h-4 w-4 text-pink-400" />
                          Theme
                        </button>
                      </PopoverContent>
                    </Popover>
                    
                    {/* Connectors */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 px-3 text-gray-400 hover:text-white hover:bg-white/5 gap-2 text-xs">
                          <Plug2 className="h-4 w-4" />
                          Connectors
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-48 p-2 bg-[#1a1a2e] border-white/10" align="start">
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Zap className="h-4 w-4 text-yellow-400" />
                          Supabase
                        </button>
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Share2 className="h-4 w-4 text-blue-400" />
                          Stripe
                        </button>
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 rounded-lg transition">
                          <Globe className="h-4 w-4 text-green-400" />
                          Vercel
                        </button>
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-white hover:bg-white/5">
                      <Mic className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={handleSubmit}
                      disabled={!inputValue.trim() || isLoading}
                      className="h-8 w-8 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      size="icon"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
              {quickSuggestions.map((suggestion) => (
                <button
                  key={suggestion.label}
                  onClick={() => setInputValue(suggestion.prompt)}
                  className="px-4 py-2 text-sm text-gray-400 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full transition-all hover:text-white"
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scroll indicator */}
          {projects.length > 0 && (
            <button 
              onClick={scrollToProjects}
              className="mt-12 flex flex-col items-center gap-2 text-gray-500 hover:text-gray-400 transition-colors"
            >
              <span className="text-xs">Ver proyectos ({projects.length})</span>
              <ChevronDown className="h-5 w-5 animate-bounce" />
            </button>
          )}
        </div>

        {/* Projects Grid Section */}
        <div 
          ref={projectsRef}
          className={cn(
            "transition-all duration-500 pb-20",
            showProjects || projects.length > 0 ? 'min-h-screen' : 'min-h-0'
          )}
        >
          <div className="max-w-7xl mx-auto px-6 py-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-white">Your Projects</h2>
                <p className="text-gray-500 text-sm mt-1">{projects.length} projects</p>
              </div>
              <Button 
                onClick={() => router.push('/dashboard')}
                className="gap-2 bg-violet-600 hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" />
                New Project
              </Button>
            </div>

            {/* Glassmorphism Project Cards Grid */}
            {isLoadingProjects ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-64 rounded-2xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : projects.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <FolderKanban className="h-8 w-8 text-gray-500" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">No projects yet</h3>
                <p className="text-gray-500 text-sm">Create your first project using the chat above</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => {
                  const template = project.template_id || 'empty'
                  const colors = TEMPLATE_COLORS[template] || TEMPLATE_COLORS.empty
                  const category = CATEGORY_LABELS[template] || 'Custom Project'
                  
                  return (
                    <div
                      key={project.id}
                      className="group relative rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 overflow-hidden hover:border-white/20 transition-all duration-300 cursor-pointer"
                      onClick={() => router.push(`/project/${project.id}`)}
                    >
                      {/* Mini Preview Window */}
                      <div className={cn(
                        "h-40 bg-gradient-to-br p-4",
                        colors.gradient
                      )}>
                        {/* Fake browser chrome */}
                        <div className="bg-[#1a1a2e]/80 rounded-lg h-full overflow-hidden">
                          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/5">
                            <div className="w-2 h-2 rounded-full bg-red-400" />
                            <div className="w-2 h-2 rounded-full bg-yellow-400" />
                            <div className="w-2 h-2 rounded-full bg-green-400" />
                            <div className="flex-1 mx-2">
                              <div className="h-3 w-24 bg-white/5 rounded" />
                            </div>
                          </div>
                          <div className="p-3 space-y-2">
                            <div className="h-2 w-full bg-white/5 rounded" />
                            <div className="h-2 w-3/4 bg-white/5 rounded" />
                            <div className="h-2 w-1/2 bg-white/5 rounded" />
                            <div className="flex gap-2 mt-4">
                              <div className="h-6 w-16 bg-violet-500/20 rounded" />
                              <div className="h-6 w-12 bg-white/5 rounded" />
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Card Content */}
                      <div className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
                              {project.name}
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">
                              Updated {formatDate(project.updated_at)}
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-[#1a1a2e] border-white/10">
                              <DropdownMenuItem 
                                onClick={(e) => { e.stopPropagation(); router.push(`/project/${project.id}`) }}
                                className="text-gray-300 focus:text-white focus:bg-white/5"
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Open
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={(e) => { e.stopPropagation(); setRenameProject(project); setNewName(project.name) }}
                                className="text-gray-300 focus:text-white focus:bg-white/5"
                              >
                                <Edit3 className="h-4 w-4 mr-2" />
                                Rename
                              </DropdownMenuItem>
                              <DropdownMenuSeparator className="bg-white/5" />
                              <DropdownMenuItem 
                                onClick={(e) => { e.stopPropagation(); setDeleteProject(project) }}
                                className="text-red-400 focus:text-red-300 focus:bg-red-500/10"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        
                        {/* Badges */}
                        <div className="flex items-center gap-2 mt-3">
                          <Badge className={cn("text-[10px] px-2 py-0.5", colors.badge)}>
                            {category}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  )
                })}
                
                {/* New Project Card */}
                <button
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="rounded-2xl border-2 border-dashed border-white/10 hover:border-violet-500/50 h-64 flex flex-col items-center justify-center gap-3 text-gray-500 hover:text-violet-400 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-white/5 group-hover:bg-violet-500/10 flex items-center justify-center transition-colors">
                    <Plus className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-medium">Create New Project</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Rename Dialog */}
      <Dialog open={!!renameProject} onOpenChange={() => setRenameProject(null)}>
        <DialogContent className="bg-[#1a1a2e] border-white/10">
          <DialogHeader>
            <DialogTitle>Rename Project</DialogTitle>
            <DialogDescription className="text-gray-400">
              Enter a new name for your project.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Project name"
            className="bg-white/5 border-white/10"
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameProject(null)}>Cancel</Button>
            <Button onClick={handleRename} disabled={!newName.trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteProject} onOpenChange={() => setDeleteProject(null)}>
        <AlertDialogContent className="bg-[#1a1a2e] border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              Are you sure you want to delete "{deleteProject?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 hover:bg-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-500">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
