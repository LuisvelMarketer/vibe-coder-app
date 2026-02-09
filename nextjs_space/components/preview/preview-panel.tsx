'use client'

import { Monitor, RefreshCw, ExternalLink, Maximize2 } from 'lucide-react'
import { useState } from 'react'

interface PreviewPanelProps {
  projectId?: string
}

export function PreviewPanel({ projectId }: PreviewPanelProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleRefresh = () => {
    setIsLoading(true)
    // Simular refresh - en FASE 2 se conectará con Sandpack
    setTimeout(() => setIsLoading(false), 500)
  }

  return (
    <div className="h-full flex flex-col bg-slate-800/30 dark:bg-slate-900/30 rounded-lg overflow-hidden border border-slate-700/50">
      {/* Preview Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/50 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-medium text-slate-300">Preview</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleRefresh}
            className="p-1.5 rounded hover:bg-slate-700/50 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            className="p-1.5 rounded hover:bg-slate-700/50 transition-colors"
            title="Open in new tab"
          >
            <ExternalLink className="w-4 h-4 text-slate-400" />
          </button>
          <button
            className="p-1.5 rounded hover:bg-slate-700/50 transition-colors"
            title="Fullscreen"
          >
            <Maximize2 className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Preview Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center">
            <Monitor className="w-10 h-10 text-blue-400/60" />
          </div>
          <h3 className="text-lg font-semibold text-slate-300 mb-2">
            Preview will appear here
          </h3>
          <p className="text-sm text-slate-500 leading-relaxed">
            En FASE 2, este panel mostrará una vista previa en tiempo real de tu aplicación 
            usando Sandpack con hot reload instantáneo.
          </p>
          <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500/50" />
              Hot Reload
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500/50" />
              Sandpack
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
