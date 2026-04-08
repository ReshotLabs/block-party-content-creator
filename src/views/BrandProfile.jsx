import { useState, useEffect } from 'react'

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

// ─── Profile Editor ────────────────────────────────────────────────────────────

function ProfileEditor({ profile, activeProfileId, onSave, onDelete, onSetActive }) {
  const [name, setName] = useState(profile.name)
  const [context, setContext] = useState(profile.context || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importNotice, setImportNotice] = useState('')

  const isActive = activeProfileId === profile.id
  const wordCount = context.trim() ? context.trim().split(/\s+/).length : 0
  const isDirty = name !== profile.name || context !== (profile.context || '')

  // Reset when profile changes
  useEffect(() => {
    setName(profile.name)
    setContext(profile.context || '')
    setSaved(false)
    setImportNotice('')
  }, [profile.id])

  async function handleSave() {
    if (!window.electronAPI) return
    setSaving(true)
    await onSave({ id: profile.id, name: name.trim() || 'Untitled', context })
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
        setImportNotice(`File imported (${result.trim().split(/\s+/).length.toLocaleString()} words)`)
        setTimeout(() => setImportNotice(''), 4000)
      }
    } catch (err) {
      setImportNotice('Import failed: ' + err.message)
    }
    setImporting(false)
  }

  async function handleToggleActive() {
    if (isActive) {
      await onSetActive(null) // deactivate → no profile
    } else {
      await onSetActive(profile.id)
    }
  }

  async function handleDelete() {
    if (window.confirm(`Delete profile "${profile.name}"? This cannot be undone.`)) {
      await onDelete(profile.id)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Profile Name
          </label>
          <input
            className="w-full px-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            placeholder="e.g. Block Party, My App, Client XYZ"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {/* Active toggle */}
        <div className="shrink-0 pt-6">
          <button
            onClick={handleToggleActive}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all"
            style={{
              background: isActive ? 'rgba(28, 56, 41, 0.12)' : 'var(--app-bg)',
              color: isActive ? '#1C3829' : 'var(--text-secondary)',
              border: isActive ? '1px solid rgba(28, 56, 41, 0.3)' : '1px solid var(--border)',
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: isActive ? '#22c55e' : 'var(--border)' }}
            />
            {isActive ? 'Active' : 'Set Active'}
          </button>
        </div>
      </div>

      {/* Knowledge base */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Knowledge Base
          </label>
          <button
            onClick={handleImportFile}
            disabled={importing}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
            style={{
              background: 'var(--app-bg)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border)',
              cursor: importing ? 'wait' : 'pointer',
              opacity: importing ? 0.6 : 1,
            }}
          >
            {importing ? (
              <div className="w-3 h-3 rounded-full border border-current border-t-transparent animate-spin" />
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
            )}
            Import File
          </button>
        </div>

        {importNotice && (
          <div className="text-xs px-3 py-2 rounded-lg mb-2" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#16a34a', border: '1px solid rgba(34, 197, 94, 0.25)' }}>
            {importNotice}
          </div>
        )}

        <textarea
          className="w-full px-3 py-3 rounded-lg text-sm resize-none leading-relaxed"
          style={{
            background: 'var(--app-bg)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            minHeight: '280px',
            fontFamily: 'inherit',
          }}
          placeholder={PLACEHOLDER}
          value={context}
          onChange={(e) => setContext(e.target.value)}
          spellCheck={false}
        />

        <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
          {wordCount > 0 ? `${wordCount.toLocaleString()} words` : 'No content yet'}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: isDirty ? 'linear-gradient(135deg, #1C3829, #2D5233)' : 'var(--border)',
              color: isDirty ? 'white' : 'var(--text-muted)',
              cursor: saving || !isDirty ? 'default' : 'pointer',
              boxShadow: isDirty ? '0 4px 12px rgba(28, 56, 41, 0.25)' : 'none',
            }}
          >
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
          {saved && (
            <span className="text-sm flex items-center gap-1.5" style={{ color: '#16a34a' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Saved
            </span>
          )}
        </div>

        <button
          onClick={handleDelete}
          className="text-xs px-3 py-1.5 rounded-lg transition-all"
          style={{ color: 'var(--text-muted)', background: 'none', border: '1px solid transparent' }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)' }}
          onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'transparent' }}
        >
          Delete Profile
        </button>
      </div>
    </div>
  )
}

// ─── Empty State ───────────────────────────────────────────────────────────────

function EmptyState({ onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 py-16 text-center">
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center"
        style={{ background: 'rgba(28, 56, 41, 0.08)', border: '1px solid rgba(28, 56, 41, 0.15)' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4A7A56" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          <line x1="12" y1="8" x2="12" y2="14"/>
          <line x1="9" y1="11" x2="15" y2="11"/>
        </svg>
      </div>
      <div>
        <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>No profiles yet</p>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Create a profile to tailor AI output to a specific brand.</p>
      </div>
      <button
        onClick={onCreate}
        className="px-4 py-2 rounded-lg text-sm font-semibold"
        style={{ background: 'linear-gradient(135deg, #1C3829, #2D5233)', color: 'white', boxShadow: '0 4px 12px rgba(28, 56, 41, 0.25)' }}
      >
        Create Your First Profile
      </button>
    </div>
  )
}

// ─── BrandProfile ──────────────────────────────────────────────────────────────

export default function BrandProfile({ onActiveProfileChange }) {
  const [profiles, setProfiles] = useState([])
  const [activeProfileId, setActiveProfileId] = useState(null)
  const [selectedId, setSelectedId] = useState(null) // which profile is open in editor
  const [loaded, setLoaded] = useState(false)
  const [creatingNew, setCreatingNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState('')

  useEffect(() => {
    load()
  }, [])

  async function load() {
    if (!window.electronAPI) { setLoaded(true); return }
    const [all, active] = await Promise.all([
      window.electronAPI.profiles.getAll(),
      window.electronAPI.profiles.getActive(),
    ])
    setProfiles(all)
    const aid = active?.id ?? null
    setActiveProfileId(aid)
    setSelectedId(all[0]?.id ?? null)
    setLoaded(true)
  }

  async function handleSave(data) {
    if (!window.electronAPI) return
    await window.electronAPI.profiles.update(data)
    setProfiles((prev) => prev.map((p) => p.id === data.id ? { ...p, ...data } : p))
  }

  async function handleCreate() {
    setCreateError('')
    if (!window.electronAPI) { setCreateError('electronAPI not available'); return }
    if (!window.electronAPI.profiles) { setCreateError('profiles API missing — restart the app'); return }
    const name = newName.trim() || 'New Profile'
    try {
      const profile = await window.electronAPI.profiles.create({ name, context: '' })
      if (!profile) { setCreateError('Profile creation returned null'); return }
      setProfiles((prev) => [...prev, profile])
      setSelectedId(profile.id)
      setCreatingNew(false)
      setNewName('')
    } catch (err) {
      setCreateError(err.message || 'Unknown error')
    }
  }

  async function handleDelete(id) {
    if (!window.electronAPI) return
    await window.electronAPI.profiles.delete(id)
    const next = profiles.filter((p) => p.id !== id)
    setProfiles(next)
    if (selectedId === id) setSelectedId(next[0]?.id ?? null)
    if (activeProfileId === id) {
      setActiveProfileId(null)
      onActiveProfileChange?.(null)
    }
  }

  async function handleSetActive(id) {
    if (!window.electronAPI) return
    await window.electronAPI.profiles.setActive(id)
    setActiveProfileId(id)
    const profile = id ? profiles.find((p) => p.id === id) : null
    onActiveProfileChange?.(profile ?? null)
  }

  const selectedProfile = profiles.find((p) => p.id === selectedId) ?? null

  if (!loaded) {
    return (
      <div className="flex h-full items-center justify-center" style={{ background: 'var(--app-bg)' }}>
        <div className="w-5 h-5 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex h-full" style={{ background: 'var(--app-bg)' }}>

      {/* ── Left panel: profile list ─────────────────────────────────────── */}
      <div
        className="flex flex-col w-56 shrink-0 overflow-y-auto"
        style={{ borderRight: '1px solid var(--border)', background: 'var(--sidebar-bg)' }}
      >
        <div className="px-4 pt-5 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Profiles</h2>
        </div>

        <nav className="flex-1 py-2">
          {/* No Profile option */}
          <button
            onClick={() => { setSelectedId(null); handleSetActive(null) }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm transition-all"
            style={{
              background: selectedId === null ? 'rgba(28, 56, 41, 0.08)' : 'transparent',
              color: selectedId === null ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: selectedId === null ? 600 : 400,
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: activeProfileId === null ? '#22c55e' : 'transparent', border: activeProfileId === null ? 'none' : '1.5px solid var(--border)' }}
            />
            <span className="truncate">No Profile</span>
          </button>

          {/* Profile rows */}
          {profiles.filter(Boolean).map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm transition-all"
              style={{
                background: selectedId === p.id ? 'rgba(28, 56, 41, 0.08)' : 'transparent',
                color: selectedId === p.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: selectedId === p.id ? 600 : 400,
              }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: activeProfileId === p.id ? '#22c55e' : 'transparent', border: activeProfileId === p.id ? 'none' : '1.5px solid var(--border)' }}
              />
              <span className="truncate">{p.name}</span>
            </button>
          ))}
        </nav>

        {/* New profile */}
        <div className="px-3 py-3" style={{ borderTop: '1px solid var(--border)' }}>
          {creatingNew ? (
            <div className="flex flex-col gap-1.5">
              {createError && (
                <p className="text-xs px-2 py-1 rounded" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                  {createError}
                </p>
              )}
              <input
                autoFocus
                className="w-full px-2.5 py-1.5 rounded-lg text-xs"
                style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                placeholder="Profile name…"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate()
                  if (e.key === 'Escape') { setCreatingNew(false); setNewName('') }
                }}
              />
              <div className="flex gap-1">
                <button
                  onClick={handleCreate}
                  className="flex-1 py-1 rounded-lg text-xs font-medium"
                  style={{ background: '#1C3829', color: 'white' }}
                >
                  Create
                </button>
                <button
                  onClick={() => { setCreatingNew(false); setNewName('') }}
                  className="flex-1 py-1 rounded-lg text-xs"
                  style={{ background: 'var(--app-bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setCreatingNew(true)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{ color: 'var(--text-secondary)', background: 'transparent' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(28,56,41,0.07)'; e.currentTarget.style.color = 'var(--text-primary)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New Profile
            </button>
          )}
        </div>
      </div>

      {/* ── Right panel: editor ──────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Brand Profiles</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Each profile holds a unique knowledge base. Switch the active profile to tailor every generation to that brand.
          </p>
        </div>

        <div className="p-6 max-w-2xl">
          {selectedId === null ? (
            // No Profile selected — show info panel
            <div
              className="rounded-xl p-5"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: activeProfileId === null ? '#22c55e' : 'var(--border)' }}
                />
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>No Profile (Generic Mode)</p>
              </div>
              <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--text-secondary)' }}>
                In generic mode, the AI generates content without any brand-specific context. Useful for exploring ideas before committing to a brand angle.
              </p>
              {activeProfileId !== null && (
                <button
                  onClick={() => handleSetActive(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                >
                  Switch to Generic Mode
                </button>
              )}
              {activeProfileId === null && (
                <div className="flex items-center gap-1.5 text-xs" style={{ color: '#16a34a' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                  Currently active — all generations will be generic
                </div>
              )}
            </div>
          ) : selectedProfile ? (
            <div
              className="rounded-xl p-5"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <ProfileEditor
                key={selectedProfile.id}
                profile={selectedProfile}
                activeProfileId={activeProfileId}
                onSave={handleSave}
                onDelete={handleDelete}
                onSetActive={handleSetActive}
              />
            </div>
          ) : (
            <EmptyState onCreate={() => setCreatingNew(true)} />
          )}

          {/* How it works */}
          {(selectedId !== null || profiles.length > 0) && (
            <div
              className="rounded-xl p-4 mt-4"
              style={{ background: 'rgba(28, 56, 41, 0.06)', border: '1px solid rgba(28, 56, 41, 0.2)' }}
            >
              <p className="text-xs font-semibold mb-1.5" style={{ color: '#4A7A56' }}>How profiles work</p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                The <strong>active profile</strong> (green dot) is automatically injected into every Hook, Concept, and Script generation.
                Switch profiles any time — or use "No Profile" for brand-agnostic output. You can have as many profiles as you need.
              </p>
            </div>
          )}

          {profiles.length === 0 && selectedId === null && (
            <EmptyState onCreate={() => setCreatingNew(true)} />
          )}
        </div>
      </div>
    </div>
  )
}
