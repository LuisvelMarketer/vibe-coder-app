'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  Folder, FolderOpen, File, ChevronRight, ChevronDown, 
  Plus, Trash2, Edit2, Check, X, RefreshCw, FileCode 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from '@/components/ui/context-menu'

interface FileNode {
  name: string
  path: string
  type: 'file' | 'folder'
  children?: FileNode[]
  content?: string
}

interface ProjectFile {
  id: string
  file_path: string
  file_content: string
}

interface FileTreeProps {
  projectId: string
  onFileSelect?: (path: string, content: string) => void
  onRefresh?: () => void
  refreshTrigger?: number
}

export function FileTree({ projectId, onFileSelect, onRefresh, refreshTrigger = 0 }: FileTreeProps) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [tree, setTree] = useState<FileNode[]>([])
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [editingPath, setEditingPath] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isCreating, setIsCreating] = useState<string | null>(null) // path of parent folder or '/' for root
  const [newFileName, setNewFileName] = useState('')

  const buildTree = useCallback((files: ProjectFile[]): FileNode[] => {
    const root: FileNode[] = []
    const folders = new Map<string, FileNode>()

    // Sort files to ensure folders come first
    const sortedFiles = [...files].sort((a, b) => a.file_path.localeCompare(b.file_path))

    for (const file of sortedFiles) {
      const parts = file.file_path.split('/')
      let currentPath = ''
      let currentLevel = root

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]
        const isLast = i === parts.length - 1
        currentPath = currentPath ? `${currentPath}/${part}` : part

        if (isLast) {
          // It's a file
          currentLevel.push({
            name: part,
            path: file.file_path,
            type: 'file',
            content: file.file_content
          })
        } else {
          // It's a folder
          let folder = folders.get(currentPath)
          if (!folder) {
            folder = {
              name: part,
              path: currentPath,
              type: 'folder',
              children: []
            }
            folders.set(currentPath, folder)
            currentLevel.push(folder)
          }
          currentLevel = folder.children!
        }
      }
    }

    // Sort: folders first, then files, alphabetically
    const sortNodes = (nodes: FileNode[]): FileNode[] => {
      return nodes.sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1
        return a.name.localeCompare(b.name)
      }).map(node => {
        if (node.children) {
          node.children = sortNodes(node.children)
        }
        return node
      })
    }

    return sortNodes(root)
  }, [])

  const fetchFiles = useCallback(async () => {
    if (!projectId) return
    setIsLoading(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/files`)
      const data = await response.json()
      if (data.success) {
        setFiles(data.data || [])
        setTree(buildTree(data.data || []))
      }
    } catch (error) {
      console.error('Failed to fetch files:', error)
    } finally {
      setIsLoading(false)
    }
  }, [projectId, buildTree])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles, refreshTrigger])

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders)
    if (newExpanded.has(path)) {
      newExpanded.delete(path)
    } else {
      newExpanded.add(path)
    }
    setExpandedFolders(newExpanded)
  }

  const handleFileClick = (node: FileNode) => {
    setSelectedPath(node.path)
    if (node.type === 'file' && onFileSelect) {
      onFileSelect(node.path, node.content || '')
    }
  }

  const handleRename = async (oldPath: string, newPath: string) => {
    try {
      // Get the file content
      const file = files.find(f => f.file_path === oldPath)
      if (!file) return

      // Create new file with new path
      await fetch(`/api/projects/${projectId}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: newPath,
          file_content: file.file_content
        })
      })

      // Delete old file
      await fetch(`/api/projects/${projectId}/files?path=${encodeURIComponent(oldPath)}`, {
        method: 'DELETE'
      })

      setEditingPath(null)
      fetchFiles()
      onRefresh?.()
    } catch (error) {
      console.error('Failed to rename file:', error)
    }
  }

  const handleDelete = async (path: string) => {
    if (!confirm(`¿Eliminar ${path}?`)) return
    try {
      await fetch(`/api/projects/${projectId}/files?path=${encodeURIComponent(path)}`, {
        method: 'DELETE'
      })
      fetchFiles()
      onRefresh?.()
    } catch (error) {
      console.error('Failed to delete file:', error)
    }
  }

  const handleCreateFile = async (parentPath: string) => {
    if (!newFileName.trim()) return
    const fullPath = parentPath === '/' ? newFileName : `${parentPath}/${newFileName}`
    try {
      await fetch(`/api/projects/${projectId}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: fullPath,
          file_content: '// New file\n'
        })
      })
      setIsCreating(null)
      setNewFileName('')
      fetchFiles()
      onRefresh?.()
    } catch (error) {
      console.error('Failed to create file:', error)
    }
  }

  const startRename = (path: string, name: string) => {
    setEditingPath(path)
    setNewName(name)
  }

  const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase()
    const iconClass = 'h-4 w-4'
    
    switch (ext) {
      case 'tsx':
      case 'jsx':
        return <FileCode className={`${iconClass} text-blue-400`} />
      case 'ts':
      case 'js':
        return <FileCode className={`${iconClass} text-yellow-400`} />
      case 'css':
        return <FileCode className={`${iconClass} text-pink-400`} />
      case 'json':
        return <FileCode className={`${iconClass} text-green-400`} />
      default:
        return <File className={`${iconClass} text-gray-400`} />
    }
  }

  const renderNode = (node: FileNode, depth = 0) => {
    const isExpanded = expandedFolders.has(node.path)
    const isSelected = selectedPath === node.path
    const isEditing = editingPath === node.path

    return (
      <div key={node.path}>
        <ContextMenu>
          <ContextMenuTrigger>
            <div
              className={`flex items-center gap-1 py-1 px-2 cursor-pointer hover:bg-muted/50 rounded ${
                isSelected ? 'bg-muted' : ''
              }`}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              onClick={() => node.type === 'folder' ? toggleFolder(node.path) : handleFileClick(node)}
            >
              {node.type === 'folder' && (
                isExpanded 
                  ? <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  : <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
              {node.type === 'folder' ? (
                isExpanded 
                  ? <FolderOpen className="h-4 w-4 text-yellow-500" />
                  : <Folder className="h-4 w-4 text-yellow-500" />
              ) : getFileIcon(node.name)}
              
              {isEditing ? (
                <div className="flex items-center gap-1 flex-1" onClick={e => e.stopPropagation()}>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="h-6 text-xs py-0"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const dir = node.path.includes('/') 
                          ? node.path.substring(0, node.path.lastIndexOf('/') + 1)
                          : ''
                        handleRename(node.path, dir + newName)
                      }
                      if (e.key === 'Escape') setEditingPath(null)
                    }}
                  />
                  <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => {
                    const dir = node.path.includes('/') 
                      ? node.path.substring(0, node.path.lastIndexOf('/') + 1)
                      : ''
                    handleRename(node.path, dir + newName)
                  }}>
                    <Check className="h-3 w-3" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => setEditingPath(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <span className="text-sm truncate">{node.name}</span>
              )}
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            {node.type === 'folder' && (
              <>
                <ContextMenuItem onClick={() => {
                  setIsCreating(node.path)
                  setExpandedFolders(prev => new Set([...prev, node.path]))
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Archivo
                </ContextMenuItem>
                <ContextMenuSeparator />
              </>
            )}
            <ContextMenuItem onClick={() => startRename(node.path, node.name)}>
              <Edit2 className="h-4 w-4 mr-2" />
              Renombrar
            </ContextMenuItem>
            <ContextMenuItem onClick={() => handleDelete(node.path)} className="text-red-500">
              <Trash2 className="h-4 w-4 mr-2" />
              Eliminar
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>

        {/* Create new file input */}
        {isCreating === node.path && node.type === 'folder' && isExpanded && (
          <div 
            className="flex items-center gap-1 py-1 px-2"
            style={{ paddingLeft: `${(depth + 1) * 12 + 8}px` }}
          >
            <File className="h-4 w-4 text-gray-400" />
            <Input
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="nombre.tsx"
              className="h-6 text-xs py-0 flex-1"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateFile(node.path)
                if (e.key === 'Escape') {
                  setIsCreating(null)
                  setNewFileName('')
                }
              }}
            />
            <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => handleCreateFile(node.path)}>
              <Check className="h-3 w-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => {
              setIsCreating(null)
              setNewFileName('')
            }}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        {node.type === 'folder' && isExpanded && node.children?.map(child => renderNode(child, depth + 1))}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-2 border-b border-border">
        <span className="text-sm font-medium">Archivos</span>
        <div className="flex gap-1">
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-6 w-6"
            onClick={() => setIsCreating('/')}
            title="Nuevo archivo"
          >
            <Plus className="h-3 w-3" />
          </Button>
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-6 w-6"
            onClick={() => {
              fetchFiles()
              onRefresh?.()
            }}
            disabled={isLoading}
            title="Refrescar"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Tree */}
      <ScrollArea className="flex-1">
        <div className="py-2">
          {/* Root level create */}
          {isCreating === '/' && (
            <div className="flex items-center gap-1 py-1 px-2">
              <File className="h-4 w-4 text-gray-400" />
              <Input
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="nombre.tsx"
                className="h-6 text-xs py-0 flex-1"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFile('/')
                  if (e.key === 'Escape') {
                    setIsCreating(null)
                    setNewFileName('')
                  }
                }}
              />
              <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => handleCreateFile('/')}>
                <Check className="h-3 w-3" />
              </Button>
              <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => {
                setIsCreating(null)
                setNewFileName('')
              }}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
          
          {tree.length === 0 && !isLoading ? (
            <div className="text-center text-muted-foreground text-sm py-8">
              Sin archivos aún
            </div>
          ) : (
            tree.map(node => renderNode(node))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
