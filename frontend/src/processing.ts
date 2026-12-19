import { processDemo } from './demoProcessor.mjs'

export const api = import.meta.env.VITE_API_BASE?.replace(/\/$/, '') || ''
export const staticDemo = import.meta.env.PROD && !api
export type EmailInput = { msg_id: string; sender: string; subject: string; body: string }
export type ProcessResult = {
  msg_id: string
  status: string
  classification: { category: string; confidence: number }
  extracted_offer: Record<string, unknown> | null
  agent_response: { suggested_reply?: string }
}

export async function processEmail(input: EmailInput): Promise<ProcessResult> {
  let result: ProcessResult
  if (staticDemo) {
    result = processDemo(input)
  } else {
    const response = await fetch(api ? api + '/process' : '/api/process', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input), signal: AbortSignal.timeout(30000)
    })
    if (!response.ok) throw new Error('Processing failed')
    result = await response.json() as ProcessResult
  }
  if (result.status !== 'processed' || !result.classification ||
      !Number.isFinite(result.classification.confidence) ||
      result.classification.confidence < 0 || result.classification.confidence > 1 ||
      !['OPPORTUNITY', 'SPAM', 'OTHER'].includes(result.classification.category)) {
    throw new Error('Result requires review')
  }
  return result
}
