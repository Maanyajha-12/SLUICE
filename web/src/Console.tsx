import { flushSync } from 'react-dom'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Wallet, Upload, Activity } from 'lucide-react'
import { poseidon2 } from 'poseidon-lite'
import { lookup, confirmed, record, batch } from './ledger'
import example from './example.json'
// SIMULATED holders. All pre-generated proofs use the deployed key.
import demo from '../../contracts/sluice-verifier/tests/batch.json'
import './style.css'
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
  const [checking, busy] = useState(false)
  const [tree, load] = useState<{ leaves: string[]; root: string }>(),
    [verified, mark] = useState(-1)
  useEffect(() => {
    get('/tree.json')
      .then(load)
      .catch(() => set('Unable to load the tree.'))
  }, [])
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
      const tree = await get('/tree.json')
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
      load(tree)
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
      .then(([r, b]) => show(r && b ? 'Recorded · batch verified' : 'Record unavailable'))
      .catch(() => show('Testnet unavailable'))
  }, [])
  return (
    <section className="entry">
      <div>
        <h2>Recorded entries</h2>
        <p>{verified}</p>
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
function Costs({ rows }: { rows: Row[] }) {
  const [csv, set] = useState(''),
    [split, read] = useState<number[]>([])
  useEffect(() => {
    fetch('/isolation.csv')
      .then((r) => (r.ok ? r.text() : ''))
      .then((s) => {
        if (s.startsWith('batch_size,'))
          read(
            s
              .trim()
              .split('\n')
              .slice(1)
              .map((line) => Number(line.split(',')[4])),
          )
      })
      .catch(() => read([]))
    fetch('/results.csv')
      .then((r) => (r.ok ? r.text() : ''))
      .then(set)
      .catch(() => set(''))
  }, [])
  const points = csv.startsWith('batch_size,')
    ? csv
        .trim()
        .split('\n')
        .slice(1)
        .map((line) => {
          const r = line.split(',')
          return [r[1] === 'baseline' ? 0 : Number(r[0]), Number(r[5])]
        })
    : rows
        .filter((r) => r.status === 'valid' && r.size > 0 && Number.isFinite(r.fee_stroops))
        .map((r) => [r.size, r.fee_stroops / r.size])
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
        <p>
          {csv.startsWith('batch_size,')
            ? 'Testnet · Single-proof baseline and five trials per batch size'
            : 'Live testnet batches · awaiting benchmark CSV'}
        </p>
        {!sizes.length && <p>No settled batches yet.</p>}
        <Graph sizes={sizes} means={means} />
        {sizes[0] === 0 && (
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
    [wallet, account] = useState('')
  const [notice, say] = useState(''),
    [online, connected] = useState(false),
    [busy, lock] = useState(false)
  const [filter, choose] = useState('All statuses'),
    [lookupMsg, report] = useState('')
  useEffect(() => {
    let timer: number
    async function refresh() {
      try {
        const [p, b, s] = await Promise.all(['proofs', 'batches', 'stats'].map((x) => get('/v1/' + x)))
        show(p)
        list(b)
        statsSet(s)
        connected(true)
      } catch {
        connected(false)
      }
    }
    const stream = new EventSource('/v1/events')
    stream.onmessage = () => {
      clearTimeout(timer)
      timer = window.setTimeout(refresh, 100)
    }
    stream.onerror = () => connected(false)
    stream.onopen = refresh
    refresh()
    const interval = setInterval(refresh, 5000)
    return () => {
      clearInterval(interval)
      clearTimeout(timer)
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
        if (!response.ok) throw Error('Upload a membership proof in contract hex format.')
      }
      say(rows.length + ' queued for verification')
    } catch (e) {
      say(String(e))
    } finally {
      lock(false)
    }
  }
  async function connect() {
    try {
      account(await (await import('./wallet')).toggle(wallet))
      say('')
    } catch (e) {
      say(String(e))
    }
  }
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
          {online ? 'API connected' : 'Connecting to API…'}
        </span>
        <small>Stellar Testnet</small>
        <button onClick={connect}>
          <Wallet size={16} />
          {wallet ? short(wallet) : 'Connect wallet'}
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
        <b>Demo mode</b> <span>Single-app scope</span> Simulated holder data · Pre-generated Groth16 proofs · Live testnet transactions
      </div>
      {notice && (
        <p className="alert" role="status">
          {notice}
        </p>
      )}
      {!online && (
        <p className="alert">
          Waiting for the aggregator on port 8787. Retrying automatically.
          {stats.total_proofs != null && ' Showing the last available snapshot.'}
        </p>
      )}
      <main key={page}>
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
            {stats.unresolved_count > 0 && <p className="alert" role="status">Unresolved proofs · {stats.unresolved_count}</p>}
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
                  <code>{short(p.id)}</code> · {p.status === 'unresolved' && 'Unresolved · '}{p.error || p.status}
                  <br />
                  Batch {short(p.batch_id)}
                </p>
              ))}
            </section>
          </div>
        )}
        {page < 3 && (
          <section className="table">
            <div className="tablehead">
              <h2>{['Recent proofs', 'Batch history', 'Bisection steps'][page]}</h2>
              {page === 0 && (
                <select
                  aria-label="Filter proof status"
                  value={filter}
                  onChange={(e) => choose(e.target.value)}
                >
                  {['All statuses', 'queued', 'batching', 'submitted', 'valid', 'invalid', 'unresolved', 'error'].map(
                    (s) => (
                      <option key={s}>{s}</option>
                    ),
                  )}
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
                        <code title={r.id}>{short(r.id)}</code>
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
            {!rows.length && <p>{online ? 'No matching entries.' : 'Loading…'}</p>}
          </section>
        )}
        {page === 3 && <Costs rows={batches} />}
        {page === 4 && <Holder />}
        {page === 5 && (
          <>
            <Records />
            <Ledger rows={batches} />
          </>
        )}
      </main>
    </div>
  )
}
