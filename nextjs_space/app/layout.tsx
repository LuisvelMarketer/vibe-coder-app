import type { Metadata } from 'next'
import { Providers } from '@/components/providers'
import { Toaster } from 'sonner'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Aura | Desarrollo Agéntico Seguro',
  description: 'Plataforma de desarrollo agéntico con seguridad enterprise. Crea aplicaciones con IA de forma segura.',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: 'Aura | Desarrollo Agéntico Seguro',
    description: 'Plataforma de desarrollo agéntico con seguridad enterprise',
    images: ['/og-image.png'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <script src="https://apps.abacus.ai/chatllm/appllm-lib.js" async />
      </head>
      <body className="min-h-screen bg-aura-black">
        {/* Aura Mesh Background */}
        <div className="aura-mesh-bg" />
        
        <Providers>
          {children}
          <Toaster 
            position="bottom-right" 
            toastOptions={{
              style: {
                background: 'rgba(5, 5, 5, 0.9)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#fff',
                backdropFilter: 'blur(12px)',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
