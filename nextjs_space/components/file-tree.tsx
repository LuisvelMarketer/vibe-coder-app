'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { 
  ChevronRight, ChevronDown, File, Folder, FolderOpen,
  Plus, Trash2, Edit3, MoreHorizontal, FileCode, Loader2,
  RefreshCw, Sparkles
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface FileNode {
  name: string
  path: string
  type: 'file' | 'folder'
  children?: FileNode[]
  isNew?: boolean
  isModifiedByAI?: boolean
}

interface FileTreeProps {
  projectId: string
  activeFilePath?: string | null
  onFileSelect: (path: string, content: string) => void
  onRefresh?: () => void
  aiModifiedFiles?: Set<string>
  externalFiles?: Map<string, string> // Files from AI that haven't been saved yet
}

const getFileIcon = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase() || ''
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
    env: 'text-green-400',
    gitignore: 'text-gray-500',
  }
  return iconColors[ext] || 'text-gray-400'
}

export function FileTree({ 
  projectId, 
  activeFilePath, 
  onFileSelect, 
  onRefresh,
  aiModifiedFiles,
  externalFiles
}: FileTreeProps) {
  const [files, setFiles] = useState<FileNode[]>([])
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['src', 'app', 'components']))
  const [isLoading, setIsLoading] = useState(true)
  const [editingPath, setEditingPath] = useState<string | null>(null)
  const [newFileName, setNewFileName] = useState('')
  const [creatingIn, setCreatingIn] = useState<string | null>(null)
  const [creatingType, setCreatingType] = useState<'file' | 'folder'>('file')
  const [filesContent, setFilesContent] = useState<Map<string, string>>(new Map())
  const [lastFetchTime, setLastFetchTime] = useState<number>(0)

  const fetchFiles = useCallback(async (force = false) => {
    // Prevent too frequent fetches (minimum 2 seconds between fetches)
    const now = Date.now()
    if (!force && now - lastFetchTime < 2000) return
    
    try {
      const response = await fetch(`/api/projects/${projectId}/files`)
      const data = await response.json()
      
      if (data.success && data.data) {
        const contentMap = new Map<string, string>()
        const tree = buildFileTree(data.data, contentMap)
        setFiles(tree)
        setFilesContent(contentMap)
        setLastFetchTime(now)
      }
    } catch (error) {
      console.error('Failed to fetch files:', error)
    } finally {
      setIsLoading(false)
    }
  }, [projectId, lastFetchTime])

  useEffect(() => {
    fetchFiles(true)
  }, [projectId])

  // Merge external files (from AI) with fetched files
  const mergedFiles = useMemo(() => {
    if (!externalFiles || externalFiles.size === 0) return files
    
    const mergedContent = new Map(filesContent)
    externalFiles.forEach((content, path) => {
      mergedContent.set(path, content)
    })
    
    // Rebuild tree with new files
    const allFileData = Array.from(mergedContent.entries()).map(([path, content]) => ({
      file_path: path,
      file_content: content
    }))
    
    const tempMap = new Map<string, string>()
    return buildFileTree(allFileData, tempMap)
  }, [files, filesContent, externalFiles])

  const buildFileTree = (
    filesData: Array<{ file_path: string; file_content: string }>,
    contentMap: Map<string, string>
  ): FileNode[] => {
    const root: FileNode[] = []
    const folderMap = new Map<string, FileNode>()

    // Sort files to ensure folders come before their children
    const sortedFiles = [...filesData].sort((a, b) => a.file_path.localeCompare(b.file_path))

    for (const file of sortedFiles) {
      contentMap.set(file.file_path, file.file_content)
      const parts = file.file_path.split('/')
      let currentPath = ''
      let currentLevel = root

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]
        const isFile = i === parts.length - 1
        currentPath = currentPath ? `${currentPath}/${part}` : part

        if (isFile) {
          // Check if file already exists
          const existingFile = currentLevel.find(n => n.name === part && n.type === 'file')
          if (!existingFile) {
            currentLevel.push({
              name: part,
              path: currentPath,
              type: 'file',
              isModifiedByAI: aiModifiedFiles?.has(currentPath) || externalFiles?.has(currentPath)
            })
          }
        } else {
          let folder = folderMap.get(currentPath)
          if (!folder) {
            folder = {
              name: part,
              path: currentPath,
              type: 'folder',
              children: []
            }
            folderMap.set(currentPath, folder)
            currentLevel.push(folder)
          }
          currentLevel = folder.children!
        }
      }
    }

    // Sort: folders first, then files, both alphabetically
    const sortNodes = (nodes: FileNode[]): FileNode[] => {
      return nodes.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === 'folder' ? -1 : 1
        }
        return a.name.localeCompare(b.name)
      }).map(node => {
        if (node.children) {
          node.children = sortNodes(node.children)
        }
        return node
      })
    }

    return sortNodes(root)
  }

  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const handleFileClick = (node: FileNode) => {
    if (node.type === 'file') {
      // First check external files, then fetched files
      const content = externalFiles?.get(node.path) || filesContent.get(node.path) || ''
      onFileSelect(node.path, content)
    } else {
      toggleFolder(node.path)
    }
  }

  const handleCreateFile = async (parentPath: string | null, name: string, type: 'file' | 'folder') => {
    if (!name.trim()) return
    
    const newPath = parentPath ? `${parentPath}/${name}` : name
    
    if (type === 'file') {
      try {
        const response = await fetch(`/api/projects/${projectId}/files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file_path: newPath,
            file_content: ''
          })
        })
        
        if (response.ok) {
          toast.success('Archivo creado')
          await fetchFiles(true)
          onFileSelect(newPath, '')
          onRefresh?.()
        }
      } catch (error) {
        toast.error('Error al crear archivo')
      }
    } else {
      // Create folder by creating a .gitkeep file
      try {
        const response = await fetch(`/api/projects/${projectId}/files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file_path: `${newPath}/.gitkeep`,
            file_content: ''
          })
        })
        
        if (response.ok) {
          toast.success('Carpeta creada')
          await fetchFiles(true)
          setExpandedFolders(prev => new Set([...prev, newPath]))
          onRefresh?.()
        }
      } catch (error) {
        toast.error('Error al crear carpeta')
      }
    }
    
    setCreatingIn(null)
    setNewFileName('')
  }

  const handleRename = async (oldPath: string, newName: string) => {
    if (!newName.trim()) {
      setEditingPath(null)
      return
    }
    
    const parts = oldPath.split('/')
    parts[parts.length - 1] = newName
    const newPath = parts.join('/')
    
    if (newPath === oldPath) {
      setEditingPath(null)
      return
    }
    
    try {
      // Get current content
      const content = filesContent.get(oldPath) || ''
      
      // Create new file with new path
      await fetch(`/api/projects/${projectId}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: newPath,
          file_content: content
        })
      })
      
      // Delete old file
      await fetch(`/api/projects/${projectId}/files?path=${encodeURIComponent(oldPath)}`, {
        method: 'DELETE'
      })
      
      toast.success('Archivo renombrado')
      await fetchFiles(true)
      onRefresh?.()
    } catch (error) {
      toast.error('Error al renombrar')
    }
    
    setEditingPath(null)
  }

  const handleDelete = async (path: string) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/files?path=${encodeURIComponent(path)}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        toast.success('Archivo eliminado')
        await fetchFiles(true)
        onRefresh?.()
      }
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const renderNode = (node: FileNode, depth: number = 0) => {
    const isExpanded = expandedFolders.has(node.path)
    const isActive = node.path === activeFilePath
    const isEditing = editingPath === node.path
    const isAIModified = aiModifiedFiles?.has(node.path) || node.isModifiedByAI
    const isExternalFile = externalFiles?.has(node.path)
    
    return (
      <div key={node.path}>
        <ContextMenu>
          <ContextMenuTrigger>
            <div
              className={cn(
                "flex items-center gap-1 py-1 px-2 cursor-pointer text-sm rounded-sm transition-colors group",
                isActive && "bg-blue-600/30 text-white",
                !isActive && "hover:bg-white/5 text-gray-300",
                isAIModified && !isActive && "bg-violet-600/10",
                isExternalFile && "opacity-70 italic"
              )}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              onClick={() => handleFileClick(node)}
            >
              {node.type === 'folder' ? (
                <>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  )}
                  {isExpanded ? (
                    <FolderOpen className="h-4 w-4 text-yellow-500 flex-shrink-0" />
                  ) : (
                    <Folder className="h-4 w-4 text-yellow-500 flex-shrink-0" />
                  )}
                </>
              ) : (
                <>
                  <span className="w-4" />
                  <FileCode className={cn("h-4 w-4 flex-shrink-0", getFileIcon(node.name))} />
                </>
              )}
              
              {isEditing ? (
                <Input
                  value={newFileName}
                  onChange={e => setNewFileName(e.target.value)}
                  onBlur={() => handleRename(node.path, newFileName)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleRename(node.path, newFileName)
                    if (e.key === 'Escape') setEditingPath(null)
                  }}
                  className="h-5 text-xs bg-[#1e1e1e] border-violet-500"
                  autoFocus
                  onClick={e => e.stopPropagation()}
                />
              ) : (
                <span className="truncate flex-1">{node.name}</span>
              )}
              
              {isAIModified && (
                <Sparkles className="h-3 w-3 text-violet-400 flex-shrink-0 animate-pulse" />
              )}
              
              {isExternalFile && (
                <span className="text-[10px] text-violet-400 flex-shrink-0">nuevo</span>
              )}
            </div>
          </ContextMenuTrigger>
          
          <ContextMenuContent>
            {node.type === 'folder' && (
              <>
                <ContextMenuItem onClick={() => {
                  setCreatingIn(node.path)
                  setCreatingType('file')
                  setNewFileName('')
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo archivo
                </ContextMenuItem>
                <ContextMenuItem onClick={() => {
                  setCreatingIn(node.path)
                  setCreatingType('folder')
                  setNewFileName('')
                }}>
                  <Folder className="h-4 w-4 mr-2" />
                  Nueva carpeta
                </ContextMenuItem>
                <ContextMenuSeparator />
              </>
            )}
            <ContextMenuItem onClick={() => {
              setEditingPath(node.path)
              setNewFileName(node.name)
            }}>
              <Edit3 className="h-4 w-4 mr-2" />
              Renombrar
            </ContextMenuItem>
            <ContextMenuItem 
              onClick={() => handleDelete(node.path)}
              className="text-red-400 focus:text-red-400"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Eliminar
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
        
        {/* Creating new file/folder inside this folder */}
        {creatingIn === node.path && (
          <div 
            className="flex items-center gap-1 py-1 px-2"
            style={{ paddingLeft: `${(depth + 1) * 12 + 8}px` }}
          >
            <span className="w-4" />
            {creatingType === 'folder' ? (
              <Folder className="h-4 w-4 text-yellow-500" />
            ) : (
              <File className="h-4 w-4 text-gray-400" />
            )}
            <Input
              value={newFileName}
              onChange={e => setNewFileName(e.target.value)}
              onBlur={() => handleCreateFile(node.path, newFileName, creatingType)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleCreateFile(node.path, newFileName, creatingType)
                if (e.key === 'Escape') setCreatingIn(null)
              }}
              placeholder={creatingType === 'folder' ? 'Nombre carpeta' : 'Nombre archivo'}
              className="h-5 text-xs bg-[#1e1e1e] border-violet-500"
              autoFocus
            />
          </div>
        )}
        
        {/* Render children if folder is expanded */}
        {node.type === 'folder' && isExpanded && node.children && (
          <div>
            {node.children.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-[#252526]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#3c3c3c]">
        <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Explorador</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-gray-400 hover:text-white hover:bg-white/10"
            onClick={() => fetchFiles(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-gray-400 hover:text-white hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => {
                setCreatingIn(null)
                setCreatingType('file')
                setNewFileName('')
              }}>
                <File className="h-4 w-4 mr-2" />
                Nuevo archivo
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                setCreatingIn(null)
                setCreatingType('folder')
                setNewFileName('')
              }}>
                <Folder className="h-4 w-4 mr-2" />
                Nueva carpeta
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* File Tree */}
      <ScrollArea className="flex-1">
        <div className="py-2">
          {/* Root level creation */}
          {creatingIn === null && (creatingType === 'file' || creatingType === 'folder') && newFileName !== undefined && editingPath === null && (
            <div className="flex items-center gap-1 py-1 px-2" style={{ paddingLeft: '20px' }}>
              {creatingType === 'folder' ? (
                <Folder className="h-4 w-4 text-yellow-500" />
              ) : (
                <File className="h-4 w-4 text-gray-400" />
              )}
              <Input
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
                onBlur={() => {
                  if (newFileName) handleCreateFile(null, newFileName, creatingType)
                  else setCreatingIn(null)
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && newFileName) handleCreateFile(null, newFileName, creatingType)
                  if (e.key === 'Escape') setCreatingIn(null)
                }}
                placeholder={creatingType === 'folder' ? 'Nombre carpeta' : 'Nombre archivo'}
                className="h-5 text-xs bg-[#1e1e1e] border-violet-500"
                autoFocus
              />
            </div>
          )}
          
          {mergedFiles.map(node => renderNode(node))}
          
          {mergedFiles.length === 0 && (
            <div className="text-center py-8 text-gray-500 text-sm">
              <FileCode className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No hay archivos</p>
              <p className="text-xs">Crea uno o usa la IA</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

export default FileTree
