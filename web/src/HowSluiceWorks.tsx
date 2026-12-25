import { ArrowDown } from 'lucide-react'
import './how-sluice-works.css'

// Visual reference: Alok's Stacked Deck Scroll Reveal (MIT).
// https://21st.dev/@aloksivastava1025/components/cue-stacked-deck-scroll-reveal
// The diagrams and native CSS sticky layout are original to SLUICE.
const steps = [
  ['01', 'Submit', 'Proofs enter the queue.'],
  ['02', 'Batch', 'One transaction verifies the set.'],
  ['03', 'Isolate', 'A bad proof is found and rejected alone.'],
] as const

function Queue() {
  return (
    <g transform="translate(240 180)">
      {Array.from({ length: 9 }, (_, index) => (
        <g key={index} transform={`translate(${(index - 4) * 29} ${(4 - index) * 10}) skewY(20)`}>
          <path d="M-72 -90H45L72 -63V90H-72Z" fill="var(--surface)" />
          <path d="M45 -90V-63H72M-56 -73H-21M-56 -62H-35M24 74H56" />
          <g transform="rotate(-34)">
            <path d="M-36 -20H36M-36 0H36M-36 20H36" stroke="var(--paper)" strokeWidth="12" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Batch() {
  return (
    <>
      {Array.from({ length: 13 }, (_, index) => {
        const y = index * 23 + 42
        return (
          <g key={index}>
            <path d={`M55 ${y}C206 ${y} 172 180 316 180`} />
            <circle cx="48" cy={y} r="7" fill="var(--paper)" />
          </g>
        )
      })}
      <path d="M354 80 441 130V230L354 280 267 230V130Z" fill="var(--surface)" />
      <path d="M354 80 441 130 354 180 267 130Z" fill="var(--paper)" />
      <path d="M354 180V280" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${361 + i * 9} ${176 - i * 5.2}v100`} />
      ))}
    </>
  )
}

function Isolate() {
  return (
    <>
      {[1, 2, 4, 8].map((count, level) =>
        Array.from({ length: count }, (_, i) => {
          const x = 30 + ((i + 0.5) * 420) / count
          const dx = 105 / count
          const rejected = level === 3 && i === 5
          return (
            <g key={count + '-' + i} transform={`translate(${x} ${45 + 90 * level})`}>
              {level < 3 && <path d={`M0 0V45M-${dx} 90V45H${dx}V90`} />}
              <circle r="19" fill={rejected ? 'var(--accent)' : 'var(--paper)'} />
              {rejected ? (
                <path d="M-7 -7 7 7M7 -7 -7 7" strokeWidth="4" />
              ) : (
                <circle r="4" fill="currentColor" />
              )}
            </g>
          )
        }),
      )}
    </>
  )
}

const diagrams = [Queue, Batch, Isolate]

export function HowSluiceWorks() {
  return (
    <section aria-labelledby="steps-title" className="proof-steps">
      <div className="steps-heading">
        <h2 id="steps-title">How Sluice works</h2>
        <a href="#proof-controls">Skip to controls <ArrowDown size={18} aria-hidden="true" /></a>
      </div>
      <ol>
        {steps.map(([number, title, copy], index) => {
          const Diagram = diagrams[index]
          return (
            <li key={title}>
              <div>
                <span aria-hidden="true">{number}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
              <svg viewBox="0 0 480 360" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <Diagram />
              </svg>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
