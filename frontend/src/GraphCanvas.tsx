import { useEffect, useRef, useState } from 'react'
import type { Message } from './types'
import type { SafetyTag } from './tags.mjs'

const categories = ['opportunity', 'suspicious', 'other']
const names: Record<string, string> = { opportunity: 'Opportunity', suspicious: 'Suspicious', other: 'Other' }
const clamp = (n: number) => Math.min(2.5, Math.max(0.35, n))
const cut = (s: string, n: number) => s.length > n ? s.slice(0, n - 1) + '…' : s
function graphPoint(svg: SVGSVGElement, x: number, y: number) {
  const matrix = svg.getScreenCTM()
  if (!matrix) return { x, y }
  const point = svg.createSVGPoint()
  point.x = x; point.y = y
  return point.matrixTransform(matrix.inverse())
}

export function GraphCanvas({ messages, tags, selected, onSelect }: {
  messages: Message[]; tags: Record<string, SafetyTag>; selected?: string; onSelect: (id: string) => void
}) {
  const [expanded, setExpanded] = useState<string[]>([])
  const [limits, setLimits] = useState<Record<string, number>>({})
  const [transform, setTransform] = useState({ x: 30, y: 10, scale: 1 })
  const [large, setLarge] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null)
  const toggle = (category: string) => setExpanded(old => old.includes(category) ? old.filter(c => c !== category) : [...old, category])
  const zoom = (factor: number) => setTransform(old => ({ ...old, scale: clamp(old.scale * factor) }))
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const { x: px, y: py } = graphPoint(svg, event.clientX, event.clientY)
      setTransform(old => {
        const scale = clamp(old.scale * Math.exp(-event.deltaY * 0.0015))
        const ratio = scale / old.scale
        return { scale, x: px - (px - old.x) * ratio, y: py - (py - old.y) * ratio }
      })
    }
    svg.addEventListener('wheel', wheel, { passive: false })
    return () => svg.removeEventListener('wheel', wheel)
  }, [])
  useEffect(() => {
    if (!large) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setLarge(false) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [large])
  let cursor = 25
  const groups = categories.map(category => {
    const all = messages.filter(m => m.category === category)
    const open = expanded.includes(category)
    const shown = open ? all.slice(0, limits[category] || 8) : []
    const y = cursor + 26
    cursor += Math.max(95, shown.length * 70 + (all.length > shown.length && open ? 50 : 0))
    return { category, all, open, shown, y }
  }).filter(g => g.all.length)
  const rootY = Math.max(70, (cursor + 25) / 2)
  const edge = (x: number, y: number, xx: number, yy: number) => `M ${x} ${y} C ${(x+xx)/2} ${y}, ${(x+xx)/2} ${yy}, ${xx} ${yy}`
  const activate = (e: React.KeyboardEvent<SVGGElement>, action: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action() }
  }
  return <section className={'canvas-card ' + (large ? 'canvas-full' : '')} aria-label="AI review graph">
    <div className="canvas-toolbar">
      <div><strong>AI review graph</strong><small>Drag to move · scroll to zoom · select a category to expand</small></div>
      <div className="canvas-controls">
        <button onClick={() => zoom(0.8)} aria-label="Zoom out">−</button>
        <span>{Math.round(transform.scale * 100)}%</span>
        <button onClick={() => zoom(1.25)} aria-label="Zoom in">+</button>
        <button onClick={() => {
          const scale = clamp(Math.min(1, 480 / (cursor + 25)))
          setTransform({ x: (950 - 940 * scale) / 2, y: (520 - (cursor + 25) * scale) / 2, scale })
        }}>Fit graph</button>
        <button onClick={() => setLarge(!large)}>{large ? 'Exit enlarge' : 'Enlarge'}</button>
      </div>
    </div>
    <svg ref={svgRef} className="space-canvas" viewBox="0 0 950 520"
      onPointerDown={e => {
        if (e.button !== 0) return
        const point = graphPoint(e.currentTarget, e.clientX, e.clientY)
        drag.current = { x: point.x, y: point.y, tx: transform.x, ty: transform.y }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => {
        if (!drag.current) return
        const point = graphPoint(e.currentTarget, e.clientX, e.clientY)
        const start = drag.current
        setTransform(old => ({ ...old, x: start.tx + point.x - start.x, y: start.ty + point.y - start.y }))
      }}
      onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
      <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.scale})`}>
        {groups.map(g => <path className="space-edge" key={'root'+g.category} d={edge(165,rootY,300,g.y)}/>)}
        {groups.flatMap(g => g.shown.map((m, i) => <g key={m.id}>
          <path className="space-edge" d={edge(470,g.y,555,g.y+i*70)}/>
          {tags[m.id] && <path className="space-edge human-edge" d={edge(780,g.y+i*70,810,g.y+i*70)}/>}
        </g>))}
        <g className="space-root" transform={`translate(15 ${rootY-27})`}><rect width="150" height="54" rx="20"/><text x="75" y="32" textAnchor="middle">AI review</text></g>
        {groups.map(g => <g key={g.category}>
          <g className={'space-node category-' + g.category} transform={`translate(300 ${g.y-23})`} role="button" tabIndex={0}
            aria-label={`${names[g.category]}, ${g.open ? 'collapse' : 'expand'}`} aria-expanded={g.open}
            onPointerDown={e => e.stopPropagation()} onClick={() => toggle(g.category)} onKeyDown={e => activate(e, () => toggle(g.category))}>
            <rect width="170" height="46" rx="16"/><text x="85" y="28" textAnchor="middle">{g.open ? '−' : '+'} {names[g.category]} · {g.all.length}</text>
          </g>
          {g.shown.map((m, i) => <g key={m.id}>
            <g className={'space-node email-node ' + (selected === m.id ? 'node-selected' : '')} transform={`translate(555 ${g.y+i*70-24})`}
              role="button" tabIndex={0} aria-label={'Review ' + m.subject}
              onPointerDown={e => e.stopPropagation()} onClick={() => onSelect(m.id)} onKeyDown={e => activate(e, () => onSelect(m.id))}>
              <rect width="225" height="48" rx="12"/><text x="12" y="20">{cut(m.sender, 24)}</text><text className="space-sub" x="12" y="37">{cut(m.subject, 28)}</text>
            </g>
            {tags[m.id] && <g className="space-human" transform={`translate(810 ${g.y+i*70-22})`}><rect width="110" height="44" rx="12"/><text x="55" y="17" textAnchor="middle" className="space-sub">Human tag</text><text x="55" y="34" textAnchor="middle">{tags[m.id] === 'suspicious' ? 'Suspicious' : 'Not suspicious'}</text></g>}
          </g>)}
          {g.open && g.shown.length < g.all.length && <g className="space-node" role="button" tabIndex={0}
            transform={`translate(555 ${g.y+g.shown.length*70-20})`}
            onPointerDown={e => e.stopPropagation()} onClick={() => setLimits(old => ({ ...old, [g.category]: (old[g.category] || 8) + 8 }))}
            onKeyDown={e => activate(e, () => setLimits(old => ({ ...old, [g.category]: (old[g.category] || 8) + 8 })))}>
            <rect width="170" height="38" rx="12"/><text x="85" y="24" textAnchor="middle">Show more ({g.all.length-g.shown.length})</text>
          </g>}
        </g>)}
      </g>
    </svg>
  </section>
}
