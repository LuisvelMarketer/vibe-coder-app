'use client'

import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { X, Save, Circle, Sparkles, FileCode, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// Dynamic import Monaco to avoid SSR issues
const Editor = dynamic(() => import('@monaco-editor/react'), { 
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#1e1e1e]">
      <div className="flex flex-col items-center gap-2">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400">Cargando editor...</span>
      </div>
    </div>
  )
})

export interface OpenFile {
  path: string
  content: string
  originalContent: string
  language: string
  isDirty: boolean
  isModifiedByAI?: boolean
  aiModifiedAt?: number
}

interface MultiFileEditorProps {
  projectId: string
  openFiles: OpenFile[]
  activeFilePath: string | null
  onFileChange: (path: string, content: string) => void
  onFileSave: (path: string, content: string) => Promise<void>
  onFileClose: (path: string) => void
  onActiveFileChange: (path: string) => void
  aiModifiedFiles?: Set<string>
  onAIModificationAcknowledged?: (path: string) => void
}

const getLanguageFromPath = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase() || ''
  const languageMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    json: 'json',
    css: 'css',
    scss: 'scss',
    html: 'html',
    md: 'markdown',
    yaml: 'yaml',
    yml: 'yaml',
    sql: 'sql',
    py: 'python',
    sh: 'shell',
    bash: 'shell',
    env: 'plaintext',
    gitignore: 'plaintext',
    prisma: 'prisma',
  }
  return languageMap[ext] || 'plaintext'
}

const getFileIcon = (path: string) => {
  const ext = path.split('.').pop()?.toLowerCase() || ''
  const iconColors: Record<string, string> = {
    ts: 'text-blue-400',
    tsx: 'text-blue-400',
    js: 'text-yellow-400',
    jsx: 'text-yellow-400',
    json: 'text-yellow-600',
    css: 'text-pink-400',
    scss: 'text-pink-400',
    html: 'text-orange-400',
    md: 'text-gray-400',
    prisma: 'text-teal-400',
  }
  return iconColors[ext] || 'text-gray-400'
}

export function MultiFileEditor({
  projectId,
  openFiles,
  activeFilePath,
  onFileChange,
  onFileSave,
  onFileClose,
  onActiveFileChange,
  aiModifiedFiles,
  onAIModificationAcknowledged
}: MultiFileEditorProps) {
  const [isSaving, setIsSaving] = useState<string | null>(null)
  const [showAINotification, setShowAINotification] = useState<string | null>(null)
  const editorRef = useRef<unknown>(null)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  
  const activeFile = useMemo(() => 
    openFiles.find(f => f.path === activeFilePath),
    [openFiles, activeFilePath]
  )

  // Auto-save with debounce
  const debouncedSave = useCallback((path: string, content: string) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    saveTimeoutRef.current = setTimeout(async () => {
      setIsSaving(path)
      try {
        await onFileSave(path, content)
      } catch (error) {
        console.error('Auto-save failed:', error)
        toast.error('Error al guardar automáticamente')
      } finally {
        setIsSaving(null)
      }
    }, 1500) // 1.5 second debounce
  }, [onFileSave])

  // Check for AI modifications
  useEffect(() => {
    if (aiModifiedFiles && activeFilePath && aiModifiedFiles.has(activeFilePath)) {
      setShowAINotification(activeFilePath)
      // Auto-dismiss after 5 seconds
      const timer = setTimeout(() => {
        setShowAINotification(null)
        onAIModificationAcknowledged?.(activeFilePath)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [aiModifiedFiles, activeFilePath, onAIModificationAcknowledged])

  const handleEditorChange = useCallback((value: string | undefined) => {
    if (value !== undefined && activeFilePath) {
      onFileChange(activeFilePath, value)
      debouncedSave(activeFilePath, value)
    }
  }, [activeFilePath, onFileChange, debouncedSave])

  const handleEditorMount = useCallback((editor: unknown) => {
    editorRef.current = editor
  }, [])

  const handleManualSave = useCallback(async (path: string) => {
    const file = openFiles.find(f => f.path === path)
    if (!file || !file.isDirty) return
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    setIsSaving(path)
    try {
      await onFileSave(path, file.content)
      toast.success('Archivo guardado')
    } catch (error) {
      toast.error('Error al guardar')
    } finally {
      setIsSaving(null)
    }
  }, [openFiles, onFileSave])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault()
      if (activeFilePath) {
        handleManualSave(activeFilePath)
      }
    }
  }, [activeFilePath, handleManualSave])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [])

  if (openFiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#1e1e1e] text-gray-400">
        <FileCode className="h-16 w-16 mb-4 opacity-20" />
        <p className="text-sm">Selecciona un archivo para editar</p>
        <p className="text-xs mt-1 opacity-50">Haz clic en un archivo del explorador</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e]">
      {/* AI Modification Notification */}
      {showAINotification && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2 px-4 py-2 bg-violet-600/90 backdrop-blur-sm rounded-lg shadow-lg border border-violet-500/50">
            <Sparkles className="h-4 w-4 text-white animate-pulse" />
            <span className="text-sm text-white font-medium">
              La IA ha modificado este archivo
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-white hover:bg-white/20"
              onClick={() => {
                setShowAINotification(null)
                if (activeFilePath) onAIModificationAcknowledged?.(activeFilePath)
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex-shrink-0 border-b border-[#3c3c3c] bg-[#252526]">
        <ScrollArea className="w-full">
          <div className="flex">
            {openFiles.map(file => {
              const isActive = file.path === activeFilePath
              const fileName = file.path.split('/').pop() || file.path
              const isAIModified = aiModifiedFiles?.has(file.path)
              
              return (
                <div
                  key={file.path}
                  className={cn(
                    "group flex items-center gap-1.5 px-3 py-2 border-r border-[#3c3c3c] cursor-pointer transition-colors min-w-0",
                    isActive 
                      ? "bg-[#1e1e1e] border-t-2 border-t-violet-500" 
                      : "bg-[#2d2d2d] hover:bg-[#323232] border-t-2 border-t-transparent",
                    isAIModified && "bg-violet-900/20"
                  )}
                  onClick={() => onActiveFileChange(file.path)}
                >
                  <FileCode className={cn("h-3.5 w-3.5 flex-shrink-0", getFileIcon(file.path))} />
                  
                  <span className={cn(
                    "text-xs truncate max-w-[120px]",
                    isActive ? "text-white" : "text-gray-400"
                  )}>
                    {fileName}
                  </span>
                  
                  {/* Dirty indicator */}
                  {file.isDirty && (
                    <Circle className="h-2 w-2 fill-current text-white flex-shrink-0" />
                  )}
                  
                  {/* Saving indicator */}
                  {isSaving === file.path && (
                    <Save className="h-3 w-3 text-violet-400 animate-pulse flex-shrink-0" />
                  )}
                  
                  {/* AI Modified indicator */}
                  {isAIModified && (
                    <Sparkles className="h-3 w-3 text-violet-400 animate-pulse flex-shrink-0" />
                  )}
                  
                  {/* Close button */}
                  <button
                    className="opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded p-0.5 transition-opacity flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      onFileClose(file.path)
                    }}
                  >
                    <X className="h-3 w-3 text-gray-400 hover:text-white" />
                  </button>
                </div>
              )
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Breadcrumb */}
      {activeFile && (
        <div className="flex items-center gap-1 px-3 py-1.5 bg-[#252526] border-b border-[#3c3c3c] text-xs text-gray-500">
          {activeFile.path.split('/').map((part, index, arr) => (
            <span key={index} className="flex items-center gap-1">
              <span className={index === arr.length - 1 ? 'text-gray-300' : ''}>
                {part}
              </span>
              {index < arr.length - 1 && <span className="text-gray-600">/</span>}
            </span>
          ))}
          
          {activeFile.isDirty && (
            <Badge variant="outline" className="ml-auto text-[10px] px-1.5 py-0 bg-yellow-500/10 text-yellow-400 border-yellow-500/30">
              Sin guardar
            </Badge>
          )}
          
          {activeFile.isModifiedByAI && (
            <Badge variant="outline" className="ml-2 text-[10px] px-1.5 py-0 bg-violet-500/10 text-violet-400 border-violet-500/30">
              <Sparkles className="h-2.5 w-2.5 mr-1" />
              Modificado por IA
            </Badge>
          )}
        </div>
      )}

      {/* Monaco Editor */}
      <div className="flex-1 overflow-hidden">
        {activeFile && (
          <Editor
            height="100%"
            language={activeFile.language}
            value={activeFile.content}
            theme="vs-dark"
            onChange={handleEditorChange}
            onMount={handleEditorMount}
            options={{
              fontSize: 13,
              fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
              fontLigatures: true,
              minimap: { enabled: true, scale: 1 },
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              formatOnPaste: true,
              formatOnType: true,
              tabSize: 2,
              wordWrap: 'on',
              lineNumbers: 'on',
              glyphMargin: true,
              folding: true,
              foldingStrategy: 'indentation',
              showFoldingControls: 'mouseover',
              bracketPairColorization: { enabled: true },
              guides: { bracketPairs: true, indentation: true },
              renderWhitespace: 'selection',
              padding: { top: 10 },
              automaticLayout: true,
            }}
          />
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#007acc] text-white text-xs">
        <div className="flex items-center gap-4">
          <span>{activeFile?.language || 'plaintext'}</span>
          {isSaving && (
            <span className="flex items-center gap-1">
              <Save className="h-3 w-3 animate-pulse" />
              Guardando...
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span>UTF-8</span>
          <span>Ctrl+S para guardar</span>
        </div>
      </div>
    </div>
  )
}

export default MultiFileEditor
