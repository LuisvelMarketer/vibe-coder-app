'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Maximize2, Code2, Eye, FileCode, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackFileExplorer,
  useSandpack,
} from '@codesandbox/sandpack-react'
import type { SandpackFiles } from '@/lib/types'

interface PreviewPanelProps {
  projectId?: string
  refreshTrigger?: number
  realtimeFiles?: Map<string, string> // Real-time file updates from chat
}

interface ProjectFile {
  id: string
  file_path: string
  file_content: string
}

// Component to handle Sandpack refresh
function SandpackRefresher({ onRefresh }: { onRefresh: () => void }) {
  const { sandpack } = useSandpack()
  
  useEffect(() => {
    // Trigger refresh when component mounts or onRefresh changes
    sandpack.resetAllFiles()
  }, [onRefresh, sandpack])
  
  return null
}

export function PreviewPanel({ projectId, refreshTrigger = 0, realtimeFiles = new Map() }: PreviewPanelProps) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview')
  const [lastRefresh, setLastRefresh] = useState(Date.now())
  const [sandpackKey, setSandpackKey] = useState(0) // Force Sandpack remount on changes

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

  // Update Sandpack when real-time files change
  useEffect(() => {
    if (realtimeFiles.size > 0) {
      setSandpackKey(prev => prev + 1)
    }
  }, [realtimeFiles])

  const handleRefresh = () => {
    setLastRefresh(Date.now())
    fetchFiles()
  }

  // Convert project files to Sandpack format (merges real-time files)
  const getSandpackFiles = (): SandpackFiles => {
    if (files.length === 0) {
      // Default empty project template
      return {
        '/App.tsx': {
          code: `export default function App() {
  return (
    <div className="p-8 text-center">
      <h1 className="text-2xl font-bold mb-4">
        🚀 Tu proyecto está listo
      </h1>
      <p className="text-gray-600">
        Usa el chat para crear archivos y ver el preview aquí.
      </p>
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
}`,
          hidden: true
        }
      }
    }

    const sandpackFiles: SandpackFiles = {}
    let hasAppFile = false
    let hasIndexFile = false

    // First add fetched files
    for (const file of files) {
      // Ensure path starts with /
      const path = file.file_path.startsWith('/') ? file.file_path : `/${file.file_path}`
      sandpackFiles[path] = {
        code: file.file_content,
        active: path === '/App.tsx' || path === '/app.tsx'
      }
      
      if (path.toLowerCase() === '/app.tsx' || path.toLowerCase() === '/app.jsx') {
        hasAppFile = true
      }
      if (path.toLowerCase() === '/index.tsx' || path.toLowerCase() === '/index.jsx') {
        hasIndexFile = true
      }
    }

    // Merge real-time files (overwrites existing for live preview)
    realtimeFiles.forEach((content, filePath) => {
      const path = filePath.startsWith('/') ? filePath : `/${filePath}`
      sandpackFiles[path] = {
        code: content,
        active: path === '/App.tsx' || path === '/app.tsx'
      }
      
      if (path.toLowerCase() === '/app.tsx' || path.toLowerCase() === '/app.jsx') {
        hasAppFile = true
      }
      if (path.toLowerCase() === '/index.tsx' || path.toLowerCase() === '/index.jsx') {
        hasIndexFile = true
      }
    })

    // Add default entry files if missing
    if (!hasAppFile) {
      sandpackFiles['/App.tsx'] = {
        code: `export default function App() {
  return <div>Hello from Vibe Coding!</div>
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

    // Add default styles if not present
    if (!sandpackFiles['/styles.css'] && !sandpackFiles['/index.css']) {
      sandpackFiles['/styles.css'] = {
        code: `body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #0a0a0a;
  color: #fafafa;
  margin: 0;
  padding: 0;
}`,
        hidden: true
      }
    }

    return sandpackFiles
  }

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
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-blue-500" />
          <h2 className="font-semibold">Preview</h2>
          <Badge variant="secondary" className="text-xs">
            {files.length} archivo{files.length !== 1 ? 's' : ''}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={isLoading}
            title="Refrescar"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Pantalla completa"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {error ? (
        <div className="flex-1 flex items-center justify-center text-red-500">
          <p>{error}</p>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'preview' | 'code')} className="flex-1 flex flex-col">
          <TabsList className="mx-4 mt-2 w-fit">
            <TabsTrigger value="preview" className="gap-2">
              <Eye className="h-4 w-4" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-2">
              <FileCode className="h-4 w-4" />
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
              <TabsContent value="preview" className="h-full mt-0">
                <div className="h-full rounded-lg overflow-hidden border border-border">
                  <SandpackPreview
                    showNavigator={false}
                    showRefreshButton={false}
                    style={{ height: '100%' }}
                  />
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

      {/* File List (collapsed) */}
      {files.length > 0 && (
        <div className="border-t border-border">
          <ScrollArea className="h-24">
            <div className="p-2 flex flex-wrap gap-1">
              {files.map(file => (
                <Badge key={file.id} variant="outline" className="text-xs font-mono">
                  {file.file_path}
                </Badge>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
