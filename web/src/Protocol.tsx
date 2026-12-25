import { useState, useEffect, useRef } from 'react'
import { PixelCanvas } from './components/ui/pixel-perfect-hero'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type Row = {
  app_id?: string
  id: string
  status: string
  batch_id: string
  parent: string
  tx_hash: string
  size: number
  fee_stroops: number
  created_at: number
  error: string
}
export const short = (s: string) => (s ? s.slice(0, 8) + '…' + s.slice(-5) : '—')
export const pending = (p: Row) => ['submitted', 'batching', 'queued'].includes(p.status)
export function Figure({ value }: { value: string | number }) {
  return (
    <span className="figure">
      <span key={value}>{value}</span>
    </span>
  )
}
export function Grid() {
  const grid = useRef<HTMLDivElement>(null)
  const [ink, set] = useState<string[]>([])
  useEffect(() => {
    const media = matchMedia('(min-width: 760px) and (prefers-reduced-motion: no-preference)')
    function update() {
      set(
        media.matches && navigator.hardwareConcurrency > 4 && grid.current
          ? [getComputedStyle(grid.current).color]
          : [],
      )
    }
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return (
    <div ref={grid} className="pixel-grid" aria-hidden>
      {ink.length > 0 && <PixelCanvas colors={ink} gap={18} speed={16} />}
    </div>
  )
}
function useCompact() {
  const [compact, set] = useState(true)
  useEffect(() => {
    const media = matchMedia('(max-width: 720px), (prefers-reduced-motion: reduce)')
    function update() {
      set(media.matches || navigator.hardwareConcurrency <= 4)
    }
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return compact
}
function Beam({ d, flow = false, lit = false }: { d: string; flow?: boolean; lit?: boolean }) {
  return (
    <g className={lit ? 'lit' : ''}>
      <path d={d} className="wire" />
      {flow && <path d={d} pathLength="100" className="beam" />}
    </g>
  )
}
function Pager({ index, total, change }: { index: number; total: number; change: (n: number) => void }) {
  if (total < 2) return null
  return (
    <div className="pager">
      <button aria-label="Previous" onClick={() => change((index + total - 1) % total)}>
        <ChevronLeft />
      </button>
      {index + 1} / {total}
      <button aria-label="Next" onClick={() => change((index + 1) % total)}>
        <ChevronRight />
      </button>
    </div>
  )
}
export function Intake({ items }: { items: Row[] }) {
  const compact = useCompact(),
    limit = compact ? 10 : 20
  const [group, setGroup] = useState(0),
    [selected, pick] = useState('')
  const page = Math.min(group, Math.max(0, Math.ceil(items.length / limit) - 1))
  const visible = items.slice(page * limit, (page + 1) * limit)
  const current = visible.find((p) => p.id === selected) || visible[0]
  const nodes = visible.map((p, i) => {
    const angle = (2 * Math.PI * i) / limit - 0.33
    const r = i % 2 ? 1 : 0.77
    return { p, x: 340 + Math.cos(angle) * 295 * r, y: 247 + Math.sin(angle) * 215 * r }
  })
  return (
    <figure className="network blueprint">
      <div className="axis">BN254　/　GROTH16</div>
      <div className="drawing">
        <svg viewBox="0 0 680 494" aria-hidden>
          <g className="orbit">
            {[115, 155, 211].map((r) => (
              <circle key={r} cx="340" cy="247" r={r} />
            ))}
            <path d="M0 247H680M340 0V494M110 17L570 477M110 477L570 17" />
          </g>
          <circle className="ticks" cx="340" cy="247" r="188" />
          {nodes.map(({ p, x, y }) => (
            <Beam
              key={p.id}
              d={`M${x} ${y} Q${340 + (y - 247) * 0.4} ${247 - (x - 340) * 0.4} 340 247`}
              lit={current === p}
              flow={pending(p)}
            />
          ))}
          <g transform="translate(340 247)">
            <circle r="87" fill="var(--accent)" stroke="currentColor" />
            <g className="gyroscope">
              {Array.from({ length: 19 }, (_, i) => (
                <ellipse key={i} rx="83" ry="38" transform={'rotate(' + i * 9.47 + ')'} />
              ))}
            </g>
            <circle r="37" fill="currentColor" />
            <path
              d="M-17 -9l11 -9h24l-11 9zm0 13 11-9h24l-11 9zm0 13 11-9h24l-11 9z"
              fill="var(--paper)"
            />
          </g>
        </svg>
        {nodes.map(({ p, x, y }, i) => (
          <button
            key={p.id}
            className={'point ' + p.status}
            style={{ left: x / 6.8 + '%', top: y / 4.94 + '%' }}
            aria-pressed={current === p}
            aria-label={'Inspect ' + p.id + ' ' + p.status}
            onPointerEnter={() => pick(p.id)}
            onFocus={() => pick(p.id)}
            onClick={() => pick(p.id)}
          >
            <span>{String(page * limit + i + 1).padStart(2, '0')}</span>
          </button>
        ))}
      </div>
      <figcaption>
        <span>{current ? short(current.id) + ' / ' + current.status : 'No matching proofs'}</span>
        <Pager index={page} total={Math.ceil(items.length / limit)} change={setGroup} />
      </figcaption>
    </figure>
  )
}
export function Aggregation({
  active,
  online,
  batches,
  proofs,
}: {
  online: boolean
  active: Row[]
  batches: Row[]
  proofs: Row[]
}) {
  const [id, select] = useState('')
  const index = batches.findIndex((b) => b.id === id)
  const history = index >= 0 ? batches[index] : undefined
  const sources = history ? proofs.filter((p) => p.batch_id === id) : active.slice(0, 8)
  const count = history ? history.size : 8
  const [focus, inspect] = useState(0)
  const chosen = sources[focus] || sources[0]
  return (
    <section className="aggregate blueprint">
      <div>
        <h2>Active batch</h2>
        <strong>
          <Figure value={online ? active.length : '—'} />
        </strong>{' '}
        in progress
        <p>Target 8 proofs · Flush after 5 seconds</p>
        <select
          aria-label="Inspect batch"
          value={history?.id || ''}
          onChange={(e) => {
            select(e.target.value)
            inspect(0)
          }}
        >
          <option value="">{online ? 'Live queue' : 'Queue offline'}</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {short(b.id)} · {b.status}
            </option>
          ))}
        </select>
      </div>
      <figure>
        <div className="funnel" key={history?.id || 'live'}>
          <svg viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden>
            {Array.from({ length: count }, (_, i) => (
              <Beam
                key={i}
                d={`M40 ${((i + 0.5) * 400) / count} C350 ${((i + 0.5) * 400) / count} 300 200 590 200`}
                lit={!!sources[i] && chosen === sources[i]}
                flow={online && !!sources[i] && !history}
              />
            ))}
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse
                key={i}
                className="gate"
                cx={455 + i * 21}
                cy="200"
                rx={35 + i * 2}
                ry={154 - i * 12}
              />
            ))}
            <path className="wire" d="M590 200H740" />
            <rect x="684" y="144" width="112" height="112" fill="var(--accent)" stroke="currentColor" />
            <text x="740" y="215" textAnchor="middle">
              {history ? count : online ? sources.length : '—'}
            </text>
          </svg>
          {sources.map((p, i) => (
            <button
              key={p.id}
              className="point"
              aria-pressed={chosen === p}
              style={{ left: '5%', top: ((i + 0.5) * 100) / count + '%' }}
              aria-label={p.id + ' ' + p.status}
              onFocus={() => inspect(i)}
              onClick={() => inspect(i)}
              onPointerEnter={() => inspect(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <figcaption>
          {chosen ? short(chosen.id) + ' / ' + chosen.status : 'No linked proofs in recent intake'}
          <span>{history ? history.status : 'Queue → batch'}</span>
        </figcaption>
      </figure>
    </section>
  )
}
export function Isolation({ rows }: { rows: Row[] }) {
  const [n, change] = useState(0),
    [closed, toggle] = useState<string[]>([]),
    [id, pick] = useState('')
  const roots = rows.filter((r) => !rows.some((b) => b.id === r.parent))
  const root = roots[n] || roots[0]
  if (!root) return <p>No isolation branches in recent batches.</p>
  function belongs(row: Row): boolean {
    return row === root || rows.some((parent) => parent.id === row.parent && belongs(parent))
  }
  const selected = rows.find((r) => r.id === id && belongs(r)) || root
  function branch(b: Row): React.ReactNode {
    const kids = rows.filter((c) => c.parent === b.id)
    const open = !closed.includes(b.id)
    return (
      <li key={b.id}>
        <button
          aria-label={short(b.id) + ' ' + b.status}
          aria-expanded={kids.length ? open : undefined}
          className={b.status}
          aria-pressed={selected === b}
          onClick={() => {
            pick(b.id)
            if (kids.length) toggle(open ? [...closed, b.id] : closed.filter((k) => k !== b.id))
          }}
        >
          {b.size}{' '}
          {kids.length ? (open ? '−' : '+') : b.status === 'valid' ? '✓' : pending(b) ? '…' : '×'}
        </button>
        {open && !!kids.length && <ul>{kids.map(branch)}</ul>}
      </li>
    )
  }
  return (
    <figure className="binary blueprint">
      <figcaption>
        Batch {short(root.id)}
        <Pager
          index={roots.indexOf(root)}
          total={roots.length}
          change={(i) => {
            change(i)
            pick('')
          }}
        />
      </figcaption>
      <div className="scroll">
        <ul className="branches">{branch(root)}</ul>
      </div>
      <figcaption>
        {short(selected.id)} / {selected.status} / {selected.size} proof{selected.size === 1 ? '' : 's'}
        <span>± Expand or collapse</span>
      </figcaption>
    </figure>
  )
}
export function Merkle({
  leaves,
  root,
  verified,
}: {
  leaves: string[]
  root: string
  verified: number
}) {
  const [index, select] = useState(0)
  const block = Math.floor(index / 16)
  useEffect(() => {
    if (verified >= 0) select(verified)
  }, [verified])
  if (!root) return <p>Waiting for the local tree…</p>
  const levels = [1, 2, 4, 8, 16, 2, 4, 8, 16]
  const x = (level: number, j: number) => 50 + (900 * (j + 0.5)) / levels[level]
  return (
    <figure className="merkle blueprint">
      <figcaption>
        Poseidon / depth 08 <span>Root {short(root)}</span>
      </figcaption>
      <div className="tree-viewport">
        <div className="tree-map">
          <svg viewBox="0 0 1000 540" aria-hidden>
            {levels.map((count, d) =>
              Array.from({ length: count }, (_, j) => {
                const active = (index >> (8 - d)) % count === j
                const px = d === 5 ? block : Math.floor(j / 2)
                const y = d * 62 + 22
                return (
                  <g key={d + '-' + j}>
                    {d > 0 && (
                      <Beam
                        lit={active}
                        flow={active && verified === index}
                        d={`M${x(d - 1, px)} ${y - 62} L${x(d, j)} ${y}`}
                      />
                    )}
                    {d !== 4 && d !== 8 && (
                      <circle
                        cx={x(d, j)}
                        cy={y}
                        r={active ? 13 : 7}
                        fill={active ? 'var(--paper)' : 'currentColor'}
                        stroke="currentColor"
                      />
                    )}
                  </g>
                )
              }),
            )}
          </svg>
          {[4, 8].map((d) =>
            Array.from({ length: 16 }, (_, i) => {
              const k = d === 4 ? i * 16 : block * 16 + i
              return (
                <button
                  key={d + '-' + i}
                  aria-label={d === 4 ? 'Branch ' + i : 'Leaf ' + k}
                  className={'point ' + (k >= leaves.length ? 'empty' : '')}
                  style={{ left: x(d, i) / 10 + '%', top: (22 + 62 * d) / 5.4 + '%' }}
                  aria-pressed={d === 4 ? block === i : index === k}
                  onClick={() => select(k)}
                >
                  {d === 4 ? i : k}
                </button>
              )
            }),
          )}
        </div>
      </div>
      <figcaption>
        Leaf {index} / {leaves[index] ? short(leaves[index]) : 'Zero padding'}{' '}
        {verified === index && ' · verified'}
        <Pager index={index} total={256} change={select} />
      </figcaption>
    </figure>
  )
}
export function Graph({ sizes, means }: { sizes: number[]; means: number[] }) {
  const [size, select] = useState(-1)
  if (!sizes.length) return null
  const i = sizes.includes(size) ? sizes.indexOf(size) : sizes.length - 1
  return (
    <figure className="chart">
      <div>
        <strong>
          <Figure value={means[i].toLocaleString('en-US', { maximumFractionDigits: 1 })} />
        </strong>
        <span>
          stroops / proof
          <br />
          {sizes[i] ? sizes[i] + ' per batch' : 'Single baseline'}
        </span>
      </div>
      <div className="bars blueprint">
        {sizes.map((n, j) => (
          <button
            key={n}
            aria-label={
              (n ? n + ' proofs' : 'Single baseline') + ', ' + means[j].toFixed(1) + ' stroops per proof'
            }
            aria-pressed={i === j}
            onFocus={() => select(n)}
            onClick={() => select(n)}
            onPointerEnter={() => select(n)}
            style={{ height: (100 * means[j]) / (Math.max(...means) || 1) + '%' }}
          >
            <span>{n ? '×' + n : 'Single'}</span>
          </button>
        ))}
      </div>
    </figure>
  )
}
export function Ledger({ rows }: { rows: Row[] }) {
  const [q, search] = useState(''),
    [id, pick] = useState('')
  const visible = rows.filter(
    (b) => b.tx_hash && [b.tx_hash, b.id].some((key) => key.includes(q.trim().toLowerCase())),
  )
  const chosen = visible.find((b) => b.id === id) || visible[0]
  return (
    <section className="ledger">
      <h2>Batch transactions</h2>
      <input
        type="search"
        aria-label="Filter transactions"
        placeholder="Search transaction hash or batch ID"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {chosen ? (
        <div>
          <div className="scroll">
            {visible.map((b) => (
              <button key={b.id} aria-pressed={b === chosen} onClick={() => pick(b.id)}>
                {short(b.tx_hash)} <span>{b.status}</span>
              </button>
            ))}
          </div>
          <div>
            <small>Transaction / Stellar testnet</small>
            <code>{chosen.tx_hash}</code>
            <small>
              Batch / {chosen.size} proofs / {chosen.fee_stroops ?? '—'} stroops
            </small>
            <code>{chosen.id}</code>
            <a
              href={'https://stellar.expert/explorer/testnet/tx/' + chosen.tx_hash}
              target="_blank"
              rel="noreferrer"
            >
              Explore transaction ↗
            </a>
          </div>
        </div>
      ) : (
        <p>No matching transactions in recent batches.</p>
      )}
    </section>
  )
}
