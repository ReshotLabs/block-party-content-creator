import { useState, useEffect } from 'react'

function TrendingCard({ item, index, type }) {
  const [copied, setCopied] = useState(false)
  const displayText = type === 'hashtag'
    ? item.title.match(/#\w+/)?.[0] || item.title
    : item.title

  async function handleCopy() {
    await navigator.clipboard.writeText(displayText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-2 animate-slide-up"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        animationDelay: `${index * 40}ms`,
        animationFillMode: 'both',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug flex-1" style={{ color: 'var(--text-primary)' }}>
          {item.title}
        </p>
        <button
          onClick={handleCopy}
          className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all btn-press${copied ? ' animate-copy-bounce' : ''}`}
          style={{
            background: copied ? 'rgba(34,197,94,0.12)' : 'var(--app-bg)',
            color: copied ? '#16a34a' : 'var(--text-muted)',
            border: `1px solid ${copied ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`,
          }}
        >
          {copied ? (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {item.snippet && (
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {item.snippet.slice(0, 120)}{item.snippet.length > 120 ? '…' : ''}
        </p>
      )}
      {item.link && (
        <a
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className="text-xs inline-flex items-center gap-1 transition-all"
          style={{ color: '#4A7A56' }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#1C3829' }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#4A7A56' }}
        >
          View source
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        </a>
      )}
    </div>
  )
}

function Section({ title, icon, items, type, loading }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{icon}</span>
        <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        {!loading && items.length > 0 && (
          <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(28,56,41,0.1)', color: '#4A7A56' }}>
            {items.length}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          {[1,2,3,4].map((i) => (
            <div key={i} className="rounded-xl p-4 h-20 animate-pulse" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="flex flex-col gap-2">
          {items.map((item, i) => (
            <TrendingCard key={i} item={item} index={i} type={type} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No results</p>
        </div>
      )}
    </div>
  )
}

export default function Trending() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hasKey, setHasKey] = useState(null)
  const [niche, setNiche] = useState('')

  useEffect(() => {
    async function init() {
      if (!window.electronAPI?.trending) {
        setHasKey(false)
        return
      }
      const key = await window.electronAPI.trending.hasKey()
      setHasKey(key)
      // Load saved niche
      const savedNiche = await window.electronAPI.settings.get('trendingNiche')
      if (savedNiche) setNiche(savedNiche)
    }
    init()
  }, [])

  async function fetchTrending() {
    setLoading(true)
    setError('')
    try {
      if (niche) await window.electronAPI.settings.set('trendingNiche', niche)
      const result = await window.electronAPI.trending.fetch(niche || null)
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to fetch trending data')
    }
    setLoading(false)
  }

  const fetchedAgo = data ? Math.round((Date.now() - data.fetchedAt) / 60000) : null

  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ background: 'var(--app-bg)' }}>
      {/* Header */}
      <div className="shrink-0 px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Trending on TikTok</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {fetchedAgo !== null
                ? `Updated ${fetchedAgo === 0 ? 'just now' : `${fetchedAgo}m ago`} · via Serper / Google`
                : 'Live TikTok sounds and hashtags via Google search'}
            </p>
          </div>
          <button
            onClick={fetchTrending}
            disabled={loading || !hasKey}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all btn-press"
            style={{
              background: hasKey ? 'linear-gradient(135deg, #1C3829, #2D5233)' : 'var(--surface)',
              color: hasKey ? 'white' : 'var(--text-muted)',
              boxShadow: hasKey ? '0 4px 12px rgba(28,56,41,0.25)' : 'none',
              cursor: loading || !hasKey ? 'default' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
              </svg>
            )}
            {loading ? 'Fetching…' : 'Refresh'}
          </button>
        </div>

        {/* Niche input */}
        <div className="flex gap-2">
          <input
            className="flex-1 px-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            placeholder="Filter by niche (e.g. mobile gaming, fitness, cooking)…"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && hasKey && fetchTrending()}
          />
        </div>
      </div>

      <div className="flex-1 p-6">
        {/* No API key */}
        {hasKey === false && (
          <div className="rounded-xl p-6 text-center max-w-md mx-auto mt-8"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(28,56,41,0.08)', border: '1px solid rgba(28,56,41,0.15)' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A7A56" strokeWidth="1.5">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
              </svg>
            </div>
            <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Serper API key required</p>
            <p className="text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>
              Add your Serper API key in Settings to enable live trending data.
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl px-4 py-3 mb-4 text-sm"
            style={{ background: 'rgba(248,113,113,0.1)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)' }}>
            {error}
          </div>
        )}

        {/* Data grid */}
        {(loading || data) && (
          <div className="flex gap-6">
            <Section
              title="Trending Sounds"
              icon="🎵"
              items={data?.sounds || []}
              type="sound"
              loading={loading}
            />
            <Section
              title="Trending Hashtags"
              icon="#"
              items={data?.hashtags || []}
              type="hashtag"
              loading={loading}
            />
          </div>
        )}

        {/* Info note */}
        {data && !loading && (
          <div className="mt-6 rounded-xl p-4" style={{ background: 'rgba(28,56,41,0.06)', border: '1px solid rgba(28,56,41,0.2)' }}>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <span className="font-semibold" style={{ color: '#4A7A56' }}>Using this data: </span>
              Toggle <strong>Include Trending</strong> in Hook Generator or Concept Ideator to automatically inject the current trending sounds and hashtags into your AI prompt.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
