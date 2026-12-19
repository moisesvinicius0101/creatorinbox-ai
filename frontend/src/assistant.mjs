// Answers are grounded in the current session's synthetic inbox.
export function answerInbox(question, messages, selectedId) {
  const q = question.toLowerCase().trim()
  if (!q) return 'Ask me about opportunities, suspicious emails, or the selected message.'
  const selected = messages.find(m => m.id === selectedId)
  if (/\b(reply|draft|response)\b/.test(q) && selected) {
    return selected.suggested_reply ? `Suggested reply for ${selected.subject}:\n${selected.suggested_reply}` : `There is no suggested reply for ${selected.subject}.`
  }
  if (/\b(this|selected|current)\b/.test(q) && selected) {
    return `${selected.subject} from ${selected.sender} is marked ${selected.category}. ${selected.summary}${selected.offer ? ' Offer: ' + selected.offer : ''}`
  }
  const categories = [
    ['suspicious', /\b(spam|suspicious|scam|risk|unsafe)\b/],
    ['opportunity', /\b(opportunit\w*|brand|deal|collaboration|offer)\b/],
    ['other', /\b(other|newsletter|irrelevant)\b/]
  ]
  const category = categories.find(([, pattern]) => pattern.test(q))
  if (category) {
    const matches = messages.filter(m => m.category === category[0])
    if (/\b(how many|count|number of|total)\b/.test(q)) return `${matches.length} ${category[0]} message(s) in this session.`
    return matches.length
      ? `Found ${matches.length} ${category[0]} message(s):\n` + matches.map(m => `• ${m.subject} — ${m.sender}. ${m.summary}`).join('\n')
      : `There are no ${category[0]} messages in this session.`
  }
  if (/\b(count|many|total|overview|summary|summarize)\b/.test(q)) {
    return `${messages.length} messages: ` + categories.map(([c]) => `${messages.filter(m => m.category === c).length} ${c}`).join(', ') + '.'
  }
  const matches = messages.filter(m => [m.sender, m.subject].some(v => v.toLowerCase().split(/\W+/).some(w => w.length > 3 && q.includes(w))))
  if (matches.length) return matches.map(m => `• ${m.subject} — ${m.summary}`).join('\n')
  return 'I could not find an answer in this inbox. Try asking about opportunities, suspicious emails, or the selected message.'
}
