import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

// Validation schema for batch file operations
const batchFilesSchema = z.object({
  files: z.array(z.object({
    file_path: z
      .string()
      .min(1, 'File path is required')
      .max(255, 'File path must be less than 255 characters')
      .regex(/^[a-zA-Z0-9\/._\-]+$/, 'File path contains invalid characters'),
    file_content: z
      .string()
      .max(1000000, 'File content must be less than 1MB'),
    action: z.enum(['create', 'update', 'delete']).optional().default('create')
  })).min(1, 'At least one file is required').max(50, 'Maximum 50 files per batch')
})

// POST /api/projects/[id]/files/batch - Batch create/update/delete files
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params
    
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(projectId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid project ID format' },
        { status: 400 }
      )
    }

    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 30 })
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    // Auth
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('user_id', user.id)
      .single()

    if (projectError || !project) {
      return NextResponse.json(
        { success: false, error: 'Project not found or access denied' },
        { status: 404 }
      )
    }

    // Parse and validate body
    const body = await request.json()
    const validation = batchFilesSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      )
    }

    const { files } = validation.data
    const results: { path: string; status: 'created' | 'updated' | 'deleted' | 'error'; error?: string }[] = []

    // Process each file
    for (const file of files) {
      try {
        if (file.action === 'delete') {
          // Delete file
          const { error: deleteError } = await supabase
            .from('project_files')
            .delete()
            .eq('project_id', projectId)
            .eq('file_path', file.file_path)
            .eq('user_id', user.id)
          
          if (deleteError) {
            results.push({ path: file.file_path, status: 'error', error: deleteError.message })
          } else {
            results.push({ path: file.file_path, status: 'deleted' })
          }
        } else {
          // Check if file exists
          const { data: existingFile } = await supabase
            .from('project_files')
            .select('id')
            .eq('project_id', projectId)
            .eq('file_path', file.file_path)
            .single()

          if (existingFile) {
            // Update existing file
            const { error: updateError } = await supabase
              .from('project_files')
              .update({ 
                file_content: file.file_content,
                updated_at: new Date().toISOString()
              })
              .eq('id', existingFile.id)
              .eq('user_id', user.id)

            if (updateError) {
              results.push({ path: file.file_path, status: 'error', error: updateError.message })
            } else {
              results.push({ path: file.file_path, status: 'updated' })
            }
          } else {
            // Create new file
            const { error: insertError } = await supabase
              .from('project_files')
              .insert({
                project_id: projectId,
                user_id: user.id,
                file_path: file.file_path,
                file_content: file.file_content
              })

            if (insertError) {
              results.push({ path: file.file_path, status: 'error', error: insertError.message })
            } else {
              results.push({ path: file.file_path, status: 'created' })
            }
          }
        }
      } catch (err) {
        results.push({ 
          path: file.file_path, 
          status: 'error', 
          error: err instanceof Error ? err.message : 'Unknown error' 
        })
      }
    }

    // Update project timestamp
    await supabase
      .from('projects')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', projectId)

    const successCount = results.filter(r => r.status !== 'error').length
    const errorCount = results.filter(r => r.status === 'error').length

    return NextResponse.json({
      success: errorCount === 0,
      data: {
        results,
        summary: {
          total: files.length,
          success: successCount,
          errors: errorCount
        }
      }
    })
  } catch (error) {
    console.error('Batch files error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
