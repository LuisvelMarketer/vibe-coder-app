'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Paperclip, Palette, Share2, ArrowUp, Sparkles, Mic, X, Image, FileText, Link2, Code, Layout, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

interface OmniChatProps {
  userName?: string
}

export function OmniChat({ userName = 'Developer' }: OmniChatProps) {
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const [designMenuOpen, setDesignMenuOpen] = useState(false)
  const [connectorsMenuOpen, setConnectorsMenuOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const router = useRouter()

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
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
        return
      }

      // Generate project name from prompt
      const projectName = inputValue.slice(0, 50).trim() || 'New Project'
      
      // Create project with initial_prompt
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
        // Store initial prompt in sessionStorage for the project page to use
        sessionStorage.setItem(`initial_prompt_${result.data.id}`, inputValue)
        router.push(`/project/${result.data.id}`)
      } else {
        console.error('Failed to create project:', result.error)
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

  const quickSuggestions = [
    { label: 'SaaS Dashboard', prompt: 'Create a modern SaaS dashboard with analytics, user management, and billing integration' },
    { label: 'E-commerce App', prompt: 'Build an e-commerce storefront with product catalog, shopping cart, and checkout flow' },
    { label: 'AI Chatbot', prompt: 'Create an AI-powered chatbot interface with conversation history and streaming responses' },
    { label: 'Portfolio', prompt: 'Design a professional portfolio website with projects showcase and contact form' },
  ]

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-4xl mx-auto p-8 space-y-8">
      {/* Header con icono y saludo */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-white/10 mb-2">
          <Sparkles className="w-8 h-8 text-blue-400" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
          What&apos;s on your mind, {userName}?
        </h1>
        <p className="text-gray-400 text-lg">
          Describe your app and watch Vibe-Coder bring it to life
        </p>
      </div>

      {/* Contenedor del Chat */}
      <div className="w-full relative group">
        {/* Efecto de resplandor de fondo (Glow) */}
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity duration-500" />
        
        {/* Input Container */}
        <div className="relative bg-[#1a1a2e]/90 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl">
          <textarea
            ref={textareaRef}
            className="w-full bg-transparent text-white p-6 pb-20 text-lg focus:outline-none resize-none placeholder:text-gray-500 min-h-[140px]"
            placeholder="Ask Vibe-Coder to create a prototype..."
            rows={3}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />

          {/* Barra de Herramientas Inferior */}
          <div className="absolute bottom-0 left-0 right-0 p-4 flex items-center justify-between bg-gradient-to-t from-[#1a1a2e] to-transparent">
            <div className="flex items-center gap-2 text-sm">
              {/* New Project Button */}
              <button 
                className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 transition-colors"
                onClick={() => router.push('/dashboard')}
              >
                <Plus className="w-5 h-5" />
              </button>
              
              <div className="h-4 w-[1px] bg-white/10 mx-1" />
              
              {/* Attach Menu */}
              <Popover open={attachMenuOpen} onOpenChange={setAttachMenuOpen}>
                <PopoverTrigger asChild>
                  <button className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/5 rounded-lg text-gray-400 transition-colors text-sm">
                    <Paperclip className="w-4 h-4" />
                    <span className="hidden sm:inline">Attach</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-2 bg-[#1a1a2e] border-white/10" align="start">
                  <div className="space-y-1">
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <Image className="w-4 h-4 text-blue-400" />
                      <span>Upload Image</span>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <FileText className="w-4 h-4 text-green-400" />
                      <span>Upload Document</span>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <Link2 className="w-4 h-4 text-purple-400" />
                      <span>Paste URL</span>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <Code className="w-4 h-4 text-orange-400" />
                      <span>Import from GitHub</span>
                    </button>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/10">
                    <p className="text-xs text-gray-500 px-3">Coming soon...</p>
                  </div>
                </PopoverContent>
              </Popover>
              
              {/* Design Menu */}
              <Popover open={designMenuOpen} onOpenChange={setDesignMenuOpen}>
                <PopoverTrigger asChild>
                  <button className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/5 rounded-lg text-gray-400 transition-colors text-sm">
                    <Palette className="w-4 h-4" />
                    <span className="hidden sm:inline">Design</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-2 bg-[#1a1a2e] border-white/10" align="start">
                  <div className="space-y-1">
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <Layout className="w-4 h-4 text-blue-400" />
                      <div className="text-left">
                        <span className="block">Modern Minimal</span>
                        <span className="text-xs text-gray-500">Clean, spacious design</span>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <div className="text-left">
                        <span className="block">Glassmorphism</span>
                        <span className="text-xs text-gray-500">Frosted glass effects</span>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <Zap className="w-4 h-4 text-yellow-400" />
                      <div className="text-left">
                        <span className="block">Neobrutalism</span>
                        <span className="text-xs text-gray-500">Bold, playful style</span>
                      </div>
                    </button>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/10">
                    <p className="text-xs text-gray-500 px-3">Style preferences coming soon...</p>
                  </div>
                </PopoverContent>
              </Popover>
              
              {/* Connectors Menu */}
              <Popover open={connectorsMenuOpen} onOpenChange={setConnectorsMenuOpen}>
                <PopoverTrigger asChild>
                  <button className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/5 rounded-lg text-gray-400 transition-colors text-sm">
                    <Share2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Connectors</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-2 bg-[#1a1a2e] border-white/10" align="start">
                  <div className="space-y-1">
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <div className="w-6 h-6 rounded bg-green-500/20 flex items-center justify-center">
                        <span className="text-xs font-bold text-green-400">S</span>
                      </div>
                      <div className="text-left">
                        <span className="block">Supabase</span>
                        <span className="text-xs text-gray-500">Database & Auth</span>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <div className="w-6 h-6 rounded bg-purple-500/20 flex items-center justify-center">
                        <span className="text-xs font-bold text-purple-400">St</span>
                      </div>
                      <div className="text-left">
                        <span className="block">Stripe</span>
                        <span className="text-xs text-gray-500">Payments</span>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/5 text-gray-300 text-sm transition-colors">
                      <div className="w-6 h-6 rounded bg-blue-500/20 flex items-center justify-center">
                        <span className="text-xs font-bold text-blue-400">V</span>
                      </div>
                      <div className="text-left">
                        <span className="block">Vercel</span>
                        <span className="text-xs text-gray-500">Deployment</span>
                      </div>
                    </button>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/10">
                    <p className="text-xs text-gray-500 px-3">API integrations coming soon...</p>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex items-center gap-3">
              {/* Voice Button */}
              <button className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 transition-all">
                <Mic className="w-5 h-5" />
              </button>
              
              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={!inputValue.trim() || isLoading}
                className={`p-2.5 rounded-xl transition-all duration-200 ${
                  inputValue.trim() && !isLoading
                    ? 'bg-blue-600 text-white scale-105 shadow-lg shadow-blue-600/30 hover:bg-blue-500' 
                    : 'bg-white/5 text-gray-600 cursor-not-allowed'
                }`}
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <ArrowUp className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sugerencias Rápidas */}
      <div className="flex flex-wrap justify-center gap-2 pt-4">
        {quickSuggestions.map((suggestion) => (
          <button
            key={suggestion.label}
            onClick={() => setInputValue(suggestion.prompt)}
            className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-gray-400 text-sm hover:bg-white/10 hover:border-white/20 hover:text-gray-300 transition-all"
          >
            {suggestion.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default OmniChat
