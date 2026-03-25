import { useState, useEffect, useRef } from 'react'

const PLACEHOLDER = `Paste everything you know about your product here. The more detail, the better the output.

Examples of what to include:
- Game name, genre, and core mechanic
- Target audience (age, interests, platform habits)
- Key features and unique selling points
- Brand voice and tone (fun? competitive? casual?)
- Competitors and how you're different
- Common player reactions / testimonials
- Current marketing angles that are working
- Anything else that defines the brand`

export default function BrandProfile() {
  const [profileName, setProfileName] = useState('Block Party')
  const [context, setContext] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importNotice, setImportNotice] = useState('')
  const fileInputRef = useRef(null)

  const wordCount = context.trim() ? context.trim().split(/\s+/).length : 0
  const charCount = context.length

  useEffect(() => {
    async function load() {
      if (!window.electronAPI) { setLoaded(true); return }
      const all = await window.electronAPI.settings.getAll()
      if (all.brandProfileName) setProfileName(all.brandProfileName)
      if (all.brandContext) setContext(all.brandContext)
      setLoaded(true)
    }
    load()
  }, [])

  async function handleSave() {
    if (!window.electronAPI) return
    setSaving(true)
    await window.electronAPI.settings.set('brandProfileName', profileName.trim())
    await window.electronAPI.settings.set('brandContext', context)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  async function handleImportFile() {
    if (!window.electronAPI?.dialog) return
    setImporting(true)
    setImportNotice('')
    try {
      const result = await window.electronAPI.dialog.openFile()
      if (result) {
        setContext((prev) => prev ? prev + '\n\n---\n\n' + result : result)
        setImportNotice(`File imported (${result.split(/\s+/).length.toLocaleString()} words)`)
        setTimeout(() => setImportNotice(''), 4000)
      }
    } catch (err) {
      setImportNotice('Import failed: ' + err.message)
    }
    setImporting(false)
  }

  function handleClear() {
    if (context && window.confirm('Clear all brand context? This cannot be undone.')) {
      setContext('')
    }
  }

  if (!loaded) {
    return (
      <div className="flex h-full items-center justify-center" style={{ background: 'var(--app-bg)' }}>
        <div className="w-5 h-5 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ background: 'var(--app-bg)' }}>
      {/* Header */}
      <div className="shrink-0 px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
        <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Brand Profile</h1>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Everything the AI knows about your product — used as context for every generation.
        </p>
      </div>

      <div className="flex-1 p-6 flex flex-col gap-4 max-w-3xl">

        {/* Profile Name */}
        <div
          className="rounded-xl p-5"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <label className="block text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Profile Name
          </label>
          <input
            className="w-full px-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            placeholder="e.g. Block Party, My App, Client XYZ"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
          />
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
            This name appears in the sidebar and is referenced in AI prompts.
          </p>
        </div>

        {/* Knowledge Base */}
        <div
          className="rounded-xl p-5 flex flex-col gap-3"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-start justify-between">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>
                Product Knowledge Base
              </label>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Paste docs, notes, pitches, or anything about your product. The AI will use this for all generations.
              </p>
            </div>

            {/* Import button */}
            <button
              onClick={handleImportFile}
              disabled={importing || !window.electronAPI?.dialog}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ml-4"
              style={{
                background: 'var(--app-bg)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border)',
                cursor: importing ? 'wait' : 'pointer',
                opacity: importing ? 0.6 : 1,
              }}
            >
              {importing ? (
                <div className="w-3 h-3 rounded-full border border-purple-400 border-t-transparent animate-spin" />
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
              )}
              Import File
            </button>
          </div>

          {importNotice && (
            <div
              className="text-xs px-3 py-2 rounded-lg"
              style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#4ade80', border: '1px solid rgba(34, 197, 94, 0.25)' }}
            >
              {importNotice}
            </div>
          )}

          <textarea
            className="w-full px-3 py-3 rounded-lg text-sm resize-none leading-relaxed"
            style={{
              background: 'var(--app-bg)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              minHeight: '360px',
              fontFamily: 'inherit',
            }}
            placeholder={PLACEHOLDER}
            value={context}
            onChange={(e) => setContext(e.target.value)}
            spellCheck={false}
          />

          {/* Footer row */}
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {wordCount > 0 ? `${wordCount.toLocaleString()} words · ${charCount.toLocaleString()} characters` : 'No content yet'}
            </span>
            {context && (
              <button
                onClick={handleClear}
                className="text-xs px-2 py-1 rounded-lg transition-all"
                style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#f87171' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)' }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* How it works */}
        <div
          className="rounded-xl p-4"
          style={{ background: 'rgba(28, 56, 41, 0.06)', border: '1px solid rgba(28, 56, 41, 0.2)' }}
        >
          <p className="text-xs font-semibold mb-1.5" style={{ color: '#4A7A56' }}>How this works</p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Every time you generate hooks, concepts, or scripts, this knowledge base is automatically included in the AI's context window.
            The more specific detail you add — game mechanics, audience insights, brand voice, winning angles — the more targeted and on-brand the output will be.
            You can update it any time as your product evolves.
          </p>
        </div>

        {/* Save */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: 'linear-gradient(135deg, #1C3829, #2D5233)',
              color: 'white',
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.7 : 1,
              boxShadow: '0 4px 15px rgba(28, 56, 41, 0.3)',
            }}
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          {saved && (
            <span className="text-sm flex items-center gap-1.5" style={{ color: '#4ade80' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Saved — all generators will now use this context
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
