
import { useState } from 'react'
import { API_BASE } from '../services/api'

const API = API_BASE

const selectStyle: React.CSSProperties = {
  padding: '12px 16px',
  backgroundColor: '#172438',
  color: '#ffffff',
  border: '1px solid #52647d',
  borderRadius: '8px',
  minWidth: '120px',
  cursor: 'pointer',
  colorScheme: 'dark',
}

type Candle = {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

function detectPattern(c: Candle) {
  const body = Math.abs(c.close - c.open)
  const range = c.high - c.low
  const upper = c.high - Math.max(c.open, c.close)
  const lower = Math.min(c.open, c.close) - c.low

  if (range <= 0) return 'Invalid candle'
  if (body / range < 0.1) return 'Doji'
  if (lower > body * 2 && upper < body) return 'Hammer-like'
  if (upper > body * 2 && lower < body) return 'Shooting Star-like'
  if (c.close > c.open) return 'Bullish Candle'
  if (c.close < c.open) return 'Bearish Candle'

  return 'Neutral'
}

export default function CandlestickAnalyzer() {
  const [symbol, setSymbol] = useState('RELIANCE')
  const [period, setPeriod] = useState('3mo')
  const [candles, setCandles] = useState<Candle[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function analyze() {
    if (!symbol.trim()) {
      setError('Enter a stock symbol.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${API}/api/markets/stock/${encodeURIComponent(
          symbol.trim()
        )}?period=${period}&interval=1d`
      )

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(
          body.detail || `API error: ${response.status}`
        )
      }

      const result = await response.json()
      setCandles(result.records ?? [])
    } catch (e) {
      setCandles([])
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to load candle data.'
      )
    } finally {
      setLoading(false)
    }
  }

  const latest = candles[candles.length - 1]

  return (
    <div style={{ display: 'grid', gap: 20 }}>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Candlestick Pattern Analyzer</h3>

        <p className="demo-note">
          Analyze historical OHLC candles and identify basic candle shapes.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 20,
          }}
        >
          <input
            value={symbol}
            onChange={e =>
              setSymbol(e.target.value.toUpperCase())
            }
            placeholder="Stock symbol"
            style={{
              padding: 12,
              background: '#0b1422',
              color: 'white',
              border: '1px solid #34445b',
              borderRadius: 8,
            }}
          />

          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
            style={selectStyle}
          >
            <option value="1mo">1 Month</option>
            <option value="3mo">3 Months</option>
            <option value="6mo">6 Months</option>
            <option value="1y">1 Year</option>
          </select>

          <button
            className="action-button"
            onClick={analyze}
            disabled={loading}
          >
            {loading ? 'Analyzing...' : 'Analyze Candles'}
          </button>
        </div>

        {error && (
          <p style={{ color: '#ff7185' }}>{error}</p>
        )}
      </section>

      {candles.length > 0 && (
        <>
          <section className="stats-grid">
            <div className="market-card">
              <small>Total candles</small>
              <h2>{candles.length}</h2>
            </div>

            <div className="market-card">
              <small>Latest close</small>
              <h2>{latest?.close.toFixed(2)}</h2>
            </div>

            <div className="market-card">
              <small>Latest candle pattern</small>
              <h2>
                {latest ? detectPattern(latest) : '—'}
              </h2>
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <h3>{symbol} Candle Analysis</h3>

            <p className="demo-note">
              Each bar represents one daily OHLC candle.
              Green indicates a bullish close; red indicates
              a bearish close.
            </p>

            <div style={{ overflowX: 'auto' }}>
              <svg
                width={Math.max(850, candles.length * 22)}
                height="340"
                role="img"
                aria-label="Daily OHLC candlestick chart"
              >
                {(() => {
                  const visible = candles.slice(-60)

                  const max = Math.max(
                    ...visible.map(c => c.high)
                  )

                  const min = Math.min(
                    ...visible.map(c => c.low)
                  )

                  const span = max - min || 1

                  const y = (price: number) =>
                    25 + ((max - price) / span) * 270

                  return visible.map((c, i) => {
                    const x = i * 22 + 12
                    const bullish = c.close >= c.open

                    const color = bullish
                      ? '#20c997'
                      : '#ff7185'

                    const top = y(
                      Math.max(c.open, c.close)
                    )

                    const bottom = y(
                      Math.min(c.open, c.close)
                    )

                    return (
                      <g key={c.date}>
                        <line
                          x1={x + 5}
                          x2={x + 5}
                          y1={y(c.high)}
                          y2={y(c.low)}
                          stroke={color}
                          strokeWidth="2"
                        />

                        <rect
                          x={x}
                          y={top}
                          width="10"
                          height={Math.max(2, bottom - top)}
                          fill={color}
                        />
                      </g>
                    )
                  })
                })()}
              </svg>
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <h3>Detected Candle Patterns</h3>

            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  textAlign: 'left',
                }}
              >
                <thead>
                  <tr>
                    {[
                      'Date',
                      'Open',
                      'High',
                      'Low',
                      'Close',
                      'Pattern',
                    ].map(x => (
                      <th key={x} style={{ padding: 12 }}>
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {[...candles]
                    .reverse()
                    .slice(0, 30)
                    .map(c => (
                      <tr
                        key={c.date}
                        style={{
                          borderTop: '1px solid #263548',
                        }}
                      >
                        <td style={{ padding: 12 }}>
                          {c.date.slice(0, 10)}
                        </td>

                        <td style={{ padding: 12 }}>
                          {c.open.toFixed(2)}
                        </td>

                        <td style={{ padding: 12 }}>
                          {c.high.toFixed(2)}
                        </td>

                        <td style={{ padding: 12 }}>
                          {c.low.toFixed(2)}
                        </td>

                        <td style={{ padding: 12 }}>
                          {c.close.toFixed(2)}
                        </td>

                        <td style={{ padding: 12 }}>
                          {detectPattern(c)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <p className="demo-note">
              Pattern labels are based on individual candle
              shapes. They are educational signals, not
              trading recommendations.
            </p>
          </section>
        </>
      )}
    </div>
  )
}
