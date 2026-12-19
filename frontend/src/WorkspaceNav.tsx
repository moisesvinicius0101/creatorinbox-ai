export type Page = 'overview' | 'inbox' | 'graph' | 'settings'
const items: { page: Page; label: string; path: string }[] = [
  { page: 'overview', label: 'Overview', path: 'M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z' },
  { page: 'inbox', label: 'Inbox', path: 'M3 5h18v14H3z M3 7l9 7 9-7' },
  { page: 'graph', label: 'Mind map', path: 'M5 12l7-7 7 7-7 7z M5 12h14' },
  { page: 'settings', label: 'Settings', path: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2' }
]
export function WorkspaceNav({ page, navigate }: { page: Page; navigate: (p: Page) => void }) {
  return <nav className="glass-nav" aria-label="Workspace navigation">
    {items.map(item => <button key={item.page} className={page === item.page ? 'nav-current' : ''} aria-current={page === item.page ? 'page' : undefined} onClick={() => navigate(item.page)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.path}/></svg><span>{item.label}</span>
    </button>)}
  </nav>
}
