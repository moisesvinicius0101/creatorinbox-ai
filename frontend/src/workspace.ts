import demoMessages from './demo.json'
import type { SafetyTag } from './tags.mjs'

export type Workspace = {
  tags: Record<string, SafetyTag>
  drafts: Record<string, string>
  reviewed: Record<string, boolean>
  starred: Record<string, boolean>
  labels: Record<string, string[]>
  labelNames: string[]
  snoozed: Record<string, string>
  removed: string[]
  trashed: string[]
  erased: string[]
}
export const emptyWorkspace = (): Workspace => ({
  tags: {}, drafts: {}, reviewed: {}, starred: {}, labels: {}, labelNames: [],
  snoozed: {}, removed: [], trashed: [], erased: []
})
const key = 'creatorinbox-demo-workspace-v1'
const fixtureIds = new Set(demoMessages.map(m => m.id))
export function loadWorkspace(): Workspace {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}')
    const defaults = emptyWorkspace()
    for (const field of ['tags', 'drafts', 'reviewed', 'starred', 'labels', 'snoozed'] as const) {
      const record = value[field]
      if (record && typeof record === 'object' && !Array.isArray(record)) Object.assign(defaults[field], record)
    }
    for (const field of ['labelNames', 'removed', 'trashed', 'erased'] as const) {
      if (Array.isArray(value[field])) defaults[field] = value[field].filter((v: unknown) => typeof v === 'string')
    }
    return defaults
  } catch { return emptyWorkspace() }
}
export function saveWorkspace(workspace: Workspace) {
  // Persist only demo fixture metadata. Never persist newly submitted email bodies.
  const saved = emptyWorkspace()
  for (const field of ['tags', 'drafts', 'reviewed', 'starred', 'labels', 'snoozed'] as const) {
    Object.assign(saved[field], Object.fromEntries(Object.entries(workspace[field]).filter(([id]) => fixtureIds.has(id))))
  }
  saved.labelNames = workspace.labelNames
  for (const field of ['removed', 'trashed', 'erased'] as const) saved[field] = workspace[field].filter(id => fixtureIds.has(id))
  try { localStorage.setItem(key, JSON.stringify(saved)) } catch { /* Storage may be unavailable. */ }
}
export function eraseReview(workspace: Workspace, id: string): Workspace {
  const next = { ...workspace }
  for (const field of ['tags', 'drafts', 'reviewed', 'starred', 'labels', 'snoozed'] as const) {
    const record = { ...workspace[field] }
    delete record[id]
    Object.assign(next, { [field]: record })
  }
  next.removed = workspace.removed.filter(item => item !== id)
  next.erased = [...new Set([...workspace.erased, id])]
  return next
}
