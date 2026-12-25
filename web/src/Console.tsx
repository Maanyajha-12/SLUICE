import { flushSync } from 'react-dom'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Wallet, Upload, Activity } from 'lucide-react'
import { poseidon2 } from 'poseidon-lite'
import { lookup, confirmed, record, batch } from './ledger'
import example from './example.json'
// SIMULATED holders. All pre-generated proofs use the deployed key.
import demo from '../../contracts/sluice-verifier/tests/batch.json'
import './style.css'
import { HowSluiceWorks } from './HowSluiceWorks'
import { Brand } from './components/brand'

const pages = [
  'Proof intake',
  'Batch builder',
  'Failure isolation',
  'Cost per proof',
  'Holder check',
  'Registry',
]
import {
  type Row,
  short,
  pending,
  Figure,
  Intake,
  Isolation,
  Aggregation,
  Graph,
  Merkle,
  Ledger,
  Grid,
} from './Protocol'
function Title({ page }: { page: number }) {
  const words = pages[page].split(' ')
  return (
    <div className="mast">
      <small>
        0{page + 1}　/　
        {
          ['Proof network', 'Aggregation', 'Bisection', 'Fee analysis', 'Membership', 'Testnet ledger'][
            page
          ]
        }
      </small>
      <h1>
        {words.slice(0, -1).join(' ')} <em>{words.at(-1)}</em>
      </h1>
    </div>
  )
}
function Tx({ hash }: { hash: string }) {
  return hash ? (
    <a target="_blank" rel="noreferrer" href={'https://stellar.expert/explorer/testnet/tx/' + hash}>
      {short(hash)} <ArrowUpRight size={13} />
    </a>
  ) : (
    <>—</>
  )
}
function Status({ value }: { value: string }) {
  return <span className={'status ' + value}>{value}</span>
}
async function get(path: string) {
  const r = await fetch(path)
  if (!r.ok) throw Error('Could not load ' + path)
  return r.json()
}
function Holder() {
  const [key, setKey] = useState(''),
    [amount, setAmount] = useState(''),
    [msg, set] = useState('')
  const [treeFailed, failTree] = useState(false)
  const [checking, busy] = useState(false)
  const [tree, load] = useState<{ leaves: string[]; root: string }>(),
    [verified, mark] = useState(-1)
  useEffect(() => {
    get('/tree.json')
      .then((data) => {
        if (!Array.isArray(data.leaves) || !data.root) throw Error('Invalid tree')
        load(data)
      })
      .catch(() => failTree(true))
  }, [])
  if (treeFailed)
    return (
      <p className="alert" role="alert">
        Unable to load the holder tree. Reopen this view to retry.
      </p>
    )
  if (!tree)
    return (
      <p className="alert" role="status">
        Loading holder tree…
      </p>
    )
  if (!tree.leaves.length) return <p className="alert">No holder leaves available.</p>
  async function run() {
    try {
      busy(true)
      mark(-1)
      set('Checking…')
      if (
        !/^\d{1,77}$/.test(key) ||
        BigInt(key) >= 21888242871839275222246405745257275088548364400416034343698204186575808495617n ||
        !/^\d{1,20}$/.test(amount) ||
        BigInt(amount) >= 2n ** 64n
      )
        throw Error('Enter a field element and unsigned 64-bit balance.')
      if (!tree) return
      let leaf = poseidon2([BigInt(key), BigInt(amount)])
      let row: bigint[] = tree.leaves.map(BigInt)
      let i = row.indexOf(leaf)
      const position = i
      if (i < 0) throw Error('No matching leaf.')
      row = row.concat(Array(256 - row.length).fill(0n))
      while (row.length > 1) {
        const sibling = row[i ^ 1]
        leaf = poseidon2(i % 2 ? [sibling, leaf] : [leaf, sibling])
        row = Array.from({ length: row.length / 2 }, (_, j) => poseidon2(row.slice(2 * j, 2 * j + 2)))
        i >>= 1
      }
      const valid = leaf === BigInt(tree.root) && leaf === BigInt('0x' + demo.inputs[0][0])
      set(valid ? 'Inclusion verified' : 'Root mismatch')
      if (valid) mark(position)
    } catch (e) {
      set(String(e))
    } finally {
      busy(false)
    }
  }
  return (
    <section className="holder">
      <div>
        <h2>Check membership locally</h2>
        <p>
          Your key and balance stay in this browser. Select a branch to inspect its 16 leaves. Dashed
          squares mark zero padding.
        </p>
        <label>
          Leaf key
          <input
            disabled={checking}
            value={key}
            onChange={(e) => {
              setKey(e.target.value)
              set('')
              mark(-1)
            }}
          />
        </label>
        <label>
          Balance
          <input
            disabled={checking}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value)
              set('')
              mark(-1)
            }}
          />
        </label>
        <button
          disabled={checking}
          onClick={() => {
            setKey(example.leafKey)
            setAmount(example.balance)
            set('')
            mark(-1)
          }}
        >
          Use demo holder
        </button>{' '}
        <button className="primary" disabled={checking} onClick={run}>
          Check inclusion
        </button>
        <p role="status">{msg}</p>
      </div>
      {tree && <Merkle {...tree} verified={verified} />}
    </section>
  )
}
function Records() {
  const [id, setId] = useState(record),
    [msg, set] = useState(''),
    [verified, show] = useState('Checking testnet…')
  useEffect(() => {
    Promise.all([lookup(record), confirmed(batch)])
      .then(([r, b]) => show(r && b ? 'Recorded · batch verified' : 'No verified registry entry.'))
      .catch(() => show('Testnet unavailable'))
  }, [])
  return (
    <section className="entry">
      <div>
        <h2>Recorded entries</h2>
        <p role={verified === 'Testnet unavailable' ? 'alert' : 'status'}>{verified}</p>
        <code>{record}</code>
        <p>
          Batch {short(batch)} ·{' '}
          <Tx hash="de5e6184140b8f075b5f326178ee6cb07ef5daf8f70525c8bbe1e791657a400e" />
        </p>
        <div className="barcode" aria-hidden>
          {[...record].map((c, i) => (
            <i key={i} style={{ flex: parseInt(c, 16) + 1 }} />
          ))}
        </div>
      </div>
      <div>
        <label>
          Record digest
          <input
            value={id}
            onChange={(e) => {
              setId(e.target.value)
              set('')
            }}
          />
        </label>
        <button
          className="primary"
          onClick={async () => {
            set('Checking…')
            try {
              set((await lookup(id)) ? 'Recorded' : 'No matching record')
            } catch (e) {
              set(String(e))
            }
          }}
        >
          Look up digest
        </button>
        <p role="status">{msg}</p>
      </div>
    </section>
  )
}
type CsvState = { state: 'loading' | 'failed' | 'ready'; rows: string[][] }
function useCsv(path: string) {
  const [data, set] = useState<CsvState>({ state: 'loading', rows: [] })
  useEffect(() => {
    const controller = new AbortController()
    async function read() {
      const response = await fetch(path, { signal: controller.signal })
      if (!response.ok) throw Error('CSV unavailable')
      const text = (await response.text()).trim()
      const [header, ...lines] = text.split(/\r?\n/)
      const rows = lines.map((line) => line.split(','))
      if (
        (text && !header.startsWith('batch_size,')) ||
        rows.some(
          (r) =>
            r.length !== 7 ||
            ![0, 4, 5].every((i) => r[i].trim() && Number.isFinite(Number(r[i]))) ||
            Number(r[0]) <= 0,
        )
      )
        throw Error('Invalid CSV')
      set({ state: 'ready', rows })
    }
    read().catch(() => {
      if (!controller.signal.aborted) set({ state: 'failed', rows: [] })
    })
    return () => controller.abort()
  }, [path])
  return data
}
function Costs({ rows }: { rows: Row[] }) {
  const csv = useCsv('/results.csv')
  const isolation = useCsv('/isolation.csv')
  const split = isolation.rows.map((r) => Number(r[4]))
  const fallback = csv.state === 'failed' || (csv.state === 'ready' && !csv.rows.length)
  const points = fallback
    ? rows
        .filter((r) => r.status === 'valid' && r.size > 0 && Number.isFinite(r.fee_stroops))
        .map((r) => [r.size, r.fee_stroops / r.size])
    : csv.rows.map((r) => [r[1] === 'baseline' ? 0 : Number(r[0]), Number(r[5])])
  const sizes = Array.from(new Set(points.map((r) => r[0])))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)
  const means = sizes.map((n) => {
    const group = points.filter((r) => r[0] === n)
    return group.reduce((sum, r) => sum + r[1], 0) / group.length
  })
  return (
    <div className="costs">
      <section>
        <h2>Mean fee per proof</h2>
        {csv.state === 'loading' && <p role="status">Loading benchmark fees…</p>}
        {csv.state === 'failed' && <p role="alert">Benchmark CSV unavailable.</p>}
        {csv.state === 'ready' && (
          <p>
            {csv.rows.length
              ? 'Testnet benchmark · mean fee by batch size'
              : 'No benchmark rows available.'}
          </p>
        )}
        {fallback && (
          <p>{points.length ? 'Showing recent settled batches.' : 'No settled batch fees available.'}</p>
        )}
        <Graph sizes={sizes} means={means} />
        {sizes.length > 1 && sizes[0] === 0 && means[0] > 0 && (
          <>
            <p>
              At {sizes.at(-1)} proofs, the mean fee per proof was{' '}
              {((1 - means.at(-1)! / means[0]) * 100).toFixed(1)}% below the single-proof baseline.
            </p>
            <a href="/results.csv" download>
              Download transaction data ↓
            </a>
          </>
        )}
      </section>
      {isolation.state === 'loading' && (
        <p className="alert" role="status">
          Loading isolation fees…
        </p>
      )}
      {isolation.state === 'failed' && (
        <p className="alert" role="alert">
          Isolation CSV unavailable.
        </p>
      )}
      {isolation.state === 'ready' && !split.length && (
        <p className="alert">No isolation rows available.</p>
      )}
      {split.length > 0 && (
        <section>
          <h2>Isolation cost</h2>
          <p>
            One bad proof in a batch of 16 took {split.length} transactions and cost{' '}
            {split.reduce((a, b) => a + b).toLocaleString('en-US')} stroops in total.
          </p>
          <a href="/isolation.csv" download>
            Download isolation data ↓
          </a>
        </section>
      )}
    </div>
  )
}
export default function Console() {
  const [page, go] = useState(0),
    [proofs, show] = useState<Row[]>([]),
    [batches, list] = useState<Row[]>([])
  const [stats, statsSet] = useState<Record<string, number>>({}),
    [hasMultiplier, setHasMultiplier] = useState(false),
    [wallet, account] = useState(''),
    [walletBusy, setWalletBusy] = useState(false)
  const [notice, say] = useState(''),
    [apiState, setApiState] = useState<'loading' | 'ready' | 'failed'>('loading'),
    [busy, lock] = useState(false)
  const [filter, choose] = useState('All statuses'),
    [lookupMsg, report] = useState('')
  useEffect(() => {
    let timer: number
    let sequence = 0
    async function refresh() {
      const version = ++sequence
      try {
        const [p, b, s] = await Promise.all(['proofs', 'batches', 'stats'].map((x) => get('/v1/' + x)))
        if (version !== sequence) return
        if (!Array.isArray(p) || !Array.isArray(b) || !Number.isFinite(s?.total_proofs))
          throw Error('Invalid API snapshot')
        show(p)
        list(b)
        setHasMultiplier(s.app_ids?.includes('multiplier') ?? false)
        statsSet(s)
        setApiState('ready')
      } catch {
        if (version === sequence) setApiState('failed')
      }
    }
    const stream = new EventSource('/v1/events')
    stream.onmessage = () => {
      clearTimeout(timer)
      timer = window.setTimeout(refresh, 100)
    }
    stream.onerror = refresh
    stream.onopen = refresh
    refresh()
    const interval = setInterval(refresh, 5000)
    return () => {
      clearInterval(interval)
      clearTimeout(timer)
      sequence++
      stream.close()
    }
  }, [])
  async function send(n: number, tampered = false, file?: File) {
    lock(true)
    say('Submitting…')
    try {
      const rows = file
        ? [JSON.parse(await file.text())]
        : demo.proofs.slice(0, n).map((p, i) => ({
            app_id: 'membership',
            proof: tampered && i === 1 ? { ...p, c: demo.proofs[0].c } : p,
            public_inputs: demo.inputs[i],
          }))
      for (const row of rows) {
        const response = await fetch('/v1/proofs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(row),
        })
        if (!response.ok) throw Error('Check the app_id and contract hex proof format.')
      }
      say(rows.length + ' queued for verification')
    } catch (e) {
      say(String(e))
    } finally {
      lock(false)
    }
  }
  async function connect() {
    if (walletBusy) return
    setWalletBusy(true)
    try {
      account(await (await import('./wallet')).toggle(wallet))
      say('')
    } catch (e) {
      if ((e as { code?: number })?.code !== -1) say(String(e))
    } finally {
      setWalletBusy(false)
    }
  }
  const online = apiState === 'ready'
  const hasSnapshot = stats.total_proofs != null
  const active = proofs.filter(pending)
  const bad = proofs.filter((p) => ['invalid', 'unresolved', 'error'].includes(p.status))
  const rows =
    page === 0
      ? proofs.filter((p) => filter === 'All statuses' || p.status === filter)
      : page === 2
        ? batches.filter((b) => b.parent || b.status === 'invalid' || b.status === 'error')
        : batches
  function navigate(i: number) {
    const update = () => {
      go(i)
      say('')
      report('')
      window.scrollTo(0, 0)
    }
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => flushSync(update))
    } else update()
  }
  return (
    <div className={'studio scene' + page} data-offline={!online}>
      <header>
        <Brand />
        <span className="api">
          <Activity size={16} />
          {online ? 'API connected' : apiState === 'loading' ? 'Connecting to API…' : 'API unavailable'}
        </span>
        <small>Stellar Testnet</small>
        <button
          onClick={connect}
          disabled={walletBusy}
          title={wallet ? 'Disconnect wallet' : 'Choose a Stellar wallet'}
          aria-label={wallet ? 'Disconnect wallet ' + short(wallet) : undefined}
        >
          <Wallet size={16} />
          {wallet ? short(wallet) : 'Wallet not yet verified.'}
        </button>
      </header>
      <nav aria-label="Protocol">
        {pages.map((p, i) => (
          <button key={p} aria-current={page === i ? 'page' : undefined} onClick={() => navigate(i)}>
            <small>0{i + 1}</small>
            <span>{p}</span>
          </button>
        ))}
      </nav>
      <div className="disclosure">
        <b>Demo mode</b> <span>
          {online ? hasMultiplier ? 'Membership + multiplier test circuit, not an external integration' : 'Membership only' : 'Checking verifier groups'}
        </span> Simulated holder data · Pre-generated Groth16
        proofs · Live testnet transactions
      </div>
      {notice && (
        <p className="alert" role="status">
          {notice}
        </p>
      )}
      {!online && (
        <p className="alert" role={apiState === 'failed' ? 'alert' : 'status'}>
          {apiState === 'loading'
            ? 'Loading aggregator data for ' + pages[page] + '…'
            : 'Aggregator unavailable for ' + pages[page] + '. Retrying automatically.'}
          {!online && hasSnapshot && ' Showing the last available snapshot.'}
        </p>
      )}
      <main key={page}>
        {page < 3 && !hasSnapshot ? (
          <Title page={page} />
        ) : (
          <>
            {page === 0 ? (
              <>
                <div className="spread">
                  <div>
                    <Title page={0} />
                    <p>Submit a membership proof or run a sample batch on Stellar testnet.</p>
                    <div className="intake-tools">
                      <button disabled={busy || !online} onClick={() => send(8, true)}>
                        Test a bad proof
                      </button>
                      <button className="primary" disabled={busy || !online} onClick={() => send(8)}>
                        Submit 8 proofs
                      </button>
                      <label className="upload">
                        <Upload size={16} />
                        Upload JSON
                        <input
                          disabled={busy || !online}
                          type="file"
                          accept=".json"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) send(1, false, f)
                            e.target.value = ''
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <Intake items={rows} />
                </div>
                {stats.unresolved_count > 0 && (
                  <p className="alert" role="status">
                    Unresolved proofs · {stats.unresolved_count}
                  </p>
                )}
                <div className="stats">
                  <Grid />
                  {[
                    ['Total proofs', 'total_proofs'],
                    ['Verified', 'valid_count'],
                    ['Invalid', 'invalid_count'],
                    ['Batches sent', 'batches_submitted'],
                  ].map(([label, key]) => (
                    <div key={key}>
                      <span>{label}</span>
                      <strong>
                        <Figure value={stats[key] ?? '—'} />
                      </strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <Title page={page} />
            )}
            {page === 1 && (
              <>
                <Aggregation online={online} active={active} batches={batches} proofs={proofs} />
                {lookupMsg && (
                  <p className="alert" role="status">
                    {lookupMsg}
                  </p>
                )}
              </>
            )}
            {page === 2 && (
              <div className="isolate">
                <Isolation rows={rows} />
                <section>
                  <h2>Isolated proofs</h2>
                  {online && !bad.length && (
                    <p>No rejected proofs in recent intake. Use “Test a bad proof” to run isolation.</p>
                  )}
                  {bad.map((p) => (
                    <p key={p.id}>
                      <code>{short(p.id)}</code> · {p.status === 'unresolved' && 'Unresolved · '}
                      {p.error || p.status}
                      <br />
                      Batch {short(p.batch_id)}
                    </p>
                  ))}
                </section>
              </div>
            )}
            {page === 0 && <HowSluiceWorks />}
            {page < 3 && (
              <section className="table">
                <div className="tablehead">
                  <h2>{['Recent proofs', 'Batch history', 'Bisection steps'][page]}</h2>
                  {page === 0 && (
                    <select
                      id="proof-controls"
                      aria-label="Filter proof status"
                      value={filter}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {[
                        'All statuses',
                        'queued',
                        'batching',
                        'submitted',
                        'valid',
                        'invalid',
                        'unresolved',
                        'error',
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {(page === 0
                          ? ['Proof ID', 'Status', 'Batch ID', 'Received', 'Transaction']
                          : [
                              'Batch ID',
                              'Status',
                              'Proofs',
                              page === 1 ? 'Fee (stroops)' : 'Parent',
                              'Transaction',
                            ]
                        ).map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td>
                            {page === 0 && r.app_id === 'multiplier' && 'Multiplier · '}<code title={r.id}>{short(r.id)}</code>
                          </td>
                          <td>
                            <Status value={r.status} />
                          </td>
                          {page === 0 ? (
                            <>
                              <td>
                                <code>{short(r.batch_id)}</code>
                              </td>
                              <td>{new Date(r.created_at).toLocaleTimeString()}</td>
                              <td>
                                <Tx hash={batches.find((b) => b.id === r.batch_id)?.tx_hash || ''} />
                              </td>
                            </>
                          ) : (
                            <>
                              <td>{r.size}</td>
                              <td>{page === 1 ? (r.fee_stroops ?? '—') : short(r.parent)}</td>
                              <td>
                                <Tx hash={r.tx_hash} />{' '}
                                {page === 1 && r.status === 'valid' && (
                                  <button
                                    className="check"
                                    aria-label="Check batch"
                                    onClick={() => {
                                      report('Checking…')
                                      confirmed(r.id)
                                        .then((v) =>
                                          report(
                                            short(r.id) + (v ? ' verified on testnet' : ' not recorded'),
                                          ),
                                        )
                                        .catch((e) => report(String(e)))
                                    }}
                                  >
                                    <Check size={14} />
                                  </button>
                                )}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!rows.length && (
                  <p>{['No matching proofs.', 'No batches yet.', 'No bisection steps yet.'][page]}</p>
                )}
              </section>
            )}
            {page === 3 && <Costs rows={batches} />}
            {page === 4 && <Holder />}
            {page === 5 && (
              <>
                <Records />
                {hasSnapshot && <Ledger rows={batches} />}
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
