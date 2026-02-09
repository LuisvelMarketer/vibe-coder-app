import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { chatMessageSchema } from '@/lib/validations'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/chat - Chat with AI (FASE 2 Stub)
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 30 })
    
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
    const validation = chatMessageSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      )
    }

    const { message, project_id } = validation.data

    // Verify project ownership
    const { data: project } = await supabase
      .from('projects')
      .select('id')
      .eq('id', project_id)
      .eq('user_id', user.id)
      .single()

    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      )
    }

    // FASE 2: Implement actual RouteLLM API call with streaming
    // For now, return a stub response
    
    return NextResponse.json({
      success: true,
      data: {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `🚧 **Chat Agéntico - FASE 2**\n\nEste endpoint está preparado para conectarse con RouteLLM API.\n\nTu mensaje fue: "${message}"\n\nModelos disponibles:\n- anthropic/claude-3.5-sonnet (tareas complejas)\n- openai/gpt-4o-mini (tareas rápidas)`,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error('Chat POST error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
