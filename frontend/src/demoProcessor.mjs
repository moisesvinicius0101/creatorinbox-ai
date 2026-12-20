// Deterministic synthetic demo. No email or model service is contacted.
export function processDemo(email) {
  const text = (email.subject + ' ' + email.body).toLowerCase()
  const partnership = /collaborat|partnership|\bsponsor(?:ship|ing)?\b|work with you|(?:offer|budget|pay).{0,60}(?:\$\s?\d|usd\s?\d).{0,100}(?:video|post|reel|content)/i.test(text)
  const category = /verify password|urgent verification|click here|wire transfer|enter your password/i.test(text)
    ? 'SPAM' : partnership ? 'OPPORTUNITY' : 'OTHER'
  const review_reason = category === 'SPAM' ? 'Local rules detected a possible scam signal.'
    : category === 'OPPORTUNITY' ? 'Local rules found a creator partnership or paid-content request.'
      : 'Local rules found no creator partnership request.'
  return {
    msg_id: email.msg_id,
    status: 'processed',
    review_reason,
    classification: { category, confidence: 0.9 },
    extracted_offer: null,
    agent_response: {
      action: category === 'OPPORTUNITY' ? 'reply_drafted' : 'ignored',
      suggested_reply: category === 'OPPORTUNITY'
        ? 'Thank you for reaching out. Could you share the campaign brief, budget and timeline?' : ''
    }
  }
}
