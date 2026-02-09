'use client'

import { useState, useEffect } from 'react'
import { Coins, TrendingUp, Info } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { SessionStats } from '@/lib/types'

interface TokenTrackerProps {
  sessionStats: SessionStats
}

// Pricing estimates (approximate)
const COST_PER_1K_INPUT_TOKENS = 0.003 // Claude Sonnet pricing
const COST_PER_1K_OUTPUT_TOKENS = 0.015

export function TokenTracker({ sessionStats }: TokenTrackerProps) {
  const [showDetails, setShowDetails] = useState(false)

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }

  const formatCost = (cost: number) => {
    if (cost < 0.01) return '< $0.01'
    return `$${cost.toFixed(2)}`
  }

  const getUsageLevel = (tokens: number) => {
    if (tokens < 10000) return { label: 'Bajo', color: 'bg-green-500' }
    if (tokens < 50000) return { label: 'Medio', color: 'bg-yellow-500' }
    if (tokens < 100000) return { label: 'Alto', color: 'bg-orange-500' }
    return { label: 'Muy Alto', color: 'bg-red-500' }
  }

  const usageLevel = getUsageLevel(sessionStats.totalTokens)

  return (
    <TooltipProvider>
      <Popover open={showDetails} onOpenChange={setShowDetails}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 h-8 px-3"
          >
            <Coins className="h-4 w-4 text-yellow-500" />
            <span className="text-xs font-mono">
              {formatNumber(sessionStats.totalTokens)} tokens
            </span>
            <div className={`w-2 h-2 rounded-full ${usageLevel.color}`} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72" align="end">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">Uso de la Sesión</h4>
              <Badge variant="outline" className={`${usageLevel.color} text-white border-0`}>
                {usageLevel.label}
              </Badge>
            </div>

            <div className="space-y-3">
              {/* Tokens */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Tokens Totales</span>
                </div>
                <span className="font-mono text-sm">
                  {sessionStats.totalTokens.toLocaleString()}
                </span>
              </div>

              {/* Estimated Cost */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Costo Estimado</span>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">Basado en precios aproximados de Claude Sonnet</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <span className="font-mono text-sm text-green-500">
                  {formatCost(sessionStats.totalCost)}
                </span>
              </div>

              {/* Separator */}
              <div className="border-t border-border pt-3">
                {/* Messages */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Mensajes</span>
                  <span>{sessionStats.messageCount}</span>
                </div>

                {/* Files Created */}
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Archivos Creados</span>
                  <span className="text-green-500">+{sessionStats.filesCreated}</span>
                </div>

                {/* Files Updated */}
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Archivos Modificados</span>
                  <span className="text-blue-500">{sessionStats.filesUpdated}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
              💡 Los costos son estimaciones basadas en el uso de tokens. 
              El costo real puede variar según el modelo utilizado.
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  )
}

// Hook to track session stats
export function useSessionStats() {
  const [stats, setStats] = useState<SessionStats>({
    totalTokens: 0,
    totalCost: 0,
    messageCount: 0,
    filesCreated: 0,
    filesUpdated: 0
  })

  const addTokens = (promptTokens: number, completionTokens: number) => {
    const cost = (promptTokens / 1000) * COST_PER_1K_INPUT_TOKENS + 
                 (completionTokens / 1000) * COST_PER_1K_OUTPUT_TOKENS
    
    setStats(prev => ({
      ...prev,
      totalTokens: prev.totalTokens + promptTokens + completionTokens,
      totalCost: prev.totalCost + cost
    }))
  }

  const addMessage = () => {
    setStats(prev => ({
      ...prev,
      messageCount: prev.messageCount + 1
    }))
  }

  const addFileCreated = () => {
    setStats(prev => ({
      ...prev,
      filesCreated: prev.filesCreated + 1
    }))
  }

  const addFileUpdated = () => {
    setStats(prev => ({
      ...prev,
      filesUpdated: prev.filesUpdated + 1
    }))
  }

  const resetStats = () => {
    setStats({
      totalTokens: 0,
      totalCost: 0,
      messageCount: 0,
      filesCreated: 0,
      filesUpdated: 0
    })
  }

  return {
    stats,
    addTokens,
    addMessage,
    addFileCreated,
    addFileUpdated,
    resetStats
  }
}
