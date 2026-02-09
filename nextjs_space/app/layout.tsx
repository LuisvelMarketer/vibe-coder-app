import type { Metadata } from 'next'
import { Providers } from '@/components/providers'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL ?? 'http://localhost:3000'),
  title: 'Vibe Coding - AI-Powered Development Platform',
  description: 'Build applications with AI assistance. Secure, fast, and intuitive development platform.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
  },
  openGraph: {
    title: 'Vibe Coding - AI-Powered Development Platform',
    description: 'Build applications with AI assistance.',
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
        <script src="https://apps.abacus.ai/chatllm/appllm-lib.js" />
      </head>
      <body className="dark:bg-slate-900 bg-slate-100 min-h-screen">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
