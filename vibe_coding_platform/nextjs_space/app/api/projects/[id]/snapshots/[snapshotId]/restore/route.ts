import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { uuidSchema } from '@/lib/validations'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

interface RouteParams {
  params: Promise<{ id: string; snapshotId: string }>
}

// POST /api/projects/[id]/snapshots/[snapshotId]/restore - Restore a snapshot
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId, snapshotId } = await params
    
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 10 })
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    // Validate UUIDs
    const projectValidation = uuidSchema.safeParse(projectId)
    const snapshotValidation = uuidSchema.safeParse(snapshotId)
    
    if (!projectValidation.success || !snapshotValidation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid ID format' },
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

    // Get snapshot
    const { data: snapshot, error: snapshotError } = await supabase
      .from('project_snapshots')
      .select('files_snapshot')
      .eq('id', snapshotId)
      .eq('project_id', projectId)
      .single()

    if (snapshotError || !snapshot) {
      return NextResponse.json(
        { success: false, error: 'Snapshot not found' },
        { status: 404 }
      )
    }

    // Delete current files
    await supabase
      .from('project_files')
      .delete()
      .eq('project_id', projectId)

    // Restore files from snapshot
    const filesSnapshot = snapshot.files_snapshot as Array<{ file_path: string; file_content: string }>
    
    if (filesSnapshot && filesSnapshot.length > 0) {
      const filesToInsert = filesSnapshot.map(file => ({
        project_id: projectId,
        user_id: user.id,
        file_path: file.file_path,
        file_content: file.file_content
      }))

      const { error: insertError } = await supabase
        .from('project_files')
        .insert(filesToInsert)

      if (insertError) {
        console.error('Restore files error:', insertError)
        return NextResponse.json(
          { success: false, error: 'Failed to restore files' },
          { status: 500 }
        )
      }
    }

    // Update project timestamp
    await supabase
      .from('projects')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', projectId)

    return NextResponse.json({ 
      success: true, 
      data: { 
        message: 'Snapshot restored successfully',
        files_count: filesSnapshot?.length || 0
      } 
    })
  } catch (error) {
    console.error('Restore snapshot error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
