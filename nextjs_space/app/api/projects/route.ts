import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createProjectSchema } from '@/lib/validations'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'
import { cloneTemplate } from '@/lib/templates'

export const dynamic = 'force-dynamic'

// Helper function to generate a smart project name from the prompt
function generateProjectName(prompt: string): string {
  const promptLower = prompt.toLowerCase()
  
  // Keywords to identify project types
  const projectTypes: Record<string, string[]> = {
    'Dashboard': ['dashboard', 'admin panel', 'analytics', 'metrics', 'panel de control'],
    'E-commerce': ['ecommerce', 'e-commerce', 'tienda', 'store', 'shop', 'cart', 'checkout', 'productos'],
    'Blog': ['blog', 'article', 'post', 'content', 'cms', 'publicaciones'],
    'Portfolio': ['portfolio', 'portafolio', 'showcase', 'projects', 'gallery', 'galería'],
    'Landing Page': ['landing', 'marketing', 'saas', 'startup', 'producto'],
    'Chat App': ['chat', 'messaging', 'messenger', 'conversación'],
    'AI App': ['ai', 'chatbot', 'gpt', 'inteligencia artificial', 'machine learning'],
    'Todo App': ['todo', 'task', 'tareas', 'lista', 'checklist'],
    'Social App': ['social', 'network', 'feed', 'followers', 'red social'],
    'API Service': ['api', 'backend', 'rest', 'graphql', 'servicio'],
    'Game': ['game', 'juego', 'gaming', 'play'],
    'Music App': ['music', 'música', 'spotify', 'playlist', 'audio'],
    'Video App': ['video', 'streaming', 'youtube', 'player'],
    'Weather App': ['weather', 'clima', 'forecast', 'temperatura'],
    'Finance App': ['finance', 'finanzas', 'banking', 'payment', 'crypto', 'wallet'],
    'Calendar App': ['calendar', 'calendario', 'events', 'schedule', 'booking'],
    'CRM': ['crm', 'customer', 'sales', 'leads', 'clientes'],
    'Education App': ['education', 'learning', 'course', 'tutorial', 'educación'],
    'Health App': ['health', 'salud', 'fitness', 'workout', 'medical'],
    'Recipe App': ['recipe', 'receta', 'cooking', 'food', 'comida'],
  }
  
  // Find matching project type
  for (const [type, keywords] of Object.entries(projectTypes)) {
    if (keywords.some(keyword => promptLower.includes(keyword))) {
      // Add a modifier based on other keywords
      if (promptLower.includes('modern') || promptLower.includes('moderno')) {
        return `Modern ${type}`
      }
      if (promptLower.includes('simple') || promptLower.includes('minimal')) {
        return `Minimal ${type}`
      }
      if (promptLower.includes('advanced') || promptLower.includes('avanzado')) {
        return `Advanced ${type}`
      }
      if (promptLower.includes('pro') || promptLower.includes('professional')) {
        return `${type} Pro`
      }
      return type
    }
  }
  
  // If no match, extract first meaningful words
  const words = prompt
    .replace(/[^a-zA-Z0-9\sáéíóúÁÉÍÓÚñÑ]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !['create', 'build', 'make', 'crear', 'construir', 'hacer', 'una', 'app', 'application', 'website', 'web', 'the', 'for', 'with', 'con', 'para'].includes(w.toLowerCase()))
    .slice(0, 3)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
  
  if (words.length > 0) {
    return words.join(' ')
  }
  
  return 'New Project'
}

// GET /api/projects - List user's projects
export async function GET(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 60 })
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(rateLimitResult.resetIn / 1000)) } }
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

    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    if (error) {
      console.error('Error fetching projects:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch projects' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Projects GET error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/projects - Create new project
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 20 })
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429 }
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

    const body = await request.json()
    
    // If initial_prompt is provided but name is generic, generate a smart name
    if (body.initial_prompt && (!body.name || body.name === 'New Project' || body.name.length > 50)) {
      body.name = generateProjectName(body.initial_prompt)
    }
    
    const validation = createProjectSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      )
    }

    const { name, description, template_id, initial_prompt } = validation.data

    // Create project with initial_prompt
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({
        user_id: user.id,
        name,
        description: description ?? null,
        template_id: template_id ?? null,
        initial_prompt: initial_prompt ?? null,
      })
      .select()
      .single()

    if (projectError) {
      console.error('Error creating project:', projectError)
      return NextResponse.json(
        { success: false, error: 'Failed to create project' },
        { status: 500 }
      )
    }

    // If template selected, clone template files
    if (template_id && template_id !== 'empty') {
      const templateFiles = cloneTemplate(template_id)
      if (templateFiles.length > 0) {
        const filesToInsert = templateFiles.map(file => ({
          project_id: project.id,
          user_id: user.id,
          file_path: file.path,
          file_content: file.content,
        }))

        await supabase.from('project_files').insert(filesToInsert)
      }
    }

    return NextResponse.json({ success: true, data: project }, { status: 201 })
  } catch (error) {
    console.error('Projects POST error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
