import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const STORAGE_KEY = 'decision-maker:options-v1'
const MAX_OPTIONS = 12
const MIN_OPTIONS_TO_SPIN = 2
const SPIN_DURATION_MS = 5400

const DEFAULT_OPTIONS = ['Pizza', 'Sushi', 'Burger', 'Tacos', 'Ramen', 'Salad']

const SEGMENT_COLORS = [
  '#4f52d9',
  '#7c5dc5',
  '#3a3d8a',
  '#6366f1',
  '#5d4cb8',
  '#8083f7',
  '#4347a3',
  '#a78bfa',
  '#5b4fc2',
  '#3f3795',
  '#6b6fee',
  '#4942a8',
]

const PRESETS = [
  { id: 'food', label: 'What to eat', icon: 'utensils', items: ['Pizza', 'Sushi', 'Burger', 'Tacos', 'Ramen', 'Salad'] },
  { id: 'yesno', label: 'Yes or No', icon: 'check', items: ['Yes', 'No'] },
  { id: 'movie', label: 'Movie night', icon: 'film', items: ['Comedy', 'Thriller', 'Sci-Fi', 'Drama', 'Action', 'Animation'] },
  { id: 'workout', label: 'Workout', icon: 'dumbbell', items: ['Run', 'Yoga', 'Strength', 'Cycling', 'Rest day'] },
]

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) }
}

function segmentPath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, startAngle)
  const end = polarToCartesian(cx, cy, r, endAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y} Z`
}

function truncate(text, max) {
  if (text.length <= max) return text
  return text.slice(0, max - 1).trimEnd() + '…'
}

function loadOptions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_OPTIONS
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.every((v) => typeof v === 'string')) {
      return parsed.slice(0, MAX_OPTIONS)
    }
    return DEFAULT_OPTIONS
  } catch {
    return DEFAULT_OPTIONS
  }
}

export default function App() {
  const [options, setOptions] = useState(loadOptions)
  const [draft, setDraft] = useState('')
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winnerIdx, setWinnerIdx] = useState(null)
  const spinTimer = useRef(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(options))
    } catch {}
  }, [options])

  useEffect(() => () => clearTimeout(spinTimer.current), [])

  const optionCount = options.length
  const canSpin = optionCount >= MIN_OPTIONS_TO_SPIN && !spinning

  const addOption = useCallback(() => {
    const value = draft.trim()
    if (!value) return
    if (options.length >= MAX_OPTIONS) return
    if (options.some((o) => o.toLowerCase() === value.toLowerCase())) {
      setDraft('')
      return
    }
    setOptions((prev) => [...prev, value.slice(0, 32)])
    setDraft('')
    setWinnerIdx(null)
  }, [draft, options])

  const removeOption = useCallback(
    (idx) => {
      if (spinning) return
      setOptions((prev) => prev.filter((_, i) => i !== idx))
      setWinnerIdx(null)
    },
    [spinning],
  )

  const clearAll = useCallback(() => {
    if (spinning) return
    setOptions([])
    setWinnerIdx(null)
  }, [spinning])

  const applyPreset = useCallback(
    (preset) => {
      if (spinning) return
      setOptions(preset.items.slice(0, MAX_OPTIONS))
      setWinnerIdx(null)
    },
    [spinning],
  )

  const spin = useCallback(() => {
    if (!canSpin) return
    setWinnerIdx(null)
    setSpinning(true)

    const total = options.length
    const segmentAngle = 360 / total
    const winIdx = Math.floor(Math.random() * total)
    const extraTurns = 5 + Math.floor(Math.random() * 3)

    const segmentCenter = winIdx * segmentAngle + segmentAngle / 2
    const targetMod = (360 - segmentCenter) % 360
    const baseRotation = Math.ceil(rotation / 360) * 360
    const finalRotation = baseRotation + extraTurns * 360 + targetMod

    setRotation(finalRotation)

    clearTimeout(spinTimer.current)
    spinTimer.current = setTimeout(() => {
      setSpinning(false)
      setWinnerIdx(winIdx)
    }, SPIN_DURATION_MS)
  }, [canSpin, options.length, rotation])

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        addOption()
      }
    },
    [addOption],
  )

  const wheelSegments = useMemo(() => {
    if (optionCount === 0) return []
    const segAngle = 360 / optionCount
    const cx = 200
    const cy = 200
    const r = 190
    return options.map((label, i) => {
      const startAngle = i * segAngle
      const endAngle = startAngle + segAngle
      const midAngle = startAngle + segAngle / 2
      const labelRadius = optionCount <= 2 ? r * 0.5 : r * 0.62
      const labelPos = polarToCartesian(cx, cy, labelRadius, midAngle)
      let textRotation = midAngle
      if (midAngle > 90 && midAngle < 270) textRotation = midAngle + 180
      const maxChars = optionCount <= 4 ? 18 : optionCount <= 8 ? 12 : 9
      return {
        idx: i,
        label,
        color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
        d: optionCount === 1
          ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`
          : segmentPath(cx, cy, r, startAngle, endAngle),
        labelPos,
        textRotation,
        displayLabel: truncate(label, maxChars),
      }
    })
  }, [options, optionCount])

  const winner = winnerIdx != null ? options[winnerIdx] : null

  return (
    <div className="app">
      <Header
        optionCount={optionCount}
        canClear={optionCount > 0 && !spinning}
        onClear={clearAll}
      />

      <main className="main">
        <section className="wheel-card" aria-label="Decision wheel">
          <div className="wheel-wrap">
            <PointerIcon />
            {optionCount === 0 ? (
              <div className="wheel-empty" role="status">
                <CircleIcon className="wheel-empty-icon" />
                <div className="wheel-empty-title">No options yet</div>
                <div className="wheel-empty-sub">
                  Add at least two choices on the right, then spin to decide.
                </div>
              </div>
            ) : (
              <svg
                className="wheel-svg"
                viewBox="0 0 400 400"
                aria-label={`Wheel with ${optionCount} ${optionCount === 1 ? 'option' : 'options'}`}
                role="img"
              >
                <g
                  className={`wheel-rotor${spinning ? ' spinning' : ''}`}
                  style={{ transform: `rotate(${rotation}deg)` }}
                >
                  {wheelSegments.map((s) => (
                    <g key={s.idx} className={`wheel-segment${!spinning && winnerIdx === s.idx ? ' winner' : ''}`}>
                      <path d={s.d} fill={s.color} />
                      <text
                        className="wheel-label"
                        x={s.labelPos.x}
                        y={s.labelPos.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${s.textRotation} ${s.labelPos.x} ${s.labelPos.y})`}
                      >
                        {s.displayLabel}
                      </text>
                    </g>
                  ))}
                  {optionCount > 1 &&
                    wheelSegments.map((s, i) => {
                      const angle = i * (360 / optionCount)
                      const start = polarToCartesian(200, 200, 0, angle)
                      const end = polarToCartesian(200, 200, 190, angle)
                      return (
                        <line
                          key={`div-${i}`}
                          className="wheel-divider"
                          x1={start.x}
                          y1={start.y}
                          x2={end.x}
                          y2={end.y}
                        />
                      )
                    })}
                </g>
                <circle cx="200" cy="200" r="28" className="wheel-hub" />
                <circle cx="200" cy="200" r="10" className="wheel-hub-inner" />
              </svg>
            )}
          </div>

          <div className="wheel-actions">
            <button
              type="button"
              className="btn-primary spin-btn"
              onClick={spin}
              disabled={!canSpin}
              aria-label="Spin the wheel"
            >
              {spinning ? (
                <>
                  <SpinnerIcon />
                  Spinning…
                </>
              ) : (
                <>
                  <SparkleIcon />
                  Spin the wheel
                </>
              )}
            </button>

            {winner ? (
              <div className="result-banner" role="status" aria-live="polite">
                <span className="result-label">Result</span>
                <span className="result-value">{winner}</span>
              </div>
            ) : (
              <span className="result-placeholder">
                {optionCount < MIN_OPTIONS_TO_SPIN
                  ? 'Add at least two options to spin.'
                  : spinning
                  ? 'Picking for you…'
                  : 'Spin to let chance decide.'}
              </span>
            )}
          </div>
        </section>

        <aside className="panel" aria-label="Options panel">
          <div className="panel-section">
            <div className="section-label">
              Add option
              <span className="count-pill">
                {optionCount} / {MAX_OPTIONS}
              </span>
            </div>
            <div className="add-row">
              <input
                type="text"
                className="opt-input"
                placeholder="e.g. Pizza"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={32}
                disabled={spinning || optionCount >= MAX_OPTIONS}
                aria-label="New option"
              />
              <button
                type="button"
                className="btn-add"
                onClick={addOption}
                disabled={!draft.trim() || spinning || optionCount >= MAX_OPTIONS}
                aria-label="Add option"
              >
                <PlusIcon />
                Add
              </button>
            </div>
            <div className="hint-row">
              <span>Press Enter to add quickly</span>
              {optionCount >= MAX_OPTIONS && <span>Max reached</span>}
            </div>
          </div>

          <div className="panel-section">
            <div className="section-label">Options</div>
            {optionCount === 0 ? (
              <div className="empty-list">No options. Add some or pick a preset below.</div>
            ) : (
              <div className="options-list">
                {options.map((opt, i) => (
                  <div
                    key={`${opt}-${i}`}
                    className={`option-row${winnerIdx === i ? ' winner' : ''}`}
                  >
                    <span
                      className="option-dot"
                      style={{ background: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                      aria-hidden="true"
                    />
                    <span className="option-text">{opt}</span>
                    <button
                      type="button"
                      className="btn-icon danger"
                      onClick={() => removeOption(i)}
                      disabled={spinning}
                      aria-label={`Remove ${opt}`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel-section">
            <div className="section-label">Quick presets</div>
            <div className="preset-grid">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="preset-chip"
                  onClick={() => applyPreset(p)}
                  disabled={spinning}
                  aria-label={`Use preset: ${p.label}`}
                >
                  <PresetIcon name={p.icon} />
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </main>

      <footer className="credit">
        Coded by{' '}
        <a
          href="https://instagram.com/berkindev"
          target="_blank"
          rel="noopener noreferrer"
          className="credit-link"
        >
          berkindev
        </a>
      </footer>
    </div>
  )
}

/* ─── Header ─────────────────────────────────────── */
function Header({ optionCount, canClear, onClear }) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-left">
          <span className="day-badge">Day 26</span>
          <div>
            <h1 className="header-title">Decision Maker</h1>
            <p className="header-sub">Spin the wheel and let chance choose.</p>
          </div>
        </div>
        <div className="header-right">
          <button
            type="button"
            className="btn-ghost"
            onClick={onClear}
            disabled={!canClear}
            aria-label="Clear all options"
          >
            <TrashIcon size={13} />
            Clear all
            {optionCount > 0 && <span style={{ opacity: 0.6 }}>({optionCount})</span>}
          </button>
        </div>
      </div>
    </header>
  )
}

/* ─── Icons (inline SVG, thin-line) ──────────────── */
function PointerIcon() {
  return (
    <svg
      className="wheel-pointer"
      width="34"
      height="44"
      viewBox="0 0 34 44"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M17 40 L4 14 A14 14 0 0 1 30 14 Z"
        fill="#fafafa"
        stroke="rgba(0,0,0,0.2)"
        strokeWidth="1"
      />
      <circle cx="17" cy="14" r="4" fill="#6366f1" />
    </svg>
  )
}

function SparkleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />
    </svg>
  )
}

function SpinnerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ animation: 'spin 0.9s linear infinite' }}>
      <path d="M12 3a9 9 0 1 0 9 9" />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function TrashIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  )
}

function CircleIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" strokeDasharray="3 4" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function PresetIcon({ name }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  if (name === 'utensils')
    return (
      <svg {...common}>
        <path d="M4 3v8a3 3 0 0 0 3 3v7M7 3v8M16 3c-2 0-3 2-3 5s1 5 3 5v7" />
      </svg>
    )
  if (name === 'check')
    return (
      <svg {...common}>
        <path d="M5 12l4 4 10-10" />
      </svg>
    )
  if (name === 'film')
    return (
      <svg {...common}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
      </svg>
    )
  if (name === 'dumbbell')
    return (
      <svg {...common}>
        <path d="M5 9v6M3 11v2M9 7v10M15 7v10M19 9v6M21 11v2M9 12h6" />
      </svg>
    )
  return null
}
