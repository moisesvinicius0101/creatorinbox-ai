import type { Message } from './types'
export type SafetyTag = 'suspicious' | 'not-suspicious'
export function applySafetyTag(message: Message, tag?: SafetyTag): Message
