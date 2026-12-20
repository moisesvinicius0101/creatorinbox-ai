export type Message = {
  id: string
  sender: string
  subject: string
  received_at: string
  category: string
  risk: string
  summary: string
  offer: string | null
  suggested_reply: string
  body?: string
  review_reason?: string
}
