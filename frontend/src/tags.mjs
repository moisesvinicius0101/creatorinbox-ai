// Human safety tags are separate from the original model category.
export function applySafetyTag(message, tag) {
  if (tag === 'suspicious') return { ...message, category: 'suspicious' }
  if (tag === 'not-suspicious' && message.category === 'suspicious') return { ...message, category: 'other' }
  return message
}
