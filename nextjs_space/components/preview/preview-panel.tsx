'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { 
  RefreshCw, Maximize2, Code2, Eye, FileCode, Loader2,
  Monitor, Smartphone, Tablet, RotateCcw, Zap, AlertTriangle,
  CheckCircle2, XCircle, Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/toggle-group'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackFileExplorer,
  useSandpack,
  SandpackConsole,
} from '@codesandbox/sandpack-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { SandpackFiles } from '@/lib/types'

interface PreviewPanelProps {
  projectId?: string
  refreshTrigger?: number
  realtimeFiles?: Map<string, string>
  onAutoFix?: (errorMessage: string) => void // Callback to send error to AI
}

interface ProjectFile {
  id: string
  file_path: string
  file_content: string
}

interface RuntimeError {
  message: string
  timestamp: number
  file?: string
  line?: number
  autoFixAttempted?: boolean
}

type DeviceType = 'desktop' | 'tablet' | 'mobile'

const DEVICE_SIZES: Record<DeviceType, { width: number; height: number; label: string }> = {
  desktop: { width: 100, height: 100, label: 'Desktop' },
  tablet: { width: 768, height: 1024, label: 'Tablet' },
  mobile: { width: 375, height: 812, label: 'iPhone' },
}

// Component to detect and report Sandpack errors
function ErrorDetector({ 
  onError, 
  autoHealEnabled 
}: { 
  onError: (error: RuntimeError) => void
  autoHealEnabled: boolean 
}) {
  const { sandpack } = useSandpack()
  const lastErrorRef = useRef<string | null>(null)
  
  useEffect(() => {
    // Monitor for bundler errors
    const checkErrors = () => {
      const bundlerState = sandpack.status
      
      if (bundlerState === 'idle') {
        // Check for errors in the error state
        const errors = sandpack.error
        if (errors && errors.message) {
          const errorKey = `${errors.message}-${Date.now()}`
          
          // Avoid duplicate error reports
          if (lastErrorRef.current !== errors.message) {
            lastErrorRef.current = errors.message
            
            onError({
              message: errors.message,
              timestamp: Date.now(),
              file: errors.path,
              line: errors.line
            })
          }
        } else {
          lastErrorRef.current = null
        }
      }
    }
    
    // Check periodically
    const interval = setInterval(checkErrors, 2000)
    return () => clearInterval(interval)
  }, [sandpack, onError])
  
  return null
}

// Component to handle Sandpack refresh
function SandpackRefresher({ onRefresh }: { onRefresh: () => void }) {
  const { sandpack } = useSandpack()
  
  useEffect(() => {
    sandpack.resetAllFiles()
  }, [onRefresh, sandpack])
  
  return null
}

export function PreviewPanel({ 
  projectId, 
  refreshTrigger = 0, 
  realtimeFiles = new Map(),
  onAutoFix
}: PreviewPanelProps) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview')
  const [lastRefresh, setLastRefresh] = useState(Date.now())
  const [sandpackKey, setSandpackKey] = useState(0)
  const [deviceType, setDeviceType] = useState<DeviceType>('desktop')
  const [isFullscreen, setIsFullscreen] = useState(false)
  
  // Self-Healing state
  const [autoHealEnabled, setAutoHealEnabled] = useState(true)
  const [runtimeErrors, setRuntimeErrors] = useState<RuntimeError[]>([])
  const [isAutoFixing, setIsAutoFixing] = useState(false)
  const [lastAutoFixTime, setLastAutoFixTime] = useState(0)
  const autoFixCooldown = 10000 // 10 seconds between auto-fix attempts

  const fetchFiles = useCallback(async () => {
    if (!projectId) return
    
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch(`/api/projects/${projectId}/files`)
      const data = await response.json()
      
      if (data.success) {
        setFiles(data.data || [])
      } else {
        setError(data.error || 'Failed to load files')
      }
    } catch (err) {
      console.error('Failed to fetch files:', err)
      setError('Failed to load project files')
    } finally {
      setIsLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles, refreshTrigger])

  useEffect(() => {
    if (realtimeFiles.size > 0) {
      setSandpackKey(prev => prev + 1)
      // Clear errors when new files come in (AI might have fixed it)
      if (isAutoFixing) {
        setRuntimeErrors([])
        setIsAutoFixing(false)
      }
    }
  }, [realtimeFiles, isAutoFixing])

  // Handle runtime errors and trigger auto-fix
  const handleRuntimeError = useCallback((error: RuntimeError) => {
    setRuntimeErrors(prev => {
      // Keep only last 5 errors
      const updated = [...prev, error].slice(-5)
      return updated
    })
    
    // Auto-fix logic
    const now = Date.now()
    if (
      autoHealEnabled && 
      onAutoFix && 
      !isAutoFixing &&
      now - lastAutoFixTime > autoFixCooldown
    ) {
      setIsAutoFixing(true)
      setLastAutoFixTime(now)
      
      // Build error context for AI
      const errorContext = `
❌ ERROR DETECTADO EN PREVIEW:

Mensaje: ${error.message}
${error.file ? `Archivo: ${error.file}` : ''}
${error.line ? `Línea: ${error.line}` : ''}

Por favor, analiza este error y corrige el código automáticamente. Genera las acciones necesarias para solucionar el problema.
      `.trim()
      
      toast.info('Self-Healing activado', {
        description: 'Enviando error a la IA para corrección automática...',
        icon: <Sparkles className="h-4 w-4 text-violet-400" />
      })
      
      onAutoFix(errorContext)
    }
  }, [autoHealEnabled, onAutoFix, isAutoFixing, lastAutoFixTime])

  const handleRefresh = () => {
    setLastRefresh(Date.now())
    setRuntimeErrors([])
    fetchFiles()
  }

  const clearErrors = () => {
    setRuntimeErrors([])
    setIsAutoFixing(false)
  }

  // Convert project files to Sandpack format
  const getSandpackFiles = (): SandpackFiles => {
    if (files.length === 0 && realtimeFiles.size === 0) {
      return {
        '/App.tsx': {
          code: `export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-8">
      <div className="text-center">
        <div className="w-16 h-16 bg-violet-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <span className="text-3xl">🚀</span>
        </div>
        <h1 className="text-3xl font-bold text-white mb-3">
          Tu proyecto está listo
        </h1>
        <p className="text-gray-400 max-w-md">
          Usa el chat para crear archivos y ver el preview aquí en tiempo real.
        </p>
      </div>
    </div>
  )
}`,
          active: true
        },
        '/index.tsx': {
          code: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)`,
          hidden: true
        },
        '/styles.css': {
          code: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #0a0a0a;
  color: #fafafa;
  margin: 0;
}`,
          hidden: true
        }
      }
    }

    const sandpackFiles: SandpackFiles = {}
    let hasAppFile = false
    let hasIndexFile = false

    for (const file of files) {
      const path = file.file_path.startsWith('/') ? file.file_path : `/${file.file_path}`
      sandpackFiles[path] = {
        code: file.file_content,
        active: path === '/App.tsx' || path === '/app.tsx'
      }
      
      if (path.toLowerCase() === '/app.tsx' || path.toLowerCase() === '/app.jsx') hasAppFile = true
      if (path.toLowerCase() === '/index.tsx' || path.toLowerCase() === '/index.jsx') hasIndexFile = true
    }

    realtimeFiles.forEach((content, filePath) => {
      const path = filePath.startsWith('/') ? filePath : `/${filePath}`
      sandpackFiles[path] = {
        code: content,
        active: path === '/App.tsx' || path === '/app.tsx'
      }
      
      if (path.toLowerCase() === '/app.tsx' || path.toLowerCase() === '/app.jsx') hasAppFile = true
      if (path.toLowerCase() === '/index.tsx' || path.toLowerCase() === '/index.jsx') hasIndexFile = true
    })

    if (!hasAppFile) {
      sandpackFiles['/App.tsx'] = {
        code: `export default function App() {
  return <div className="p-8 text-white">Hello from Vibe Coding!</div>
}`,
        active: true
      }
    }

    if (!hasIndexFile) {
      sandpackFiles['/index.tsx'] = {
        code: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)`,
        hidden: true
      }
    }

    if (!sandpackFiles['/styles.css'] && !sandpackFiles['/index.css']) {
      sandpackFiles['/styles.css'] = {
        code: `body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #0a0a0a;
  color: #fafafa;
  margin: 0;
}`,
        hidden: true
      }
    }

    return sandpackFiles
  }

  const currentDevice = DEVICE_SIZES[deviceType]

  if (!projectId) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-blue-500" />
            <h2 className="font-semibold">Preview</h2>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <Code2 className="h-12 w-12 mx-auto mb-4 text-blue-500/50" />
            <p>Selecciona un proyecto para ver el preview</p>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading && files.length === 0) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-blue-500" />
            <h2 className="font-semibold">Preview</h2>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className={cn(
        "flex flex-col h-full bg-background",
        isFullscreen && "fixed inset-0 z-50"
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-blue-500" />
              <h2 className="font-semibold text-sm">Preview</h2>
            </div>
            <Badge variant="secondary" className="text-[10px]">
              {files.length + realtimeFiles.size} archivo{files.length + realtimeFiles.size !== 1 ? 's' : ''}
            </Badge>
            
            {/* Self-Healing Status */}
            {isAutoFixing && (
              <Badge variant="outline" className="text-[10px] bg-violet-500/10 text-violet-400 border-violet-500/30 gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                Auto-fixing...
              </Badge>
            )}
            {runtimeErrors.length > 0 && !isAutoFixing && (
              <Badge variant="outline" className="text-[10px] bg-red-500/10 text-red-400 border-red-500/30 gap-1">
                <AlertTriangle className="h-3 w-3" />
                {runtimeErrors.length} error{runtimeErrors.length > 1 ? 'es' : ''}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {/* Self-Healing Toggle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-2 px-2">
                  <Zap className={cn(
                    "h-3.5 w-3.5 transition-colors",
                    autoHealEnabled ? "text-yellow-400" : "text-gray-500"
                  )} />
                  <Switch
                    id="auto-heal"
                    checked={autoHealEnabled}
                    onCheckedChange={setAutoHealEnabled}
                    className="scale-75"
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Self-Healing: {autoHealEnabled ? 'Activado' : 'Desactivado'}</p>
                <p className="text-xs text-muted-foreground">Corrige errores automáticamente</p>
              </TooltipContent>
            </Tooltip>
            
            <div className="h-4 w-px bg-border" />
            
            {/* Device Toggle */}
            <ToggleGroup 
              type="single" 
              value={deviceType} 
              onValueChange={(v) => v && setDeviceType(v as DeviceType)}
              className="border border-border rounded-lg p-0.5"
            >
              <ToggleGroupItem value="desktop" className="h-7 w-7 p-0" title="Desktop (100%)">
                <Monitor className="h-3.5 w-3.5" />
              </ToggleGroupItem>
              <ToggleGroupItem value="tablet" className="h-7 w-7 p-0" title="Tablet (768px)">
                <Tablet className="h-3.5 w-3.5" />
              </ToggleGroupItem>
              <ToggleGroupItem value="mobile" className="h-7 w-7 p-0" title="Mobile (375px)">
                <Smartphone className="h-3.5 w-3.5" />
              </ToggleGroupItem>
            </ToggleGroup>
            
            <div className="h-4 w-px bg-border" />
            
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRefresh}
              disabled={isLoading}
              title="Refrescar"
              className="h-7 w-7"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
              className="h-7 w-7"
            >
              {isFullscreen ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        {/* Error Banner */}
        {runtimeErrors.length > 0 && (
          <div className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-red-400" />
              <span className="text-red-400 font-medium">Error detectado:</span>
              <span className="text-red-300 text-xs truncate max-w-md">
                {runtimeErrors[runtimeErrors.length - 1]?.message}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {autoHealEnabled && !isAutoFixing && onAutoFix && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 text-xs text-violet-400 hover:text-violet-300 gap-1"
                  onClick={() => {
                    const lastError = runtimeErrors[runtimeErrors.length - 1]
                    if (lastError) handleRuntimeError(lastError)
                  }}
                >
                  <Sparkles className="h-3 w-3" />
                  Auto-fix
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                className="h-6 text-xs text-gray-400 hover:text-white"
                onClick={clearErrors}
              >
                <XCircle className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}

        {error ? (
          <div className="flex-1 flex items-center justify-center text-red-500">
            <p>{error}</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'preview' | 'code')} className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="mx-4 mt-2 w-fit">
              <TabsTrigger value="preview" className="gap-2 text-xs">
                <Eye className="h-3.5 w-3.5" />
                Preview
              </TabsTrigger>
              <TabsTrigger value="code" className="gap-2 text-xs">
                <FileCode className="h-3.5 w-3.5" />
                Código
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 p-2 overflow-hidden">
              <SandpackProvider
                key={`${lastRefresh}-${sandpackKey}`}
                template="react-ts"
                theme="dark"
                files={getSandpackFiles()}
                customSetup={{
                  dependencies: {
                    'react': '^18.2.0',
                    'react-dom': '^18.2.0',
                  }
                }}
                options={{
                  recompileMode: 'delayed',
                  recompileDelay: 500,
                }}
              >
                {/* Error Detector for Self-Healing */}
                <ErrorDetector 
                  onError={handleRuntimeError} 
                  autoHealEnabled={autoHealEnabled}
                />
                
                <TabsContent value="preview" className="h-full mt-0">
                  <div className={cn(
                    "h-full flex items-start justify-center overflow-auto p-4",
                    deviceType !== 'desktop' && "bg-[#1a1a2e]"
                  )}>
                    {deviceType === 'desktop' ? (
                      <div className="w-full h-full rounded-lg overflow-hidden border border-border">
                        <SandpackPreview
                          showNavigator={false}
                          showRefreshButton={false}
                          style={{ height: '100%' }}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <span className="text-xs text-gray-500 mb-2">
                          {currentDevice.label} • {currentDevice.width}×{currentDevice.height}
                        </span>
                        <div 
                          className={cn(
                            "relative bg-[#1c1c1e] rounded-[2.5rem] p-3 shadow-2xl",
                            deviceType === 'mobile' && "rounded-[3rem]"
                          )}
                          style={{
                            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)'
                          }}
                        >
                          {deviceType === 'mobile' && (
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-[#1c1c1e] rounded-b-2xl z-10 flex items-center justify-center">
                              <div className="w-16 h-4 bg-black rounded-full" />
                            </div>
                          )}
                          
                          <div 
                            className={cn(
                              "bg-white overflow-hidden",
                              deviceType === 'mobile' ? "rounded-[2.2rem]" : "rounded-lg"
                            )}
                            style={{ 
                              width: currentDevice.width,
                              height: Math.min(currentDevice.height, 600)
                            }}
                          >
                            <SandpackPreview
                              showNavigator={false}
                              showRefreshButton={false}
                              style={{ 
                                height: '100%',
                                width: '100%'
                              }}
                            />
                          </div>
                          
                          {deviceType === 'mobile' && (
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full" />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="code" className="h-full mt-0">
                  <SandpackLayout style={{ height: '100%', borderRadius: '0.5rem' }}>
                    <SandpackFileExplorer style={{ height: '100%' }} />
                    <SandpackCodeEditor
                      showTabs
                      showLineNumbers
                      showInlineErrors
                      wrapContent
                      style={{ height: '100%' }}
                    />
                  </SandpackLayout>
                </TabsContent>
                
                <SandpackRefresher onRefresh={handleRefresh} />
              </SandpackProvider>
            </div>
          </Tabs>
        )}

        {/* File List */}
        {files.length > 0 && !isFullscreen && (
          <div className="border-t border-border">
            <ScrollArea className="h-20">
              <div className="p-2 flex flex-wrap gap-1">
                {files.map(file => (
                  <Badge 
                    key={file.id} 
                    variant="outline" 
                    className={cn(
                      "text-[10px] font-mono",
                      realtimeFiles.has(file.file_path) && "border-violet-500/50 bg-violet-500/10"
                    )}
                  >
                    {file.file_path}
                  </Badge>
                ))}
                {Array.from(realtimeFiles.keys())
                  .filter(path => !files.some(f => f.file_path === path))
                  .map(path => (
                    <Badge 
                      key={path} 
                      variant="outline" 
                      className="text-[10px] font-mono border-green-500/50 bg-green-500/10 text-green-400"
                    >
                      ✨ {path}
                    </Badge>
                  ))
                }
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
