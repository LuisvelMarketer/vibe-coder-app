'use client'

import { useState, useEffect } from 'react'
import { 
  Rocket, Download, ExternalLink, CheckCircle2, 
  Loader2, Globe, Copy, AlertCircle, Sparkles,
  ArrowRight, Server, Shield, Zap
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface DeployPanelProps {
  projectId: string
  projectName: string
  isOpen: boolean
  onClose: () => void
}

type DeployStep = 'idle' | 'preparing' | 'building' | 'deploying' | 'complete' | 'error'

interface DeployState {
  step: DeployStep
  progress: number
  message: string
  url?: string
}

export function DeployPanel({ projectId, projectName, isOpen, onClose }: DeployPanelProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [deployState, setDeployState] = useState<DeployState>({
    step: 'idle',
    progress: 0,
    message: ''
  })
  const [simulatedUrl, setSimulatedUrl] = useState('')

  useEffect(() => {
    if (isOpen) {
      setDeployState({ step: 'idle', progress: 0, message: '' })
      const sanitized = projectName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20)
      setSimulatedUrl(`https://${sanitized}-${Math.random().toString(36).slice(2, 6)}.vercel.app`)
    }
  }, [isOpen, projectName])

  const handleExportZip = async () => {
    setIsExporting(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/export`)
      
      if (!response.ok) throw new Error('Export failed')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${projectName.replace(/[^a-zA-Z0-9-_]/g, '_')}_export.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      toast.success('Proyecto exportado correctamente')
    } catch (error) {
      toast.error('Error al exportar')
    } finally {
      setIsExporting(false)
    }
  }

  const simulateVercelDeploy = async () => {
    // Simulate Vercel deployment process
    const steps: { step: DeployStep; progress: number; message: string; duration: number }[] = [
      { step: 'preparing', progress: 10, message: 'Preparando archivos...', duration: 800 },
      { step: 'preparing', progress: 25, message: 'Analizando dependencias...', duration: 1000 },
      { step: 'building', progress: 40, message: 'Instalando paquetes...', duration: 1500 },
      { step: 'building', progress: 60, message: 'Compilando Next.js...', duration: 2000 },
      { step: 'building', progress: 75, message: 'Optimizando bundle...', duration: 1000 },
      { step: 'deploying', progress: 85, message: 'Subiendo a CDN global...', duration: 1500 },
      { step: 'deploying', progress: 95, message: 'Configurando DNS...', duration: 800 },
      { step: 'complete', progress: 100, message: '¡Despliegue exitoso!', duration: 0 },
    ]

    for (const s of steps) {
      setDeployState({ step: s.step, progress: s.progress, message: s.message })
      if (s.duration > 0) {
        await new Promise(resolve => setTimeout(resolve, s.duration))
      }
    }

    setDeployState(prev => ({ ...prev, url: simulatedUrl }))
  }

  const copyUrl = () => {
    navigator.clipboard.writeText(simulatedUrl)
    toast.success('URL copiada al portapapeles')
  }

  const getStepIcon = (step: DeployStep) => {
    switch (step) {
      case 'preparing':
        return <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
      case 'building':
        return <Loader2 className="h-5 w-5 animate-spin text-yellow-400" />
      case 'deploying':
        return <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
      case 'complete':
        return <CheckCircle2 className="h-5 w-5 text-green-400" />
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-400" />
      default:
        return <Rocket className="h-5 w-5 text-gray-400" />
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="h-5 w-5 text-green-500" />
            Deploy & Export
          </DialogTitle>
          <DialogDescription>
            Exporta tu proyecto o despégalo en la nube.
          </DialogDescription>
        </DialogHeader>

        {/* Deploy in progress or complete */}
        {deployState.step !== 'idle' && (
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3">
              {getStepIcon(deployState.step)}
              <div className="flex-1">
                <p className="font-medium text-sm">{deployState.message}</p>
                <Progress value={deployState.progress} className="mt-2 h-2" />
              </div>
              <span className="text-sm text-muted-foreground">
                {deployState.progress}%
              </span>
            </div>

            {deployState.step === 'complete' && deployState.url && (
              <div className="mt-6 p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                  <span className="font-semibold text-green-400">¡Desplegado!</span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    value={deployState.url}
                    readOnly
                    className="flex-1 bg-background/50 text-sm"
                  />
                  <Button size="icon" variant="outline" onClick={copyUrl}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="outline" asChild>
                    <a href={deployState.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  <Sparkles className="h-3 w-3 inline mr-1" />
                  Este es un despliegue simulado. Para un deploy real, exporta el ZIP y súbelo a Vercel.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Options when idle */}
        {deployState.step === 'idle' && (
          <div className="space-y-4 py-2">
            {/* Vercel Option */}
            <div className="p-4 rounded-lg border border-border hover:border-violet-500/50 transition-colors">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-black flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-lg">▲</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">Vercel</h4>
                    <Badge variant="outline" className="text-[10px]">Recomendado</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Deploy instantáneo con preview automático
                  </p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3" /> Edge Functions
                    </span>
                    <span className="flex items-center gap-1">
                      <Globe className="h-3 w-3" /> CDN Global
                    </span>
                    <span className="flex items-center gap-1">
                      <Shield className="h-3 w-3" /> SSL Gratis
                    </span>
                  </div>
                </div>
              </div>
              <Button 
                className="w-full mt-4 gap-2" 
                onClick={simulateVercelDeploy}
              >
                <Rocket className="h-4 w-4" />
                Desplegar en Vercel
                <ArrowRight className="h-4 w-4 ml-auto" />
              </Button>
            </div>

            {/* Netlify Option */}
            <div className="p-4 rounded-lg border border-border opacity-60">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#00c7b7] flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-lg">N</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">Netlify</h4>
                    <Badge variant="outline" className="text-[10px]">Próximamente</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    CI/CD y funciones serverless
                  </p>
                </div>
              </div>
              <Button className="w-full mt-4" variant="outline" disabled>
                Conectar Netlify
              </Button>
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-background px-2 text-muted-foreground">o exporta manualmente</span>
              </div>
            </div>

            {/* Export ZIP */}
            <div className="p-4 rounded-lg bg-muted/30">
              <div className="flex items-center gap-3">
                <Download className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <h4 className="font-medium text-sm">Exportar como ZIP</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Descarga el proyecto completo listo para producción
                  </p>
                </div>
              </div>
              <Button 
                variant="secondary" 
                className="w-full mt-3 gap-2"
                onClick={handleExportZip}
                disabled={isExporting}
              >
                {isExporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Descargar ZIP
              </Button>
              <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-green-400" />
                  Configuración completa incluida
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-green-400" />
                  package.json, tailwind.config.js, etc.
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-green-400" />
                  Archivos sensibles excluidos
                </li>
              </ul>
            </div>
          </div>
        )}

        <DialogFooter>
          {deployState.step === 'complete' ? (
            <Button onClick={() => setDeployState({ step: 'idle', progress: 0, message: '' })}>
              Nuevo Deploy
            </Button>
          ) : deployState.step === 'idle' ? (
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default DeployPanel
