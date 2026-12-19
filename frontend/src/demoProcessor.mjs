// Deterministic synthetic demo. No email or model service is contacted.
export function processDemo(email) {
  const text = (email.subject + ' ' + email.body).toLowerCase()
  const category = ['verify password', 'urgent verification'].some(word => text.includes(word))
    ? 'SPAM'
    : ['collaboration', 'partnership', 'campaign', 'offer'].some(word => text.includes(word))
      ? 'OPPORTUNITY' : 'OTHER'
  return {
    msg_id: email.msg_id,
    status: 'processed',
    classification: { category, confidence: 0.9 },
    extracted_offer: null,
    agent_response: {
      action: category === 'OPPORTUNITY' ? 'reply_drafted' : 'ignored',
      suggested_reply: category === 'OPPORTUNITY'
        ? 'Thank you for reaching out. Could you share the campaign brief, budget and timeline?' : ''
    }
  }
}
