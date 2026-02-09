import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { chatMessageSchema } from '@/lib/validations'
import { rateLimit, getRateLimitKey } from '@/lib/rate-limit'
import { selectModel, buildMessages, SYSTEM_PROMPT } from '@/lib/ai/client'
import { parseActions } from '@/lib/ai/actions'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// POST /api/chat - Chat with AI using RouteLLM API with streaming
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const rateLimitResult = rateLimit(getRateLimitKey(ip), { windowMs: 60000, maxRequests: 30 })
    
    if (!rateLimitResult.success) {
      return new Response(
        JSON.stringify({ success: false, error: 'Rate limit exceeded' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const body = await request.json()
    const validation = chatMessageSchema.safeParse(body)

    if (!validation.success) {
      return new Response(
        JSON.stringify({ success: false, error: validation.error.issues[0]?.message ?? 'Invalid input' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const { message, project_id, conversation_history = [] } = validation.data

    // Verify project ownership
    const { data: project } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', project_id)
      .eq('user_id', user.id)
      .single()

    if (!project) {
      return new Response(
        JSON.stringify({ success: false, error: 'Project not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Get project files for context
    const { data: projectFiles } = await supabase
      .from('project_files')
      .select('file_path, file_content')
      .eq('project_id', project_id)
      .limit(10)

    const filesContext = (projectFiles || []).map(f => ({
      path: f.file_path,
      content: f.file_content
    }))

    // Select model based on complexity
    const model = selectModel(message)
    
    // Build messages for API
    const messages = buildMessages(message, conversation_history, filesContext)

    // Call RouteLLM API with streaming
    const apiResponse = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY}`
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        stream: true,
        max_tokens: 4000,
        temperature: 0.7,
      }),
    })

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text()
      console.error('RouteLLM API error:', errorText)
      return new Response(
        JSON.stringify({ success: false, error: 'AI service error' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Create streaming response
    const stream = new ReadableStream({
      async start(controller) {
        const reader = apiResponse.body?.getReader()
        const decoder = new TextDecoder()
        const encoder = new TextEncoder()
        let fullContent = ''
        let partialRead = ''

        try {
          while (true) {
            const { done, value } = await reader!.read()
            if (done) break
            
            partialRead += decoder.decode(value, { stream: true })
            const lines = partialRead.split('\n')
            partialRead = lines.pop() || ''

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6)
                if (data === '[DONE]') {
                  // Parse actions from complete response
                  const actions = parseActions(fullContent)
                  
                  // Send final message with actions
                  const finalData = JSON.stringify({
                    type: 'done',
                    content: fullContent,
                    actions: actions,
                    model: model
                  })
                  controller.enqueue(encoder.encode(`data: ${finalData}\n\n`))
                  continue
                }
                
                try {
                  const parsed = JSON.parse(data)
                  const content = parsed.choices?.[0]?.delta?.content || ''
                  if (content) {
                    fullContent += content
                    const chunkData = JSON.stringify({
                      type: 'chunk',
                      content: content
                    })
                    controller.enqueue(encoder.encode(`data: ${chunkData}\n\n`))
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            }
          }
        } catch (error) {
          console.error('Stream error:', error)
          const errorData = JSON.stringify({
            type: 'error',
            error: 'Stream processing error'
          })
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`))
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat POST error:', error)
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
