'use client'

import { useEffect, useRef, useState } from 'react'
import { Clock, Loader2, CheckCircle2, XCircle, FileCode, Trash2, Package, Terminal, ChevronDown, ChevronUp } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type TaskStatus = 'pending' | 'processing' | 'completed' | 'error'

export interface ActionTask {
  id: string
  type: 'CREATE_FILE' | 'UPDATE_FILE' | 'DELETE_FILE' | 'INSTALL_PACKAGE'
  path: string
  description?: string
  status: TaskStatus
  timestamp: number
}

interface ActionTerminalProps {
  tasks: ActionTask[]
  isProcessing: boolean
  onCollapse?: (collapsed: boolean) => void
}

export function ActionTerminal({ tasks, isProcessing, onCollapse }: ActionTerminalProps) {
  const [collapsed, setCollapsed] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  
  // Auto-scroll to bottom when new tasks are added
  useEffect(() => {
    if (scrollRef.current && !collapsed) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [tasks, collapsed])

  const handleToggle = () => {
    setCollapsed(!collapsed)
    onCollapse?.(!collapsed)
  }

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-3.5 w-3.5 text-gray-400" />
      case 'processing':
        return <Loader2 className="h-3.5 w-3.5 text-blue-400 animate-spin" />
      case 'completed':
        return <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
      case 'error':
        return <XCircle className="h-3.5 w-3.5 text-red-400" />
    }
  }

  const getActionIcon = (type: ActionTask['type']) => {
    switch (type) {
      case 'CREATE_FILE':
        return <FileCode className="h-3.5 w-3.5 text-green-400" />
      case 'UPDATE_FILE':
        return <FileCode className="h-3.5 w-3.5 text-blue-400" />
      case 'DELETE_FILE':
        return <Trash2 className="h-3.5 w-3.5 text-red-400" />
      case 'INSTALL_PACKAGE':
        return <Package className="h-3.5 w-3.5 text-purple-400" />
    }
  }

  const getActionLabel = (type: ActionTask['type']) => {
    switch (type) {
      case 'CREATE_FILE':
        return 'Creating'
      case 'UPDATE_FILE':
        return 'Updating'
      case 'DELETE_FILE':
        return 'Deleting'
      case 'INSTALL_PACKAGE':
        return 'Installing'
    }
  }

  const completedCount = tasks.filter(t => t.status === 'completed').length
  const totalCount = tasks.length

  if (tasks.length === 0 && !isProcessing) {
    return null
  }

  return (
    <div className="rounded-lg border border-white/10 bg-[#0d1117] overflow-hidden">
      {/* Header */}
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between px-3 py-2 bg-[#161b22] border-b border-white/10 hover:bg-[#1c2128] transition-colors"
      >
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-green-400" />
          <span className="text-xs font-mono text-gray-300">Action Terminal</span>
          {isProcessing && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-blue-500/10 text-blue-400 border-blue-500/30">
              Running
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-gray-500">
            {completedCount}/{totalCount}
          </span>
          {collapsed ? (
            <ChevronDown className="h-4 w-4 text-gray-500" />
          ) : (
            <ChevronUp className="h-4 w-4 text-gray-500" />
          )}
        </div>
      </button>

      {/* Task List */}
      {!collapsed && (
        <ScrollArea className="max-h-[200px]" ref={scrollRef}>
          <div className="p-2 space-y-1 font-mono text-xs">
            {tasks.map((task, index) => (
              <div
                key={task.id}
                className={cn(
                  "flex items-center gap-2 px-2 py-1.5 rounded transition-all duration-300",
                  task.status === 'processing' && "bg-blue-500/10",
                  task.status === 'completed' && "bg-green-500/5",
                  task.status === 'error' && "bg-red-500/10"
                )}
              >
                {/* Line number */}
                <span className="text-gray-600 w-4 text-right select-none">
                  {(index + 1).toString().padStart(2, '0')}
                </span>
                
                {/* Status icon */}
                <div className="flex-shrink-0">
                  {getStatusIcon(task.status)}
                </div>
                
                {/* Action icon */}
                <div className="flex-shrink-0">
                  {getActionIcon(task.type)}
                </div>
                
                {/* Action text */}
                <span className={cn(
                  "text-gray-400",
                  task.status === 'completed' && "text-gray-500"
                )}>
                  {getActionLabel(task.type)}
                </span>
                
                {/* File path */}
                <span className={cn(
                  "text-gray-300 truncate",
                  task.status === 'completed' && "text-gray-500"
                )}>
                  {task.path}
                </span>
                
                {/* Processing indicator */}
                {task.status === 'processing' && (
                  <span className="text-blue-400 animate-pulse ml-auto">...</span>
                )}
              </div>
            ))}
            
            {/* Processing indicator at bottom */}
            {isProcessing && tasks.every(t => t.status === 'completed') && (
              <div className="flex items-center gap-2 px-2 py-1.5 text-gray-500">
                <span className="w-4" />
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Waiting for more actions...</span>
              </div>
            )}
          </div>
        </ScrollArea>
      )}
      
      {/* Progress bar */}
      {totalCount > 0 && (
        <div className="h-0.5 bg-[#161b22]">
          <div
            className="h-full bg-gradient-to-r from-green-500 to-emerald-400 transition-all duration-500"
            style={{ width: `${(completedCount / totalCount) * 100}%` }}
          />
        </div>
      )}
    </div>
  )
}

export default ActionTerminal
