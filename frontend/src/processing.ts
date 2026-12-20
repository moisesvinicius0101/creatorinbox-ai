import { processDemo } from './demoProcessor.mjs'

export const api = import.meta.env.VITE_API_BASE?.replace(/\/$/, '') || ''
export const staticDemo = import.meta.env.PROD && !api
export type EmailInput = { msg_id: string; sender: string; subject: string; body: string }
export type ProcessResult = {
  msg_id: string
  status: string
  classification: { category: string; confidence: number } | null
  extracted_offer: Record<string, unknown> | null
  agent_response: { suggested_reply?: string | null } | null
  error?: string | null
  review_reason?: string
}

export async function getProcessingMode(): Promise<'demo' | 'adaption' | 'unavailable'> {
  if (staticDemo) return 'demo'
  try {
    const response = await fetch(api ? api + '/capabilities' : '/api/capabilities', { signal: AbortSignal.timeout(5000) })
    if (!response.ok) return 'unavailable'
    const data = await response.json() as { processing_mode?: string }
    return data.processing_mode === 'demo' || data.processing_mode === 'adaption' ? data.processing_mode : 'unavailable'
  } catch { return 'unavailable' }
}

export async function processEmail(input: EmailInput): Promise<ProcessResult & { classification: { category: string; confidence: number } }> {
  let result: ProcessResult
  if (staticDemo) {
    result = processDemo(input)
  } else {
    const response = await fetch(api ? api + '/review/process' : '/api/review/process', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input), signal: AbortSignal.timeout(200000)
    })
    if (!response.ok) throw new Error('Processing failed')
    const data = await response.json() as { result: ProcessResult; review_reason?: string }
    result = { ...data.result, review_reason: data.review_reason }
  }
  if (result.status === 'error') throw new Error(result.error || 'Processing failed')
  if (result.status !== 'processed' || !result.classification ||
      !Number.isFinite(result.classification.confidence) ||
      result.classification.confidence < 0 || result.classification.confidence > 1 ||
      !['OPPORTUNITY', 'SPAM', 'OTHER'].includes(result.classification.category)) {
    throw new Error('Result requires review')
  }
  return result as ProcessResult & { classification: { category: string; confidence: number } }
}
