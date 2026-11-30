import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'

const API_BASE = 'http://127.0.0.1:8000'

type NewsArticle = {
  title: string
  description: string
  source: string
  published_at: string
  url: string
  sentiment: 'Positive' | 'Negative' | 'Neutral' | string
  sentiment_score: number
  sentiment_confidence: number
}

type Keyword = {
  keyword: string
  score: number
}

type NewsResponse = {
  query: string
  total_articles: number
  sentiment_summary: {
    positive: number
    negative: number
    neutral: number
  }
  keywords: Keyword[]
  articles: NewsArticle[]
  data_status: string
  sentiment_method: string
  keyword_method: string
  generated_at: string
}

const panelStyle: CSSProperties = {
  background: '#111b2a',
  border: '1px solid #26364b',
  borderRadius: 14,
  padding: 22,
  minWidth: 0,
}

const mutedStyle: CSSProperties = {
  color: '#93a4b8',
  fontSize: 13,
  lineHeight: 1.6,
}

function formatDate(value: string) {
  if (!value) return 'Date unavailable'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

function sentimentColor(label: string) {
  if (label === 'Positive') return '#20c997'
  if (label === 'Negative') return '#ff7185'
  return '#9aa9bc'
}

export default function NewsIntelligence() {
  const [query, setQuery] = useState('stock market')
  const [submittedQuery, setSubmittedQuery] = useState('stock market')
  const [limit, setLimit] = useState(20)
  const [data, setData] = useState<NewsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadNews = useCallback(async (searchTerm: string, articleLimit: number) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        query: searchTerm,
        limit: String(articleLimit),
      })
      const response = await fetch(`${API_BASE}/api/news/?${params.toString()}`)
      const result = await response.json()
      if (!response.ok) {
        throw new Error(
          typeof result.detail === 'string'
            ? result.detail
            : 'The news service could not complete the request.',
        )
      }
      setData(result as NewsResponse)
      setSubmittedQuery(searchTerm)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load financial news.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadNews('stock market', 20)
  }, [loadNews])

  const totalSentiment = useMemo(() => {
    if (!data) return 0
    const { positive, negative, neutral } = data.sentiment_summary
    return positive + negative + neutral
  }, [data])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleaned = query.trim()
    if (!cleaned) {
      setError('Enter a company name, stock symbol or financial topic.')
      return
    }
    void loadNews(cleaned, limit)
  }

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <section style={panelStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span style={{
              display: 'inline-block',
              color: '#20c997',
              background: 'rgba(32,201,151,.10)',
              border: '1px solid rgba(32,201,151,.25)',
              borderRadius: 30,
              padding: '5px 10px',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1,
            }}>
              TRADITIONAL NLP ENGINE
            </span>
            <h2 style={{ margin: '14px 0 6px', fontSize: 24 }}>News &amp; NLP Intelligence</h2>
            <p style={{ ...mutedStyle, margin: 0 }}>
              Search financial headlines and analyse sentiment and keywords using a classical NLP pipeline.
            </p>
          </div>
          <div style={{ ...mutedStyle, textAlign: 'right' }}>
            <div>Source: Google News RSS</div>
            <div>Analysis: Financial lexicon + TF-IDF</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(180px, 1fr) auto auto',
          gap: 10,
          marginTop: 22,
        }}>
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search company, symbol or topic (e.g. Reliance, AAPL)"
            aria-label="Search financial news"
            style={{
              minWidth: 0,
              background: '#0b1422',
              border: '1px solid #34465e',
              borderRadius: 9,
              color: '#f2f5fb',
              padding: '12px 14px',
              outline: 'none',
            }}
          />
          <select
            value={limit}
            onChange={event => setLimit(Number(event.target.value))}
            aria-label="Number of articles"
            style={{
              background: '#0b1422',
              border: '1px solid #34465e',
              borderRadius: 9,
              color: '#f2f5fb',
              padding: '10px 12px',
            }}
          >
            <option value={10}>10 articles</option>
            <option value={20}>20 articles</option>
            <option value={30}>30 articles</option>
            <option value={50}>50 articles</option>
          </select>
          <button type="submit" disabled={loading} style={{
            background: '#20c997',
            color: '#061711',
            border: 0,
            borderRadius: 9,
            padding: '11px 18px',
            fontWeight: 800,
            cursor: loading ? 'wait' : 'pointer',
          }}>
            {loading ? 'Searching…' : 'Analyse News'}
          </button>
        </form>
        <p style={{ ...mutedStyle, marginBottom: 0 }}>
          Try: Reliance Industries · Tata Motors · Federal Reserve · crude oil · Apple
        </p>
      </section>

      {error && (
        <div role="alert" style={{
          padding: 15,
          borderRadius: 10,
          border: '1px solid #7c3445',
          background: '#351c29',
          color: '#ffb2bf',
        }}>
          <strong>News request failed</strong>
          <div style={{ marginTop: 5 }}>{error}</div>
          <div style={{ ...mutedStyle, marginTop: 6 }}>
            Check that the FastAPI backend is running and that /api/news/ appears in Swagger.
          </div>
        </div>
      )}

      {loading && !data && (
        <section style={panelStyle}>
          <p style={{ margin: 0, color: '#c4d0df' }}>Collecting news and calculating sentiment…</p>
        </section>
      )}

      {data && (
        <>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
            {[
              { label: 'Articles found', value: data.total_articles, color: '#f2f5fb' },
              { label: 'Positive', value: data.sentiment_summary.positive, color: '#20c997' },
              { label: 'Negative', value: data.sentiment_summary.negative, color: '#ff7185' },
              { label: 'Neutral', value: data.sentiment_summary.neutral, color: '#a9b7c9' },
            ].map(item => (
              <div key={item.label} style={panelStyle}>
                <div style={mutedStyle}>{item.label}</div>
                <div style={{ color: item.color, fontSize: 28, fontWeight: 800, marginTop: 8 }}>
                  {item.value}
                </div>
              </div>
            ))}
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(260px, .8fr)', gap: 18 }}>
            <div style={panelStyle}>
              <h3 style={{ margin: '0 0 6px' }}>Sentiment Distribution</h3>
              <p style={{ ...mutedStyle, marginTop: 0 }}>
                {totalSentiment} articles classified for “{submittedQuery}”
              </p>
              {[
                { label: 'Positive', value: data.sentiment_summary.positive, color: '#20c997' },
                { label: 'Negative', value: data.sentiment_summary.negative, color: '#ff7185' },
                { label: 'Neutral', value: data.sentiment_summary.neutral, color: '#8293a9' },
              ].map(item => {
                const percentage = totalSentiment ? (item.value / totalSentiment) * 100 : 0
                return (
                  <div key={item.label} style={{ marginTop: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', ...mutedStyle, marginBottom: 7 }}>
                      <span>{item.label}</span>
                      <strong style={{ color: '#eaf0f8' }}>{item.value} · {percentage.toFixed(1)}%</strong>
                    </div>
                    <div style={{ height: 10, borderRadius: 20, background: '#26364b', overflow: 'hidden' }}>
                      <div style={{
                        width: `${percentage}%`,
                        height: '100%',
                        background: item.color,
                        borderRadius: 20,
                        transition: 'width .25s ease',
                      }} />
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={panelStyle}>
              <h3 style={{ margin: '0 0 6px' }}>Important Keywords</h3>
              <p style={{ ...mutedStyle, marginTop: 0 }}>Extracted using TF-IDF</p>
              {data.keywords.length ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
                  {data.keywords.map(item => (
                    <span key={item.keyword} title={`TF-IDF score: ${item.score}`} style={{
                      color: '#cbd8e8',
                      background: '#1b2a3e',
                      border: '1px solid #34465e',
                      borderRadius: 20,
                      padding: '7px 11px',
                      fontSize: 12,
                    }}>
                      {item.keyword}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={mutedStyle}>Not enough text to extract keywords.</p>
              )}
            </div>
          </section>

          <section style={panelStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0 }}>Financial News Feed</h3>
                <p style={{ ...mutedStyle, margin: '5px 0 0' }}>
                  {data.total_articles} articles returned for “{data.query}”
                </p>
              </div>
              <span style={{
                color: data.data_status === 'LIVE_RSS' ? '#20c997' : '#f5bd4f',
                background: 'rgba(32,201,151,.08)',
                border: '1px solid #34465e',
                borderRadius: 20,
                padding: '6px 10px',
                fontSize: 10,
                fontWeight: 800,
              }}>
                {data.data_status}
              </span>
            </div>

            <div style={{ display: 'grid', gap: 12, marginTop: 18 }}>
              {data.articles.map((article, index) => (
                <article key={`${article.url}-${index}`} style={{
                  background: '#0c1625',
                  border: '1px solid #26364b',
                  borderRadius: 11,
                  padding: 16,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ color: '#9fb0c5', fontSize: 11 }}>
                      {article.source || 'News source'} · {formatDate(article.published_at)}
                    </span>
                    <span style={{
                      color: sentimentColor(article.sentiment),
                      border: `1px solid ${sentimentColor(article.sentiment)}55`,
                      background: `${sentimentColor(article.sentiment)}12`,
                      borderRadius: 20,
                      padding: '4px 9px',
                      fontSize: 10,
                      fontWeight: 800,
                    }}>
                      {article.sentiment.toUpperCase()}
                    </span>
                  </div>
                  <h4 style={{ margin: '10px 0 7px', fontSize: 15, lineHeight: 1.5, color: '#eef3fa' }}>
                    {article.title}
                  </h4>
                  {article.description && (
                    <p style={{ ...mutedStyle, margin: '0 0 12px' }}>{article.description}</p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={mutedStyle}>
                      Lexicon score: {article.sentiment_score} · Confidence indicator: {(article.sentiment_confidence * 100).toFixed(0)}%
                    </span>
                    {article.url && (
                      <a href={article.url} target="_blank" rel="noreferrer" style={{
                        color: '#69a7ff',
                        fontSize: 12,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}>
                        Read article ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
              {!data.articles.length && (
                <p style={mutedStyle}>No articles were found. Try another company or financial topic.</p>
              )}
            </div>
          </section>

          <section style={{ ...panelStyle, ...mutedStyle }}>
            <strong style={{ color: '#dce6f3' }}>Methodology &amp; data notes</strong>
            <p style={{ marginBottom: 5 }}>
              Sentiment uses a simple financial positive/negative word lexicon. It is a baseline classifier, not a trained model and may miss context, negation, sarcasm or financial nuance.
            </p>
            <p style={{ margin: 0 }}>
              Keywords use TF-IDF across the returned article text. Feed availability and publication dates depend on the RSS provider. This analysis is for research and education, not investment advice.
            </p>
            <p style={{ marginBottom: 0 }}>
              Last generated: {formatDate(data.generated_at)}
            </p>
          </section>
        </>
      )}
    </div>
  )
}
