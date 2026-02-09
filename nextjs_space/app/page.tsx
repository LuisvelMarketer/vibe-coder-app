import { Navbar } from '@/components/navbar'
import Link from 'next/link'
import { Code2, Shield, Zap, Layers, ArrowRight, Lock, Globe } from 'lucide-react'

export default function HomePage() {
  const features = [
    {
      icon: Shield,
      title: 'Seguridad Fortaleza',
      description: 'Row Level Security, rate limiting, validación estricta y headers de seguridad configurados.',
    },
    {
      icon: Zap,
      title: 'IA Agéntica',
      description: 'Claude 3.5 Sonnet y GPT-4o Mini para generación inteligente de código (FASE 2).',
    },
    {
      icon: Layers,
      title: 'Preview en Tiempo Real',
      description: 'Hot reload instantáneo con Sandpack para ver cambios al momento (FASE 2).',
    },
    {
      icon: Lock,
      title: 'Aislamiento Total',
      description: 'Cada usuario tiene acceso únicamente a sus propios proyectos y archivos.',
    },
    {
      icon: Globe,
      title: 'Deploy Fácil',
      description: 'Optimizado para Docker y VPS con configuración lista para producción.',
    },
    {
      icon: Code2,
      title: 'Plantillas Listas',
      description: 'Comienza rápido con plantillas predefinidas para dashboards y más.',
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent" />
        <div className="relative max-w-6xl mx-auto px-4 py-24 sm:py-32">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 mb-8">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
              </span>
              <span className="text-sm text-blue-300">FASE 1 - La Fortaleza Activa</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-bold text-white mb-6 tracking-tight">
              Desarrollo Agéntico
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                Ultra-Seguro
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-10">
              Plataforma de desarrollo con IA que prioriza la seguridad. 
              Construye aplicaciones de forma rápida y protegida.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-all hover:shadow-lg hover:shadow-blue-500/25"
              >
                Comenzar Gratis
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl border border-slate-700 transition-colors"
              >
                Iniciar Sesión
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-white mb-4">Arquitectura de Fortaleza</h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Cada capa de seguridad está cuidadosamente implementada para proteger tus proyectos.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group p-6 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 rounded-2xl transition-all duration-300"
            >
              <div className="w-12 h-12 mb-4 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <feature.icon className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security Checklist Preview */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50 rounded-3xl p-8 sm:p-12">
          <div className="flex items-center gap-3 mb-8">
            <Shield className="w-8 h-8 text-green-400" />
            <h2 className="text-2xl font-bold text-white">Security Checklist</h2>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              'Supabase Auth + RLS Policies',
              'Rate Limiting en todas las APIs',
              'Validación Zod en endpoints',
              'UUIDs para recursos (anti URL-hack)',
              'Security Headers (CSP, X-Frame, etc.)',
              'Variables de entorno protegidas',
              'Aislamiento total entre usuarios',
              'Docker optimizado para producción',
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-slate-300 text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-slate-500 text-sm">
            © {new Date().getFullYear()} Vibe Coding. Secure by Design.
          </p>
        </div>
      </footer>
    </div>
  )
}
