
import { useEffect, useState } from 'react'
import './App.css'
import { API_BASE } from './services/api'

import NewsIntelligence from './pages/NewsIntelligence'
import CompanyComparison from './pages/CompanyComparison'
import RiskAnalytics from './pages/RiskAnalytics'
import CommoditiesForex from './pages/CommoditiesForex'
import ImportExport from './pages/ImportExport'
import SectorAnalysis from './pages/SectorAnalysis'
import ResearchSignals from './pages/ResearchSignals'
import StockAnalysis from './pages/StockAnalysis'
import CandlestickAnalyzer from './pages/CandlestickAnalyzer'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

const API = API_BASE

const navigation = [
  { name: 'Global Overview', icon: '◈' },
  { name: 'National Dashboard', icon: '▦' },
  { name: 'International Dashboard', icon: '◎' },
  { name: 'News & NLP Intelligence', icon: '◉' },
  { name: 'Stock Analysis', icon: '⌕' },
  { name: 'Candlestick Analyzer', icon: '▥' },
  { name: 'Company Comparison', icon: '⇄' },
  { name: 'Risk Analytics', icon: '◌' },
  { name: 'Commodities & Forex', icon: '◆' },
  { name: 'Import-Export Intelligence', icon: '⇅' },
  { name: 'Sector Analysis', icon: '▤' },
  { name: 'AI Research Signals', icon: '✧' },
]

type Quote = {
  symbol: string
  name: string
  price: number
  change: number
  change_percent: number
  volume?: number
  latest_date?: string
}

type Index = {
  symbol: string
  name: string
  price?: number
  change?: number
  change_percent?: number
  latest_date?: string
  status: string
  message?: string
}

type RecordItem = {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

type DashboardData = {
  market: string
  source: string
  data_status: string
  period: string
  indices: Index[]
  index_history: Record<string, RecordItem[]>
  stocks: Quote[]
  top_gainers: Quote[]
  top_losers: Quote[]
  watchlist_count: number
  watchlist_note: string
  exchanges?: string[]
  regions?: string[]
}

const format = (value?: number | null) =>
  value == null || !Number.isFinite(Number(value))
    ? '—'
    : new Intl.NumberFormat('en-IN', {
        maximumFractionDigits: 2,
      }).format(value)

const selectStyle = {
  padding: 12,
  borderRadius: 8,
  border: '1px solid #34445b',
  background: '#0b1422',
  color: '#f2f5fb',
}

function Stat({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="market-card">
      <small>{label}</small>
      <h2 style={{ fontSize: 22 }}>{value}</h2>
    </div>
  )
}

function DataTable({
  headings,
  rows,
}: {
  headings: string[]
  rows: string[][]
}) {
  return (
    <div style={{ overflowX: 'auto', marginTop: 18 }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          textAlign: 'left',
        }}
      >
        <thead>
          <tr>
            {headings.map(h => (
              <th key={h} style={{ padding: 12 }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.length ? (
            rows.map((row, i) => (
              <tr
                key={i}
                style={{ borderTop: '1px solid #263548' }}
              >
                {row.map((cell, j) => (
                  <td key={j} style={{ padding: 12 }}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={headings.length}
                style={{ padding: 16 }}
              >
                No records available.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function PerformanceChart({
  history,
  indices,
}: {
  history: Record<string, RecordItem[]>
  indices: Index[]
}) {
  const dates = new Map<
    string,
    Record<string, string | number>
  >()

  const lines: { key: string; name: string }[] = []

  indices.forEach(index => {
    const records = [...(history[index.symbol] ?? [])]
      .filter(
        r =>
          r.date &&
          Number.isFinite(Number(r.close)),
      )
      .sort((a, b) => a.date.localeCompare(b.date))

    const base = Number(records[0]?.close)

    if (records.length < 2 || !base) return

    lines.push({
      key: index.symbol,
      name: index.name,
    })

    records.forEach(record => {
      const date = record.date.slice(0, 10)
      const point = dates.get(date) ?? { date }

      point[index.symbol] = Number(
        ((record.close / base) * 100).toFixed(2),
      )

      dates.set(date, point)
    })
  })

  const data = [...dates.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  )

  if (!data.length || !lines.length) {
    return (
      <p className="demo-note">
        No comparable index history is available.
      </p>
    )
  }

  return (
    <div style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid
            stroke="#263548"
            strokeDasharray="4 4"
          />

          <XAxis
            dataKey="date"
            tick={{ fill: '#93a4b8', fontSize: 10 }}
          />

          <YAxis
            tick={{ fill: '#93a4b8', fontSize: 10 }}
          />

          <Tooltip />
          <Legend />

          {lines.map((line, i) => (
            <Line
              key={line.key}
              dataKey={line.key}
              name={line.name}
              stroke={[
                '#20c997',
                '#5b9cff',
                '#f5bd4f',
                '#b68cff',
                '#ff7185',
              ][i % 5]}
              dot={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function MoverChart({
  items,
  color,
}: {
  items: Quote[]
  color: string
}) {
  if (!items.length) {
    return (
      <p className="demo-note">
        No mover data available.
      </p>
    )
  }

  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer>
        <BarChart
          data={items.map(x => ({
            name: x.symbol,
            change: x.change_percent,
          }))}
          layout="vertical"
        >
          <CartesianGrid
            stroke="#263548"
            strokeDasharray="4 4"
          />

          <XAxis
            type="number"
            tick={{ fill: '#93a4b8' }}
          />

          <YAxis
            type="category"
            dataKey="name"
            width={90}
            tick={{ fill: '#c6d2e0' }}
          />

          <Tooltip />

          <Bar dataKey="change" fill={color} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function MarketDashboard({
  title,
  data,
  loading,
  error,
  period,
  setPeriod,
  refresh,
}: {
  title: string
  data: DashboardData | null
  loading: boolean
  error: string
  period: string
  setPeriod: (v: string) => void
  refresh: () => void
}) {
  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <section
        className="panel"
        style={{ padding: 24 }}
      >
        <div className="panel-heading">
          <div>
            <h3>{title}</h3>
            <p>
              Index performance, market movements
              and company watchlist
            </p>
          </div>

          <span className="panel-tag">
            MARKET INTELLIGENCE
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 20,
          }}
        >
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
            onClick={refresh}
            disabled={loading}
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>

        {error && (
          <p role="alert" style={{ color: '#ff7185' }}>
            {error}
          </p>
        )}

        {loading && (
          <p className="demo-note">
            Loading market information…
          </p>
        )}

        {data && (
          <>
            <div
              className="stats-grid"
              style={{ marginTop: 24 }}
            >
              <Stat
                label="Indices"
                value={String(data.indices.length)}
              />

              <Stat
                label="Companies tracked"
                value={String(data.stocks.length)}
              />

              <Stat
                label="Watchlist count"
                value={String(data.watchlist_count)}
              />

              <Stat
                label="Data status"
                value={data.data_status}
              />
            </div>

            <div
              className="market-grid"
              style={{ marginTop: 24 }}
            >
              {data.indices.map(index => (
                <div
                  className="market-card"
                  key={index.symbol}
                >
                  <div className="card-top">
                    <span>{index.name}</span>

                    <span className="region-tag">
                      {index.status === 'historical'
                        ? 'AVAILABLE'
                        : 'UNAVAILABLE'}
                    </span>
                  </div>

                  <h2>
                    {index.status === 'historical'
                      ? format(index.price)
                      : '—'}
                  </h2>

                  <span
                    className={
                      (index.change_percent ?? 0) >= 0
                        ? 'positive'
                        : 'negative'
                    }
                  >
                    {format(index.change_percent)}%
                  </span>

                  <p className="demo-note">
                    {index.latest_date ??
                      index.message ??
                      index.symbol}
                  </p>
                </div>
              ))}
            </div>

            <p className="demo-note">
              Source: {data.source} · Period: {data.period}
            </p>
          </>
        )}
      </section>

      {data && (
        <>
          <section
            className="panel"
            style={{ padding: 24 }}
          >
            <h3>Index Performance</h3>

            <p className="demo-note">
              Indices rebased to 100 at the start
              of the selected period.
            </p>

            <PerformanceChart
              history={data.index_history ?? {}}
              indices={data.indices}
            />
          </section>

          <section className="content-grid">
            <div
              className="panel"
              style={{ padding: 24 }}
            >
              <h3>Top Gainers</h3>

              <MoverChart
                items={data.top_gainers ?? []}
                color="#20c997"
              />

              <DataTable
                headings={[
                  'Company',
                  'Symbol',
                  'Price',
                  'Change %',
                ]}
                rows={(data.top_gainers ?? []).map(x => [
                  x.name,
                  x.symbol,
                  format(x.price),
                  `${format(x.change_percent)}%`,
                ])}
              />
            </div>

            <div
              className="panel"
              style={{ padding: 24 }}
            >
              <h3>Top Losers</h3>

              <MoverChart
                items={data.top_losers ?? []}
                color="#ff7185"
              />

              <DataTable
                headings={[
                  'Company',
                  'Symbol',
                  'Price',
                  'Change %',
                ]}
                rows={(data.top_losers ?? []).map(x => [
                  x.name,
                  x.symbol,
                  format(x.price),
                  `${format(x.change_percent)}%`,
                ])}
              />
            </div>
          </section>

          <section
            className="panel"
            style={{ padding: 24 }}
          >
            <h3>Company Watchlist</h3>

            <DataTable
              headings={[
                'Company',
                'Symbol',
                'Price',
                'Change',
                'Change %',
                'Date',
              ]}
              rows={(data.stocks ?? []).map(x => [
                x.name,
                x.symbol,
                format(x.price),
                format(x.change),
                `${format(x.change_percent)}%`,
                x.latest_date ?? '—',
              ])}
            />

            <p className="demo-note">
              {data.watchlist_note}
            </p>
          </section>
        </>
      )}
    </div>
  )
}

function GlobalOverview({
  national,
  international,
  loading,
  refresh,
}: {
  national: DashboardData | null
  international: DashboardData | null
  loading: boolean
  refresh: () => void
}) {
  const indices = [
    ...(national?.indices ?? []),
    ...(international?.indices ?? []),
  ]

  const stocks = [
    ...(national?.stocks ?? []),
    ...(international?.stocks ?? []),
  ]

  const history = {
    ...(national?.index_history ?? {}),
    ...(international?.index_history ?? {}),
  }

  const advancing = stocks.filter(
    x => x.change_percent > 0,
  ).length

  const declining = stocks.filter(
    x => x.change_percent < 0,
  ).length

  const unchanged = stocks.filter(
    x => x.change_percent === 0,
  ).length

  const gainers = [
    ...(national?.top_gainers ?? []),
    ...(international?.top_gainers ?? []),
  ]
    .sort((a, b) => b.change_percent - a.change_percent)
    .slice(0, 8)

  const losers = [
    ...(national?.top_losers ?? []),
    ...(international?.top_losers ?? []),
  ]
    .sort((a, b) => a.change_percent - b.change_percent)
    .slice(0, 8)

  const breadth = [
    {
      name: 'Advancing',
      value: advancing,
      color: '#20c997',
    },
    {
      name: 'Declining',
      value: declining,
      color: '#ff7185',
    },
    {
      name: 'Unchanged',
      value: unchanged,
      color: '#f5bd4f',
    },
  ].filter(x => x.value > 0)

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <section className="welcome-row">
        <div>
          <h2>Global Financial Intelligence</h2>
          <p>
            Monitor Indian and international markets
            from one dashboard.
          </p>
        </div>

        <button
          className="action-button"
          onClick={refresh}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : '↻ Refresh Markets'}
        </button>
      </section>

      <section className="stats-grid">
        <Stat
          label="Available indices"
          value={String(
            indices.filter(
              x => x.status === 'historical',
            ).length,
          )}
        />

        <Stat
          label="Positive indices"
          value={String(
            indices.filter(
              x => (x.change_percent ?? 0) > 0,
            ).length,
          )}
        />

        <Stat
          label="Negative indices"
          value={String(
            indices.filter(
              x => (x.change_percent ?? 0) < 0,
            ).length,
          )}
        />

        <Stat
          label="Companies tracked"
          value={String(stocks.length)}
        />
      </section>

      <section>
        <div className="panel-heading">
          <div>
            <h3>Global Market Indices</h3>
            <p>Indian and international benchmarks</p>
          </div>
        </div>

        <div className="market-grid">
          {indices.map(index => (
            <div
              className="market-card"
              key={index.symbol}
            >
              <span>{index.name}</span>

              <h2>
                {index.status === 'historical'
                  ? format(index.price)
                  : '—'}
              </h2>

              <span
                className={
                  (index.change_percent ?? 0) >= 0
                    ? 'positive'
                    : 'negative'
                }
              >
                {format(index.change_percent)}%
              </span>

              <p className="demo-note">
                {index.latest_date ??
                  index.message ??
                  index.symbol}
              </p>
            </div>
          ))}

          {!indices.length && (
            <div className="market-card">
              No index information returned by the API.
            </div>
          )}
        </div>
      </section>

      <section
        className="panel"
        style={{ padding: 24 }}
      >
        <h3>Global Market Performance</h3>

        <PerformanceChart
          history={history}
          indices={indices}
        />
      </section>

      <section className="content-grid">
        <div
          className="panel"
          style={{ padding: 24 }}
        >
          <h3>Market Breadth</h3>

          {breadth.length > 0 ? (
            <div
              style={{
                width: '100%',
                height: 260,
              }}
            >
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={breadth}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={85}
                    label
                  >
                    {breadth.map(x => (
                      <Cell
                        key={x.name}
                        fill={x.color}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="demo-note">
              Market breadth is not available.
            </p>
          )}

          <p className="demo-note">
            Advancing: {advancing} · Declining: {declining}
            {' '}· Unchanged: {unchanged}
          </p>
        </div>

        <div
          className="panel"
          style={{ padding: 24 }}
        >
          <h3>Data Coverage</h3>

          <p>
            Indian market:{' '}
            {national?.data_status ?? 'Unavailable'}
          </p>

          <p>
            International market:{' '}
            {international?.data_status ?? 'Unavailable'}
          </p>

          <p className="demo-note">
            Figures reflect the latest data returned
            by the connected providers.
          </p>
        </div>
      </section>

      <section
        className="panel"
        style={{ padding: 24 }}
      >
        <h3>Global Top Gainers</h3>

        <MoverChart
          items={gainers}
          color="#20c997"
        />

        <DataTable
          headings={[
            'Company',
            'Symbol',
            'Price',
            'Change %',
          ]}
          rows={gainers.map(x => [
            x.name,
            x.symbol,
            format(x.price),
            `${format(x.change_percent)}%`,
          ])}
        />
      </section>

      <section
        className="panel"
        style={{ padding: 24 }}
      >
        <h3>Global Top Losers</h3>

        <MoverChart
          items={losers}
          color="#ff7185"
        />

        <DataTable
          headings={[
            'Company',
            'Symbol',
            'Price',
            'Change %',
          ]}
          rows={losers.map(x => [
            x.name,
            x.symbol,
            format(x.price),
            `${format(x.change_percent)}%`,
          ])}
        />
      </section>
    </div>
  )
}

function App() {
  const [activePage, setActivePage] =
    useState('Global Overview')

  const [national, setNational] =
    useState<DashboardData | null>(null)

  const [international, setInternational] =
    useState<DashboardData | null>(null)

  const [nationalPeriod, setNationalPeriod] =
    useState('1mo')

  const [internationalPeriod, setInternationalPeriod] =
    useState('1mo')

  const [nationalLoading, setNationalLoading] =
    useState(false)

  const [internationalLoading, setInternationalLoading] =
    useState(false)

  const [nationalError, setNationalError] =
    useState('')

  const [internationalError, setInternationalError] =
    useState('')

  async function loadNational() {
    setNationalLoading(true)
    setNationalError('')

    try {
      const response = await fetch(
        `${API}/api/markets/national?period=${encodeURIComponent(nationalPeriod)}`,
      )

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(
          body.detail ||
          `Indian market API returned ${response.status}`,
        )
      }

      setNational(await response.json())
    } catch (e) {
      setNationalError(
        e instanceof Error
          ? e.message
          : 'Unable to load Indian market data.',
      )
    } finally {
      setNationalLoading(false)
    }
  }

  async function loadInternational() {
    setInternationalLoading(true)
    setInternationalError('')

    try {
      const response = await fetch(
        `${API}/api/markets/international?period=${encodeURIComponent(internationalPeriod)}`,
      )

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(
          body.detail ||
          `International market API returned ${response.status}`,
        )
      }

      setInternational(await response.json())
    } catch (e) {
      setInternationalError(
        e instanceof Error
          ? e.message
          : 'Unable to load international market data.',
      )
    } finally {
      setInternationalLoading(false)
    }
  }

  function refreshAll() {
    void loadNational()
    void loadInternational()
  }

  useEffect(() => {
    if (
      activePage === 'Global Overview' ||
      activePage === 'National Dashboard'
    ) {
      void loadNational()
    }

    if (
      activePage === 'Global Overview' ||
      activePage === 'International Dashboard'
    ) {
      void loadInternational()
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activePage,
    nationalPeriod,
    internationalPeriod,
  ])

  const loading =
    nationalLoading || internationalLoading

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">M</div>

          <div>
            <h2>
              MarketPulse<span> AI</span>
            </h2>
            <p>FINANCIAL INTELLIGENCE</p>
          </div>
        </div>

        <div className="workspace-label">
          WORKSPACE
        </div>

        <nav className="navigation">
          {navigation.map(item => (
            <button
              type="button"
              key={item.name}
              onClick={() => setActivePage(item.name)}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
            >
              <span className="nav-symbol">
                {item.icon}
              </span>

              {item.name}

              {activePage === item.name && (
                <span className="active-dot" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span /> MarketPulse AI workspace
          </div>

          <div className="profile">
            <div className="avatar">MM</div>

            <div>
              <strong>Research Workspace</strong>
              <small>Analyst Account</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">
              Workspace <span>/</span> {activePage}
            </div>

            <h1>{activePage}</h1>
          </div>

          <div className="top-actions">
            <span className="market-status">
              <i /> Research workspace
            </span>

            <div className="top-avatar">MM</div>
          </div>
        </header>

        {activePage === 'Global Overview' && (
          <>
            {(nationalError || internationalError) && (
              <div
                role="alert"
                className="panel"
                style={{
                  padding: 16,
                  color: '#ff9aaa',
                }}
              >
                {nationalError && (
                  <p>Indian market: {nationalError}</p>
                )}

                {internationalError && (
                  <p>
                    International market: {internationalError}
                  </p>
                )}
              </div>
            )}

            <GlobalOverview
              national={national}
              international={international}
              loading={loading}
              refresh={refreshAll}
            />
          </>
        )}

        {activePage === 'National Dashboard' && (
          <MarketDashboard
            title="Indian Market Overview"
            data={national}
            loading={nationalLoading}
            error={nationalError}
            period={nationalPeriod}
            setPeriod={setNationalPeriod}
            refresh={loadNational}
          />
        )}

        {activePage === 'International Dashboard' && (
          <MarketDashboard
            title="International Market Overview"
            data={international}
            loading={internationalLoading}
            error={internationalError}
            period={internationalPeriod}
            setPeriod={setInternationalPeriod}
            refresh={loadInternational}
          />
        )}

        {activePage === 'News & NLP Intelligence' && (
          <NewsIntelligence />
        )}

        {activePage === 'Stock Analysis' && (
          <StockAnalysis />
        )}

        {activePage === 'Candlestick Analyzer' && (
          <CandlestickAnalyzer />
        )}

        {activePage === 'Company Comparison' && (
          <CompanyComparison />
        )}

        {activePage === 'Risk Analytics' && (
          <RiskAnalytics />
        )}

        {activePage === 'Commodities & Forex' && (
          <CommoditiesForex />
        )}

        {activePage === 'Import-Export Intelligence' && (
          <ImportExport />
        )}

        {activePage === 'Sector Analysis' && (
          <SectorAnalysis />
        )}

        {activePage === 'AI Research Signals' && (
          <ResearchSignals />
        )}

        <footer>
          <span>MARKETPULSE AI</span>
          <span>
            Research and educational platform · Not investment advice
          </span>
        </footer>
      </main>
    </div>
  )
}

export default App
