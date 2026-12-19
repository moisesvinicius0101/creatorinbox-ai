import { useRef, useState, useEffect } from 'react'
export function SearchExpand({ query, onChange, onOpen }: { query: string; onChange: (q: string) => void; onOpen: () => void }) {
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) input.current?.focus() }, [open])
  return <div className={'search-expand ' + (open ? 'search-open' : '')}>
    <button className="search-icon" aria-label={open ? 'Close search' : 'Expand search'} aria-expanded={open} onClick={() => {
      if (open) { setOpen(false); onChange('') } else { setOpen(true); onOpen() }
    }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
    </button>
    <div className="search-field" inert={!open}>
      <input ref={input} aria-label="Search inbox" placeholder="Search sender or subject…" value={query} onChange={e => onChange(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); onChange('') } }}/>
    </div>
  </div>
}
