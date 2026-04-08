import { useState, useEffect } from 'react'

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, description, children }) {
  return (
    <div
      className="rounded-xl p-5"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
    >
      <div className="mb-4">
        <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        {description && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{description}</p>
        )}
      </div>
      {children}
    </div>
  )
}

// ─── Field wrapper ────────────────────────────────────────────────────────────

function Field({ label, hint, children }) {
  return (
    <div className="mb-4 last:mb-0">
      <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>{label}</label>
      {children}
      {hint && <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>{hint}</p>}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Settings() {
  const [apiKey, setApiKey] = useState('')
  const [apiKeyVisible, setApiKeyVisible] = useState(false)
  const [serperKey, setSerperKey] = useState('')
  const [serperKeyVisible, setSerperKeyVisible] = useState(false)
  const [model, setModel] = useState('anthropic/claude-sonnet-4-5')
  const [defaultPlatform, setDefaultPlatform] = useState('YouTube')
  const [defaultNiche, setDefaultNiche] = useState('')
  const [creatorName, setCreatorName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [loaded, setLoaded] = useState(false)

  const isElectron = !!window.electronAPI

  // Load saved settings
  useEffect(() => {
    async function load() {
      if (!window.electronAPI) { setLoaded(true); return }
      const all = await window.electronAPI.settings.getAll()
      if (all.apiKey) setApiKey(all.apiKey)
      if (all.serperKey) setSerperKey(all.serperKey)
      if (all.model) setModel(all.model)
      if (all.defaultPlatform) setDefaultPlatform(all.defaultPlatform)
      if (all.defaultNiche) setDefaultNiche(all.defaultNiche)
      if (all.creatorName) setCreatorName(all.creatorName)
      setLoaded(true)
    }
    load()
  }, [])

  async function handleSave() {
    if (!window.electronAPI) return
    setError('')
    setSaving(true)
    try {
      await window.electronAPI.settings.set('apiKey', apiKey.trim())
      await window.electronAPI.settings.set('serperKey', serperKey.trim())
      await window.electronAPI.settings.set('model', model)
      await window.electronAPI.settings.set('defaultPlatform', defaultPlatform)
      await window.electronAPI.settings.set('defaultNiche', defaultNiche)
      await window.electronAPI.settings.set('creatorName', creatorName)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError('Failed to save settings.')
    }
    setSaving(false)
  }

  async function handleTestKey() {
    if (!apiKey.trim()) { setError('Enter an API key first.'); return }
    setTesting(true)
    setTestResult(null)
    setError('')
    try {
      if (window.electronAPI) {
        // Temporarily save to test
        await window.electronAPI.settings.set('apiKey', apiKey.trim())
        const result = await window.electronAPI.ai.generate({
          prompt: 'Say "API connection successful" and nothing else.',
          systemPrompt: 'You are a test assistant.',
          maxTokens: 20,
        })
        setTestResult({ success: true, message: result.trim() })
      } else {
        setTestResult({ success: true, message: 'Test mode — no Electron' })
      }
    } catch (err) {
      setTestResult({ success: false, message: err.message })
    }
    setTesting(false)
  }

  const MODELS = [
    { value: 'anthropic/claude-opus-4-5',   label: 'Claude Opus 4.5 — Most capable' },
    { value: 'anthropic/claude-sonnet-4-5', label: 'Claude Sonnet 4.5 — Balanced (recommended)' },
    { value: 'anthropic/claude-haiku-3-5',  label: 'Claude Haiku 3.5 — Fastest' },
  ]

  const PLATFORMS = ['YouTube', 'TikTok', 'Instagram Reels', 'LinkedIn', 'Twitter/X', 'Podcast']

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
        <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Settings</h1>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Configure your API key, model, and preferences</p>
      </div>

      <div className="flex-1 p-6 max-w-2xl flex flex-col gap-4">
        {/* API Configuration */}
        <Section
          title="OpenRouter API"
          description="Your API key is stored locally and only sent to OpenRouter's API."
        >
          <Field
            label="API Key"
            hint={
              !isElectron
                ? 'Running in browser mode — API key should be set in your .env file as ANTHROPIC_API_KEY.'
                : 'Your key is stored in your local app database.'
            }
          >
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={apiKeyVisible ? 'text' : 'password'}
                  className="w-full px-3 py-2 rounded-lg text-sm pr-10"
                  style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: apiKeyVisible ? 'inherit' : 'monospace' }}
                  placeholder="sk-or-..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  disabled={!isElectron}
                />
                <button
                  type="button"
                  onClick={() => setApiKeyVisible(!apiKeyVisible)}
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                >
                  {apiKeyVisible ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
              <button
                onClick={handleTestKey}
                disabled={testing || !apiKey.trim()}
                className="px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all"
                style={{
                  background: apiKey.trim() ? 'var(--surface-hover)' : 'transparent',
                  color: apiKey.trim() ? 'var(--text-secondary)' : 'var(--text-muted)',
                  border: '1px solid var(--border)',
                  cursor: apiKey.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                {testing ? (
                  <span className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full border border-green-700 border-t-transparent animate-spin" />
                    Testing...
                  </span>
                ) : 'Test Key'}
              </button>
            </div>

            {testResult && (
              <div
                className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                style={{
                  background: testResult.success ? 'rgba(34, 197, 94, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                  color: testResult.success ? '#4ade80' : '#f87171',
                  border: `1px solid ${testResult.success ? 'rgba(34, 197, 94, 0.3)' : 'rgba(248, 113, 113, 0.3)'}`,
                }}
              >
                {testResult.success ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                )}
                {testResult.message}
              </div>
            )}
          </Field>

          <Field label="Model">
            <select
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              disabled={!isElectron}
            >
              {MODELS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </Field>
        </Section>

        {/* Serper / Trending */}
        <Section
          title="Trending Data (Serper)"
          description="Powers the Trending tab — live TikTok sounds and hashtags via Google search."
        >
          <Field label="Serper API Key" hint="Get your free key at serper.dev. Stored locally, never shared.">
            <div className="relative">
              <input
                type={serperKeyVisible ? 'text' : 'password'}
                className="w-full px-3 py-2 rounded-lg text-sm pr-10"
                style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: serperKeyVisible ? 'inherit' : 'monospace' }}
                placeholder="your-serper-key"
                value={serperKey}
                onChange={(e) => setSerperKey(e.target.value)}
                disabled={!isElectron}
              />
              <button
                type="button"
                onClick={() => setSerperKeyVisible(!serperKeyVisible)}
                className="absolute right-2 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
              >
                {serperKeyVisible ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </Field>
        </Section>

        {/* Creator Profile */}
        <Section title="Creator Profile" description="These defaults pre-fill fields across all tools to speed up your workflow.">
          <Field label="Your Name / Channel Name" hint="Used to personalize scripts and content voice.">
            <input
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              placeholder="e.g. Alex Hormozi, TechWithTim"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              disabled={!isElectron}
            />
          </Field>

          <Field label="Primary Platform">
            <select
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              value={defaultPlatform}
              onChange={(e) => setDefaultPlatform(e.target.value)}
              disabled={!isElectron}
            >
              {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>

          <Field label="Default Niche" hint="Pre-fills the niche field in Concept Ideator.">
            <input
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              placeholder="e.g. fitness, personal finance, tech reviews"
              value={defaultNiche}
              onChange={(e) => setDefaultNiche(e.target.value)}
              disabled={!isElectron}
            />
          </Field>
        </Section>

        {/* About */}
        <Section title="About">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>Version</span>
              <span style={{ color: 'var(--text-primary)' }}>1.0.0</span>
            </div>
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>Powered by</span>
              <span style={{ color: 'var(--text-primary)' }}>Anthropic Claude</span>
            </div>
            <div className="flex justify-between text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>Built with</span>
              <span style={{ color: 'var(--text-primary)' }}>Electron + React + Vite</span>
            </div>
          </div>
        </Section>

        {/* Errors */}
        {error && (
          <div
            className="px-4 py-3 rounded-lg text-sm"
            style={{ background: 'rgba(248, 113, 113, 0.1)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}
          >
            {error}
          </div>
        )}

        {/* Save Button */}
        {isElectron && (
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
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
            {saved && (
              <span className="text-sm" style={{ color: '#4ade80' }}>
                Settings saved!
              </span>
            )}
          </div>
        )}

        {!isElectron && (
          <div
            className="px-4 py-3 rounded-lg text-sm"
            style={{ background: 'rgba(28, 56, 41, 0.1)', color: '#4A7A56', border: '1px solid rgba(28, 56, 41, 0.2)' }}
          >
            Running in browser mode. Settings persistence requires Electron. Run{' '}
            <code className="px-1 py-0.5 rounded text-xs" style={{ background: 'rgba(28, 56, 41, 0.2)' }}>
              npm run electron:dev
            </code>{' '}
            to enable all features.
          </div>
        )}
      </div>
    </div>
  )
}
