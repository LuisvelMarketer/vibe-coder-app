import Link from 'next/link'
import { Navbar } from '@/components/navbar'
import { AuraLogo } from '@/components/aura-logo'
import { 
  Shield, Zap, Eye, Lock, Code2, Sparkles, 
  ArrowRight, CheckCircle2, Cpu, Layers 
} from 'lucide-react'

const features = [
  {
    icon: Shield,
    title: 'Seguridad Enterprise',
    description: 'Row Level Security, rate limiting, validación con Zod, y headers de seguridad configurados.',
    gradient: 'from-aura-indigo to-blue-600',
  },
  {
    icon: Cpu,
    title: 'IA Agéntica',
    description: 'Chat con GPT-4 y Claude que genera, modifica y elimina código automáticamente.',
    gradient: 'from-aura-cyan to-teal-500',
  },
  {
    icon: Eye,
    title: 'Preview en Tiempo Real',
    description: 'Sandpack integrado con hot-reload instantáneo. Ve tus cambios mientras la IA codifica.',
    gradient: 'from-aura-magenta to-pink-500',
  },
  {
    icon: Layers,
    title: 'Sistema de Versiones',
    description: 'Snapshots automáticos y manuales. Restaura cualquier versión con un clic.',
    gradient: 'from-amber-500 to-orange-500',
  },
]

const securityFeatures = [
  'Autenticación Supabase con RLS',
  'Rate Limiting en todas las APIs',
  'Validación Zod estricta',
  'UUIDs para todos los recursos',
  'Headers de seguridad HTTP',
  'Self-Healing automático',
]

export default function HomePage() {
  return (
    <div className="min-h-screen relative">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-4 overflow-hidden">
        <div className="max-w-6xl mx-auto text-center relative z-10">
          {/* Floating Logo */}
          <div className="flex justify-center mb-8 animate-float">
            <AuraLogo size="xl" showGlow={true} />
          </div>
          
          {/* Main Title with Gradient */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 tracking-tight">
            <span className="aura-gradient-text">Desarrollo Agéntico</span>
            <br />
            <span className="text-white">con Seguridad Enterprise</span>
          </h1>
          
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Crea aplicaciones completas con IA. Preview en tiempo real, 
            sistema de versiones, y seguridad de nivel enterprise.
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/signup">
              <button className="aura-btn-primary px-8 py-4 text-lg rounded-xl group">
                <span className="flex items-center gap-2">
                  Comenzar Gratis
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </span>
              </button>
            </Link>
            <Link href="/login">
              <button className="px-8 py-4 text-lg rounded-xl aura-glass aura-glass-hover text-gray-300 hover:text-white transition-colors">
                Iniciar Sesión
              </button>
            </Link>
          </div>
          
          {/* Stats */}
          <div className="mt-16 flex flex-wrap justify-center gap-8 sm:gap-16">
            {[
              { value: '100%', label: 'Puntuación de Seguridad' },
              { value: '<2s', label: 'Preview Instantáneo' },
              { value: '∞', label: 'Snapshots Ilimitados' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-bold aura-gradient-text">{stat.value}</div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Background decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] opacity-30 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-radial from-aura-indigo/20 via-transparent to-transparent" />
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 relative">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Todo lo que necesitas para
              <span className="aura-gradient-text"> crear con IA</span>
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Una plataforma completa con las mejores herramientas de desarrollo.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            {features.map((feature) => (
              <div 
                key={feature.title}
                className="group p-6 rounded-2xl aura-glass aura-glass-hover aura-border-gradient transition-all duration-300"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-2 text-white">{feature.title}</h3>
                <p className="text-gray-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-24 px-4 relative">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full aura-glass mb-6">
                <Shield className="h-4 w-4 text-aura-cyan" />
                <span className="text-sm text-aura-cyan">Seguridad Verificada</span>
              </div>
              
              <h2 className="text-3xl sm:text-4xl font-bold mb-6">
                Seguridad de nivel
                <span className="aura-gradient-text"> Enterprise</span>
              </h2>
              
              <p className="text-gray-400 mb-8">
                Cada línea de código está protegida. Implementamos las mejores 
                prácticas de seguridad desde el primer día.
              </p>
              
              <div className="grid sm:grid-cols-2 gap-3">
                {securityFeatures.map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-aura-cyan flex-shrink-0" />
                    <span className="text-gray-300 text-sm">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Security Score Card */}
            <div className="relative">
              <div className="p-8 rounded-2xl aura-glass aura-border-gradient">
                <div className="text-center">
                  <div className="relative inline-flex items-center justify-center mb-6">
                    <svg className="w-40 h-40">
                      <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="8"
                      />
                      <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="url(#scoreGradient)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray="439.8"
                        strokeDashoffset="0"
                        transform="rotate(-90 80 80)"
                      />
                      <defs>
                        <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#6366f1" />
                          <stop offset="100%" stopColor="#06b6d4" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div>
                        <div className="text-5xl font-bold aura-gradient-text">100%</div>
                        <div className="text-sm text-gray-400">Security Score</div>
                      </div>
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-semibold mb-2 text-white">Puntuación Perfecta</h3>
                  <p className="text-gray-400 text-sm">
                    Todos los checks de seguridad pasados
                  </p>
                </div>
              </div>
              
              {/* Floating badge */}
              <div className="absolute -top-4 -right-4 px-4 py-2 rounded-full bg-green-500/20 border border-green-500/30 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-green-400 text-sm font-medium">Verificado</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="p-12 rounded-3xl aura-glass aura-border-gradient relative overflow-hidden">
            <div className="relative z-10">
              <Sparkles className="h-12 w-12 text-aura-cyan mx-auto mb-6" />
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                ¿Listo para crear con
                <span className="aura-gradient-text"> Aura</span>?
              </h2>
              <p className="text-gray-400 mb-8 max-w-lg mx-auto">
                Únete a la nueva era del desarrollo con IA. 
                Comienza a crear aplicaciones en minutos.
              </p>
              <Link href="/signup">
                <button className="aura-btn-primary px-10 py-4 text-lg rounded-xl">
                  <span>Crear Cuenta Gratis</span>
                </button>
              </Link>
            </div>
            
            {/* Background glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-aura-indigo/10 via-transparent to-aura-cyan/10" />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-white/5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AuraLogo size="sm" showGlow={false} />
            <span className="text-gray-500 text-sm">© 2025 Aura. Desarrollo Agéntico Seguro.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors">
              Iniciar Sesión
            </Link>
            <Link href="/signup" className="text-sm text-gray-400 hover:text-white transition-colors">
              Registrarse
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
