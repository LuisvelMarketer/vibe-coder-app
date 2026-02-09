import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createSnapshotSchema, uuidSchema } from '@/lib/validations'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/projects/[id]/snapshots - Get all snapshots for a project
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params
    
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 50 })
    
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

    // Verify project ownership
    const { data: project } = await supabase
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('user_id', user.id)
      .single()

    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      )
    }

    const { data: snapshots, error } = await supabase
      .from('project_snapshots')
      .select('id, name, created_at')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Get snapshots error:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch snapshots' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data: snapshots })
  } catch (error) {
    console.error('Snapshots GET error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/projects/[id]/snapshots - Create a snapshot
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params
    
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 20 })
    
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

    const body = await request.json()
    body.project_id = projectId
    const validation = createSnapshotSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      )
    }

    const { name } = validation.data

    // Verify project ownership
    const { data: project } = await supabase
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('user_id', user.id)
      .single()

    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      )
    }

    // Get current project files
    const { data: files, error: filesError } = await supabase
      .from('project_files')
      .select('file_path, file_content')
      .eq('project_id', projectId)

    if (filesError) {
      console.error('Get files for snapshot error:', filesError)
      return NextResponse.json(
        { success: false, error: 'Failed to get project files' },
        { status: 500 }
      )
    }

    // Create snapshot
    const { data: snapshot, error: snapshotError } = await supabase
      .from('project_snapshots')
      .insert({
        project_id: projectId,
        user_id: user.id,
        name,
        files_snapshot: files || []
      })
      .select()
      .single()

    if (snapshotError) {
      console.error('Create snapshot error:', snapshotError)
      return NextResponse.json(
        { success: false, error: 'Failed to create snapshot' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data: snapshot }, { status: 201 })
  } catch (error) {
    console.error('Snapshots POST error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
