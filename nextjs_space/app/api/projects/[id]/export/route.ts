import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { uuidSchema } from '@/lib/validations'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'
import JSZip from 'jszip'

export const dynamic = 'force-dynamic'

// Files that should NEVER be included in exports (security)
const EXCLUDED_FILES = [
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
  '.env.example',
  'node_modules',
  '.git',
  '.next',
  '.vercel',
  '.netlify',
  'secrets',
  'credentials',
  '*.pem',
  '*.key',
  '*.cert',
]

function shouldExcludeFile(path: string): boolean {
  const lowerPath = path.toLowerCase()
  
  for (const excluded of EXCLUDED_FILES) {
    if (excluded.startsWith('*')) {
      const ext = excluded.slice(1)
      if (lowerPath.endsWith(ext)) return true
    } else if (lowerPath === excluded || lowerPath.startsWith(excluded + '/')) {
      return true
    }
  }
  
  const sensitivePatterns = ['secret', 'password', 'credential', 'token', 'api_key', 'apikey']
  for (const pattern of sensitivePatterns) {
    if (lowerPath.includes(pattern)) return true
  }
  
  return false
}

// Generate standard config files dynamically
function generatePackageJson(projectName: string): string {
  return JSON.stringify({
    name: projectName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
    version: '1.0.0',
    private: true,
    scripts: {
      dev: 'next dev',
      build: 'next build',
      start: 'next start',
      lint: 'next lint'
    },
    dependencies: {
      'next': '^14.2.0',
      'react': '^18.2.0',
      'react-dom': '^18.2.0',
      'tailwindcss': '^3.4.0',
      'autoprefixer': '^10.4.0',
      'postcss': '^8.4.0',
      'lucide-react': '^0.400.0',
      'clsx': '^2.1.0',
      'tailwind-merge': '^2.2.0'
    },
    devDependencies: {
      '@types/node': '^20.0.0',
      '@types/react': '^18.2.0',
      '@types/react-dom': '^18.2.0',
      'typescript': '^5.4.0'
    }
  }, null, 2)
}

function generateNextConfig(): string {
  return `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ['images.unsplash.com', 'via.placeholder.com'],
  },
}

module.exports = nextConfig
`
}

function generateTailwindConfig(): string {
  return `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        border: 'hsl(var(--border))',
      },
    },
  },
  plugins: [],
}
`
}

function generatePostCssConfig(): string {
  return `module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
`
}

function generateTsConfig(): string {
  return JSON.stringify({
    compilerOptions: {
      target: 'ES2017',
      lib: ['dom', 'dom.iterable', 'esnext'],
      allowJs: true,
      skipLibCheck: true,
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      module: 'esnext',
      moduleResolution: 'bundler',
      resolveJsonModule: true,
      isolatedModules: true,
      jsx: 'preserve',
      incremental: true,
      plugins: [{ name: 'next' }],
      paths: { '@/*': ['./*'] }
    },
    include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
    exclude: ['node_modules']
  }, null, 2)
}

function generateGlobalsCss(): string {
  return `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  --secondary: 210 40% 96.1%;
  --secondary-foreground: 222.2 47.4% 11.2%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  --accent: 210 40% 96.1%;
  --accent-foreground: 222.2 47.4% 11.2%;
  --border: 214.3 31.8% 91.4%;
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  --primary: 210 40% 98%;
  --primary-foreground: 222.2 47.4% 11.2%;
  --secondary: 217.2 32.6% 17.5%;
  --secondary-foreground: 210 40% 98%;
  --muted: 217.2 32.6% 17.5%;
  --muted-foreground: 215 20.2% 65.1%;
  --accent: 217.2 32.6% 17.5%;
  --accent-foreground: 210 40% 98%;
  --border: 217.2 32.6% 17.5%;
}

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

body {
  background-color: hsl(var(--background));
  color: hsl(var(--foreground));
}
`
}

function generateEnvExample(): string {
  return `# Environment Variables
# Copy this file to .env.local and fill in your values

# Database (if using Supabase)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Add other environment variables as needed
`
}

function generateGitignore(): string {
  return `# Dependencies
node_modules/
.pnp/
.pnp.js

# Build outputs
.next/
out/
dist/
build/

# Environment
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# TypeScript
*.tsbuildinfo
next-env.d.ts
`
}

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/projects/[id]/export - Export project as ZIP
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params
    
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 10 })
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    const uuidValidation = uuidSchema.safeParse(projectId)
    if (!uuidValidation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid project ID format' },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get project (verify ownership)
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', projectId)
      .eq('user_id', user.id)
      .single()

    if (projectError || !project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      )
    }

    // Get all project files
    const { data: files, error: filesError } = await supabase
      .from('project_files')
      .select('file_path, file_content')
      .eq('project_id', projectId)

    if (filesError) {
      console.error('Get files error:', filesError)
      return NextResponse.json(
        { success: false, error: 'Failed to get project files' },
        { status: 500 }
      )
    }

    // Create ZIP
    const zip = new JSZip()
    const sanitizedName = project.name.replace(/[^a-zA-Z0-9-_]/g, '_')
    const projectFolder = zip.folder(sanitizedName)

    if (!projectFolder) {
      return NextResponse.json(
        { success: false, error: 'Failed to create ZIP' },
        { status: 500 }
      )
    }

    // Track which config files exist
    const existingConfigs = new Set<string>()
    
    // Add files to ZIP (excluding sensitive files)
    let includedCount = 0
    let excludedCount = 0

    for (const file of files || []) {
      if (shouldExcludeFile(file.file_path)) {
        excludedCount++
        continue
      }
      
      projectFolder.file(file.file_path, file.file_content)
      includedCount++
      
      // Track config files
      const fileName = file.file_path.split('/').pop()?.toLowerCase()
      if (fileName) existingConfigs.add(fileName)
    }

    // Generate missing config files dynamically
    if (!existingConfigs.has('package.json')) {
      projectFolder.file('package.json', generatePackageJson(project.name))
    }
    if (!existingConfigs.has('next.config.js') && !existingConfigs.has('next.config.mjs')) {
      projectFolder.file('next.config.js', generateNextConfig())
    }
    if (!existingConfigs.has('tailwind.config.js') && !existingConfigs.has('tailwind.config.ts')) {
      projectFolder.file('tailwind.config.js', generateTailwindConfig())
    }
    if (!existingConfigs.has('postcss.config.js') && !existingConfigs.has('postcss.config.mjs')) {
      projectFolder.file('postcss.config.js', generatePostCssConfig())
    }
    if (!existingConfigs.has('tsconfig.json')) {
      projectFolder.file('tsconfig.json', generateTsConfig())
    }
    if (!existingConfigs.has('.gitignore')) {
      projectFolder.file('.gitignore', generateGitignore())
    }
    if (!existingConfigs.has('.env.example')) {
      projectFolder.file('.env.example', generateEnvExample())
    }
    
    // Check if globals.css exists, if not create one
    const hasGlobalsCss = files?.some(f => 
      f.file_path.includes('globals.css') || f.file_path.includes('global.css')
    )
    if (!hasGlobalsCss) {
      projectFolder.file('app/globals.css', generateGlobalsCss())
    }

    // Add README with export info and setup instructions
    const exportInfo = `# ${project.name}

Exportado desde **Vibe Coding Platform**  
Fecha: ${new Date().toISOString()}

## 🚀 Quick Start

\`\`\`bash
# Install dependencies
npm install
# or
yarn install
# or 
pnpm install

# Run development server
npm run dev
# or
yarn dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

- **Archivos incluidos:** ${includedCount}
- **Archivos excluidos (seguridad):** ${excludedCount}

> ⚠️ **Nota de seguridad:** Los archivos sensibles (.env, secrets, etc.) fueron excluidos automáticamente.

## 🛠️ Stack Tecnológico

- [Next.js 14](https://nextjs.org/) - React Framework
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS
- [TypeScript](https://www.typescriptlang.org/) - Type Safety
- [Lucide Icons](https://lucide.dev/) - Icon Library

## 📝 Environment Variables

Copy \`.env.example\` to \`.env.local\` and configure your environment variables.

## 🚀 Deploy

Deploy easily on:
- [Vercel](https://vercel.com/new)
- [Netlify](https://www.netlify.com/)
- [Railway](https://railway.app/)

---

*Generado con ❤️ por Vibe Coding Platform*
`
    projectFolder.file('README.md', exportInfo)

    // Generate ZIP
    const zipContent = await zip.generateAsync({
      type: 'uint8array',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 }
    })

    // Return ZIP file
    const filename = `${sanitizedName}_export.zip`
    
    return new NextResponse(zipContent, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': zipContent.length.toString(),
      },
    })
  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
