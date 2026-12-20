export function processDemo(email: { msg_id: string; sender: string; subject: string; body: string }): {
  msg_id: string
  status: string
  review_reason: string
  classification: { category: string; confidence: number }
  extracted_offer: Record<string, unknown> | null
  agent_response: { action: string; suggested_reply: string }
}
