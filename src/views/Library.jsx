import { useState, useEffect, useCallback } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const FILTER_TYPES = [
  { value: 'all',     label: 'All'      },
  { value: 'hook',    label: 'Hooks'    },
  { value: 'concept', label: 'Concepts' },
  { value: 'script',  label: 'Scripts'  },
]

const STATUSES = [
  { value: 'idea',      label: 'Idea',      color: '#8A9E8F' },
  { value: 'filmed',    label: 'Filmed',    color: '#f59e0b' },
  { value: 'published', label: 'Published', color: '#4ade80' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr) {
  const d = new Date(dateStr)
  const now = new Date()
  const diffMins  = Math.floor((now - d) / 60000)
  const diffHours = Math.floor((now - d) / 3600000)
  const diffDays  = Math.floor((now - d) / 86400000)
  if (diffMins  < 1)  return 'just now'
  if (diffMins  < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays  < 7)  return `${diffDays}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function exportAsText(items) {
  const lines = items.map((item) => [
    `── ${item.type.toUpperCase()}: ${item.title} [${item.status}] ──`,
    item.content,
    '',
  ].join('\n'))
  const text = `Block Party Content Creator — Library Export\n${new Date().toLocaleDateString()}\n\n` + lines.join('\n')
  const blob = new Blob([text], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `library-export-${Date.now()}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

// ─── Type Badge ───────────────────────────────────────────────────────────────

function TypeBadge({ type }) {
  const styles = {
    hook:    { bg: 'rgba(28, 56, 41, 0.12)',   color: '#4A7A56',  border: 'rgba(28, 56, 41, 0.25)'  },
    concept: { bg: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6',  border: 'rgba(59, 130, 246, 0.25)' },
    script:  { bg: 'rgba(16, 185, 129, 0.12)', color: '#10b981',  border: 'rgba(16, 185, 129, 0.25)' },
  }
  const s = styles[type] || styles.hook
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {type}
    </span>
  )
}

// ─── Status Pill ──────────────────────────────────────────────────────────────

function StatusPill({ status, onChange }) {
  const [open, setOpen] = useState(false)
  const current = STATUSES.find((s) => s.value === status) || STATUSES[0]

  return (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(!open) }}
        className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-all"
        style={{ background: 'var(--surface-hover)', border: '1px solid var(--border)', color: current.color }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: current.color }} />
        {current.label}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      {open && (
        <div
          className="absolute top-full left-0 mt-1 z-20 rounded-lg overflow-hidden shadow-lg"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', minWidth: '110px' }}
        >
          {STATUSES.map((s) => (
            <button
              key={s.value}
              onClick={(e) => { e.stopPropagation(); onChange(s.value); setOpen(false) }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors"
              style={{ color: s.color, background: status === s.value ? 'var(--surface-hover)' : 'transparent' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-hover)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = status === s.value ? 'var(--surface-hover)' : 'transparent' }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── LibraryItem ──────────────────────────────────────────────────────────────

function LibraryItem({ item, onDelete, onStatusChange, onFavoriteToggle }) {
  const [expanded, setExpanded]       = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [copied, setCopied]           = useState(false)

  async function handleCopy(e) {
    e.stopPropagation()
    await navigator.clipboard.writeText(item.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleDelete(e) {
    e.stopPropagation()
    if (!confirmDelete) { setConfirmDelete(true); return }
    if (window.electronAPI) {
      await window.electronAPI.library.delete(item.id)
      onDelete(item.id)
    }
  }

  async function handleStatusChange(newStatus) {
    if (window.electronAPI) {
      await window.electronAPI.library.updateStatus(item.id, newStatus)
      onStatusChange(item.id, newStatus)
    }
  }

  async function handleFavorite(e) {
    e.stopPropagation()
    if (window.electronAPI) {
      const newVal = await window.electronAPI.library.toggleFavorite(item.id)
      onFavoriteToggle(item.id, newVal)
    }
  }

  const preview = item.content.slice(0, 130).trim() + (item.content.length > 130 ? '…' : '')

  return (
    <div
      className="rounded-xl overflow-visible transition-all"
      style={{ background: 'var(--surface)', border: `1px solid ${item.favorite ? 'rgba(28, 56, 41, 0.4)' : 'var(--border)'}` }}
    >
      {/* Header row */}
      <button
        className="w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors"
        style={{ background: 'transparent' }}
        onClick={() => setExpanded(!expanded)}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-hover)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
      >
        {/* Favorite star */}
        <button
          onClick={handleFavorite}
          className="shrink-0 mt-0.5 transition-colors"
          style={{ background: 'none', border: 'none', padding: '2px', cursor: 'pointer',
            color: item.favorite ? '#f59e0b' : 'var(--border)' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24"
            fill={item.favorite ? 'currentColor' : 'none'}
            stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <TypeBadge type={item.type} />
            <StatusPill status={item.status || 'idea'} onChange={handleStatusChange} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(item.created_at)}</span>
          </div>
          <h3 className="font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
            {item.title}
          </h3>
          {!expanded && (
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {preview}
            </p>
          )}
        </div>

        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          style={{ color: 'var(--text-muted)', transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s', flexShrink: 0, marginTop: '4px' }}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="px-4 pb-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <p className="text-sm leading-relaxed whitespace-pre-wrap pt-3 mb-3" style={{ color: 'var(--text-primary)' }}>
            {item.content}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: copied ? 'rgba(74, 222, 128, 0.12)' : 'var(--surface-hover)',
                color: copied ? '#4ade80' : 'var(--text-secondary)',
                border: `1px solid ${copied ? 'rgba(74, 222, 128, 0.3)' : 'var(--border)'}`,
              }}
            >
              {copied
                ? <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>Copied</>
                : <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</>
              }
            </button>

            {window.electronAPI && (
              <button
                onClick={handleDelete}
                onBlur={() => setConfirmDelete(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  background: confirmDelete ? 'rgba(248, 113, 113, 0.12)' : 'var(--surface-hover)',
                  color: confirmDelete ? '#f87171' : 'var(--text-muted)',
                  border: `1px solid ${confirmDelete ? 'rgba(248, 113, 113, 0.3)' : 'var(--border)'}`,
                }}
              >
                {confirmDelete ? 'Confirm delete' : 'Delete'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Library({ onNavigate }) {
  const [items, setItems]     = useState([])
  const [filter, setFilter]   = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(true)

  const loadItems = useCallback(async () => {
    setLoading(true)
    try {
      if (window.electronAPI) {
        const all = await window.electronAPI.library.getAll()
        setItems(all)
      }
    } catch (err) {
      console.error('Failed to load library:', err)
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadItems() }, [loadItems])

  function handleDelete(id)                    { setItems((p) => p.filter((i) => i.id !== id)) }
  function handleStatusChange(id, status)      { setItems((p) => p.map((i) => i.id === id ? { ...i, status } : i)) }
  function handleFavoriteToggle(id, favorite)  { setItems((p) => p.map((i) => i.id === id ? { ...i, favorite } : i)) }

  const filtered = items.filter((item) => {
    if (filter !== 'all' && item.type !== filter) return false
    if (statusFilter !== 'all' && (item.status || 'idea') !== statusFilter) return false
    if (search && !item.title.toLowerCase().includes(search.toLowerCase()) &&
        !item.content.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const counts = {
    all: items.length,
    hook: items.filter((i) => i.type === 'hook').length,
    concept: items.filter((i) => i.type === 'concept').length,
    script: items.filter((i) => i.type === 'script').length,
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--app-bg)' }}>
      {/* Header */}
      <div className="shrink-0 px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Library</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {items.length} saved item{items.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex gap-2">
            {filtered.length > 0 && (
              <button
                onClick={() => exportAsText(filtered)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                style={{ background: 'rgba(28, 56, 41, 0.1)', color: '#4A7A56', border: '1px solid rgba(28, 56, 41, 0.25)' }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Export {filtered.length > 0 ? `(${filtered.length})` : ''}
              </button>
            )}
            <button
              onClick={loadItems}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
              style={{ background: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10"/>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            placeholder="Search titles and content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Type filter */}
        <div className="flex gap-1.5 mb-2">
          {FILTER_TYPES.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: filter === f.value ? 'rgba(28, 56, 41, 0.15)' : 'var(--surface)',
                color: filter === f.value ? '#4A7A56' : 'var(--text-secondary)',
                border: `1px solid ${filter === f.value ? 'rgba(28, 56, 41, 0.3)' : 'var(--border)'}`,
              }}
            >
              {f.label}
              <span className="px-1.5 py-0.5 rounded-full text-xs"
                style={{ background: 'rgba(0,0,0,0.05)', color: 'var(--text-muted)' }}>
                {counts[f.value]}
              </span>
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex gap-1.5">
          {['all', ...STATUSES.map(s => s.value)].map((s) => {
            const def = STATUSES.find(x => x.value === s)
            const isActive = statusFilter === s
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                style={{
                  background: isActive ? 'var(--surface-hover)' : 'transparent',
                  color: isActive ? (def?.color || 'var(--text-primary)') : 'var(--text-muted)',
                  border: `1px solid ${isActive ? 'var(--border)' : 'transparent'}`,
                }}
              >
                {s === 'all' ? 'All statuses' : def?.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto p-5">
        {loading && (
          <div className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
            <div className="w-4 h-4 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
            Loading library...
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="flex flex-col gap-2">
            {filtered.map((item) => (
              <LibraryItem
                key={item.id}
                item={item}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
                onFavoriteToggle={handleFavoriteToggle}
              />
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && items.length > 0 && (
          <div className="py-16 text-center" style={{ color: 'var(--text-muted)' }}>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>No results</p>
            <p className="text-xs">Try a different search, type, or status filter</p>
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className="py-16 flex flex-col items-center justify-center text-center" style={{ color: 'var(--text-muted)' }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'rgba(28, 56, 41, 0.08)', border: '1px solid rgba(28, 56, 41, 0.18)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1C3829" strokeWidth="1.5">
                <path d="M3 3h7v18H3z"/><path d="M14 3h7v18h-7z"/>
              </svg>
            </div>
            <p className="text-base font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Library is empty</p>
            <p className="text-sm mb-4">Save hooks, concepts, and scripts here for quick access</p>
            <button
              onClick={() => onNavigate && onNavigate('hooks')}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ background: 'rgba(28, 56, 41, 0.12)', color: '#4A7A56', border: '1px solid rgba(28, 56, 41, 0.25)' }}
            >
              Generate your first hook
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
