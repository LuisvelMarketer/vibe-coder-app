'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Check, X, ChevronDown, ChevronUp, FileCode, FilePlus, FileX, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { FileChange } from '@/lib/types'

// Dynamic import for react-diff-viewer to avoid SSR issues
const ReactDiffViewer = dynamic(() => import('react-diff-viewer-continued'), {
  ssr: false,
  loading: () => <div className="p-4 text-center text-muted-foreground">Cargando diff...</div>
})

interface DiffViewerProps {
  changes: FileChange[]
  onAccept: (changes: FileChange[]) => void
  onReject: () => void
  isApplying?: boolean
}

export function DiffViewer({ changes, onAccept, onReject, isApplying }: DiffViewerProps) {
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set(changes.map(c => c.path)))
  const [selectedChanges, setSelectedChanges] = useState<Set<string>>(new Set(changes.map(c => c.path)))
  const [showDiff, setShowDiff] = useState(true)

  const toggleFile = (path: string) => {
    const newExpanded = new Set(expandedFiles)
    if (newExpanded.has(path)) {
      newExpanded.delete(path)
    } else {
      newExpanded.add(path)
    }
    setExpandedFiles(newExpanded)
  }

  const toggleSelection = (path: string) => {
    const newSelected = new Set(selectedChanges)
    if (newSelected.has(path)) {
      newSelected.delete(path)
    } else {
      newSelected.add(path)
    }
    setSelectedChanges(newSelected)
  }

  const handleAccept = () => {
    const selectedFileChanges = changes.filter(c => selectedChanges.has(c.path))
    onAccept(selectedFileChanges)
  }

  const getChangeIcon = (type: FileChange['type']) => {
    switch (type) {
      case 'create': return <FilePlus className="h-4 w-4 text-green-500" />
      case 'update': return <FileCode className="h-4 w-4 text-blue-500" />
      case 'delete': return <FileX className="h-4 w-4 text-red-500" />
    }
  }

  const getChangeBadge = (type: FileChange['type']) => {
    switch (type) {
      case 'create': return <Badge className="bg-green-600">Nuevo</Badge>
      case 'update': return <Badge className="bg-blue-600">Modificado</Badge>
      case 'delete': return <Badge variant="destructive">Eliminar</Badge>
    }
  }

  if (changes.length === 0) return null

  return (
    <div className="border border-border rounded-lg bg-background overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold">Cambios Propuestos</h3>
          <Badge variant="outline">{changes.length} archivo{changes.length !== 1 ? 's' : ''}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDiff(!showDiff)}
            className="gap-2"
          >
            {showDiff ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showDiff ? 'Ocultar Diff' : 'Ver Diff'}
          </Button>
        </div>
      </div>

      {/* File List */}
      <ScrollArea className="max-h-[400px]">
        <div className="divide-y divide-border">
          {changes.map((change) => (
            <div key={change.path} className="bg-background">
              {/* File Header */}
              <div 
                className="flex items-center gap-3 p-3 hover:bg-muted/50 cursor-pointer"
                onClick={() => toggleFile(change.path)}
              >
                <input
                  type="checkbox"
                  checked={selectedChanges.has(change.path)}
                  onChange={(e) => {
                    e.stopPropagation()
                    toggleSelection(change.path)
                  }}
                  className="h-4 w-4 rounded border-gray-500"
                />
                {getChangeIcon(change.type)}
                <span className="font-mono text-sm flex-1">{change.path}</span>
                {getChangeBadge(change.type)}
                {expandedFiles.has(change.path) ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </div>

              {/* Diff Content */}
              {expandedFiles.has(change.path) && showDiff && (
                <div className="border-t border-border bg-[#0d1117] text-sm overflow-x-auto">
                  {change.type === 'delete' ? (
                    <div className="p-4 text-red-400">
                      Este archivo será eliminado.
                    </div>
                  ) : (
                    <ReactDiffViewer
                      oldValue={change.oldContent || ''}
                      newValue={change.newContent || ''}
                      splitView={false}
                      useDarkTheme={true}
                      hideLineNumbers={false}
                      showDiffOnly={change.type === 'update'}
                      styles={{
                        variables: {
                          dark: {
                            diffViewerBackground: '#0d1117',
                            gutterBackground: '#161b22',
                            addedBackground: '#1a4721',
                            addedColor: '#7ee787',
                            removedBackground: '#5d1f1f',
                            removedColor: '#ff7b72',
                            wordAddedBackground: '#2ea04326',
                            wordRemovedBackground: '#f8514926',
                          }
                        },
                        contentText: {
                          fontFamily: 'ui-monospace, monospace',
                          fontSize: '12px',
                        }
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Actions */}
      <div className="flex items-center justify-between p-4 border-t border-border bg-muted/30">
        <span className="text-sm text-muted-foreground">
          {selectedChanges.size} de {changes.length} seleccionados
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={onReject}
            disabled={isApplying}
            className="gap-2"
          >
            <X className="h-4 w-4" />
            Rechazar
          </Button>
          <Button
            onClick={handleAccept}
            disabled={selectedChanges.size === 0 || isApplying}
            className="gap-2 bg-green-600 hover:bg-green-700"
          >
            <Check className="h-4 w-4" />
            {isApplying ? 'Aplicando...' : `Aplicar ${selectedChanges.size} cambio${selectedChanges.size !== 1 ? 's' : ''}`}
          </Button>
        </div>
      </div>
    </div>
  )
}
