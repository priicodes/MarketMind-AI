
import { useState } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts'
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

type RecordItem = {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

type StockData = {
  symbol: string
  latest_price: number
  change: number
  change_percent: number
  records: RecordItem[]
  source: string
}

function calculateSMA(records: RecordItem[], period: number) {
  return records.map((record, index) => {
    const slice = records.slice(
      Math.max(0, index - period + 1),
      index + 1
    )

    const average =
      slice.reduce((sum, item) => sum + item.close, 0) /
      slice.length

    return {
      ...record,
      sma: Number(average.toFixed(2)),
    }
  })
}

function calculateRSI(records: RecordItem[], period = 14) {
  if (records.length < 2) return null

  const changes = records.slice(1).map((item, i) =>
    item.close - records[i].close
  )

  const recent = changes.slice(-period)

  if (!recent.length) return null

  const gains = recent.filter(x => x > 0)
  const losses = recent.filter(x => x < 0).map(Math.abs)

  const avgGain =
    gains.reduce((a, b) => a + b, 0) / recent.length

  const avgLoss =
    losses.reduce((a, b) => a + b, 0) / recent.length

  if (avgLoss === 0) return 100
  if (avgGain === 0) return 0

  const rs = avgGain / avgLoss

  return Number((100 - 100 / (1 + rs)).toFixed(2))
}

export default function StockAnalysis() {
  const [symbol, setSymbol] = useState('RELIANCE')
  const [period, setPeriod] = useState('1y')
  const [data, setData] = useState<StockData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function searchStock() {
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

      setData(await response.json())
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to fetch stock data.'
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  const records = data?.records ?? []
  const chartData = calculateSMA(records, 20)
  const rsi = calculateRSI(records)

  const money = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2,
    }).format(value)

  return (
    <div style={{ display: 'grid', gap: 20 }}>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Stock Research & Analysis</h3>

        <p className="demo-note">
          Explore historical stock prices, trends and technical indicators.
        </p>

        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            marginTop: 20,
          }}
        >
          <input
            value={symbol}
            onChange={e =>
              setSymbol(e.target.value.toUpperCase())
            }
            placeholder="Enter symbol e.g. RELIANCE"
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
            <option value="5d">5 Days</option>
            <option value="1mo">1 Month</option>
            <option value="3mo">3 Months</option>
            <option value="6mo">6 Months</option>
            <option value="1y">1 Year</option>
            <option value="2y">2 Years</option>
            <option value="5y">5 Years</option>
          </select>

          <button
            className="action-button"
            onClick={searchStock}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Analyze Stock'}
          </button>
        </div>

        {error && (
          <p style={{ color: '#ff7185' }}>{error}</p>
        )}
      </section>

      {data && (
        <>
          <section className="stats-grid">
            <div className="market-card">
              <small>Latest historical price</small>
              <h2>{money(data.latest_price)}</h2>
            </div>

            <div className="market-card">
              <small>Price change</small>
              <h2>{money(data.change)}</h2>
            </div>

            <div className="market-card">
              <small>Change percentage</small>
              <h2
                className={
                  data.change_percent >= 0
                    ? 'positive'
                    : 'negative'
                }
              >
                {data.change_percent.toFixed(2)}%
              </h2>
            </div>

            <div className="market-card">
              <small>RSI (approx.)</small>
              <h2>{rsi ?? '—'}</h2>
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <h3>{data.symbol} Price History</h3>

            <p className="demo-note">{data.source}</p>

            <div style={{ width: '100%', height: 340 }}>
              <ResponsiveContainer>
                <LineChart data={chartData}>
                  <CartesianGrid
                    stroke="#263548"
                    strokeDasharray="4 4"
                  />

                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#93a4b8', fontSize: 10 }}
                  />

                  <YAxis
                    tick={{ fill: '#93a4b8' }}
                  />

                  <Tooltip />

                  <Line
                    dataKey="close"
                    name="Close"
                    stroke="#20c997"
                    dot={false}
                  />

                  <Line
                    dataKey="sma"
                    name="20-day SMA"
                    stroke="#f5bd4f"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <h3>Trading Volume</h3>

            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={records}>
                  <CartesianGrid
                    stroke="#263548"
                    strokeDasharray="4 4"
                  />

                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#93a4b8', fontSize: 10 }}
                  />

                  <YAxis
                    tick={{ fill: '#93a4b8' }}
                  />

                  <Tooltip />

                  <Bar
                    dataKey="volume"
                    fill="#5b9cff"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <h3>Historical OHLC Records</h3>

            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  textAlign: 'left',
                  borderCollapse: 'collapse',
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
                      'Volume',
                    ].map(x => (
                      <th key={x} style={{ padding: 12 }}>
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {[...records]
                    .reverse()
                    .slice(0, 30)
                    .map((r, i) => (
                      <tr
                        key={i}
                        style={{
                          borderTop: '1px solid #263548',
                        }}
                      >
                        {[
                          r.date.slice(0, 10),
                          money(r.open),
                          money(r.high),
                          money(r.low),
                          money(r.close),
                          money(r.volume),
                        ].map((x, j) => (
                          <td key={j} style={{ padding: 12 }}>
                            {x}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
