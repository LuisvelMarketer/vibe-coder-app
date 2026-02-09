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
      // Wildcard pattern
      const ext = excluded.slice(1)
      if (lowerPath.endsWith(ext)) return true
    } else if (lowerPath === excluded || lowerPath.startsWith(excluded + '/')) {
      return true
    }
  }
  
  // Check for sensitive content patterns in path
  const sensitivePatterns = ['secret', 'password', 'credential', 'token', 'api_key', 'apikey']
  for (const pattern of sensitivePatterns) {
    if (lowerPath.includes(pattern)) return true
  }
  
  return false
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
    const projectFolder = zip.folder(project.name.replace(/[^a-zA-Z0-9-_]/g, '_'))

    if (!projectFolder) {
      return NextResponse.json(
        { success: false, error: 'Failed to create ZIP' },
        { status: 500 }
      )
    }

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
    }

    // Add a README with export info
    const exportInfo = `# ${project.name}

Exportado desde Vibe Coding Platform
Fecha: ${new Date().toISOString()}

## Archivos incluidos: ${includedCount}
## Archivos excluidos por seguridad: ${excludedCount}

> Nota: Los archivos de configuración sensibles (.env, secrets, etc.) 
> fueron excluidos automáticamente por razones de seguridad.
`
    projectFolder.file('README_EXPORT.md', exportInfo)

    // Generate ZIP
    const zipContent = await zip.generateAsync({
      type: 'uint8array',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 }
    })

    // Return ZIP file
    const filename = `${project.name.replace(/[^a-zA-Z0-9-_]/g, '_')}_export.zip`
    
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
