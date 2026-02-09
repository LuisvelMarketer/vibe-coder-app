'use client'

import { cn } from '@/lib/utils'

interface AuraLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  showGlow?: boolean
}

const sizes = {
  sm: 24,
  md: 32,
  lg: 48,
  xl: 64,
}

export function AuraLogo({ size = 'md', className, showGlow = true }: AuraLogoProps) {
  const dimension = sizes[size]
  
  return (
    <svg 
      width={dimension} 
      height={dimension} 
      viewBox="0 0 120 120" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      role="img" 
      aria-label="Aura logo"
      className={cn(showGlow && 'drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]', className)}
    >
      <defs>
        <linearGradient id="auraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366F1"/>
          <stop offset="100%" stopColor="#06B6D4"/>
        </linearGradient>
        {showGlow && (
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#6366F1" floodOpacity="0.7"/>
            <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#06B6D4" floodOpacity="0.5"/>
          </filter>
        )}
      </defs>

      {/* Halo ring */}
      <circle 
        cx="60" 
        cy="60" 
        r="50" 
        stroke="url(#auraGrad)" 
        strokeWidth="6" 
        filter={showGlow ? "url(#glow)" : undefined}
        fill="none" 
      />

      {/* Stylized A */}
      <path 
        d="M40 85 L60 35 L80 85" 
        stroke="url(#auraGrad)" 
        strokeWidth="8" 
        strokeLinejoin="round" 
        filter={showGlow ? "url(#glow)" : undefined}
        fill="none"
      />
      <path 
        d="M50 70 L70 70" 
        stroke="url(#auraGrad)" 
        strokeWidth="8" 
        strokeLinecap="round" 
        filter={showGlow ? "url(#glow)" : undefined}
        fill="none"
      />
    </svg>
  )
}

export function AuraLogoWithText({ size = 'md', className }: AuraLogoProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <AuraLogo size={size} />
      <span className="font-bold text-xl aura-gradient-text">Aura</span>
    </div>
  )
}
