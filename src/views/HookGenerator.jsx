import { useState, useRef } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const PLATFORMS = ['YouTube', 'TikTok', 'Instagram Reels', 'LinkedIn', 'Twitter/X', 'Podcast']
const HOOK_STYLES = [
  { value: 'question',    label: 'Bold Question' },
  { value: 'statistic',  label: 'Shocking Statistic' },
  { value: 'story',      label: 'Story Opening' },
  { value: 'contrarian', label: 'Contrarian Take' },
  { value: 'listicle',   label: 'Listicle Tease' },
  { value: 'challenge',  label: 'Challenge / Dare' },
]

const SYSTEM_PROMPT = `You are an expert content strategist specializing in viral hooks for social media and video content.
Your hooks are attention-grabbing, emotionally resonant, and optimized for audience retention.
Always output hooks as a numbered list. Each hook should be on its own line, prefixed with a number and period.
Keep each hook concise — ideally under 2 sentences. No extra commentary unless asked.`

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildPrompt({ topic, platform, style, audience, count }) {
  return `Generate ${count} high-converting hooks for a ${platform} video about: "${topic}".

Hook style: ${style}
${audience ? `Target audience: ${audience}` : ''}

Rules:
- Each hook must make the viewer NEED to keep watching
- Use power words, emotional triggers, and curiosity gaps
- Optimized for the ${platform} audience and format
- Each hook should feel fresh and distinct from the others

Output only the numbered list of hooks, nothing else.`
}

// ─── SaveModal ────────────────────────────────────────────────────────────────

function SaveModal({ hook, onSave, onClose }) {
  const [title, setTitle] = useState(hook.slice(0, 60).replace(/^\d+\.\s*/, ''))

  async function handleSave() {
    if (!window.electronAPI) return
    await window.electronAPI.library.save({
      type: 'hook',
      title,
      content: hook,
      metadata: {},
    })
    onSave()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="w-full max-w-md rounded-xl p-6 shadow-2xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Save to Library</h3>
        <label className="block text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>Title</label>
        <input
          className="w-full px-3 py-2 rounded-lg text-sm mb-4"
          style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm"
            style={{ background: 'var(--surface-hover)', color: 'var(--text-secondary)' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: 'var(--accent)', color: 'white' }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── HookCard ─────────────────────────────────────────────────────────────────

function HookCard({ text, index, onSave }) {
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const clean = text.replace(/^\d+\.\s*/, '')

  async function handleCopy() {
    await navigator.clipboard.writeText(clean)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="rounded-xl p-4 group animate-slide-up"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        animationDelay: `${index * 60}ms`,
        animationFillMode: 'both',
      }}
    >
      <div className="flex gap-3">
        <span
          className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mt-0.5"
          style={{ background: 'rgba(28, 56, 41, 0.2)', color: '#4A7A56' }}
        >
          {index + 1}
        </span>
        <p className="flex-1 text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>{clean}</p>
      </div>

      <div className="flex gap-2 mt-3 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleCopy}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium btn-press${copied ? ' animate-copy-bounce' : ''}`}
          style={{
            background: copied ? 'rgba(34, 197, 94, 0.15)' : 'var(--surface-hover)',
            color: copied ? '#4ade80' : 'var(--text-secondary)',
            border: `1px solid ${copied ? 'rgba(34, 197, 94, 0.3)' : 'var(--border)'}`,
          }}
        >
          {copied ? (
            <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>Copied!</>
          ) : (
            <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</>
          )}
        </button>
        {window.electronAPI && (
          <button
            onClick={() => onSave(clean)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: 'var(--surface-hover)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            Save
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function HookGenerator() {
  const [topic, setTopic] = useState('')
  const [platform, setPlatform] = useState('YouTube')
  const [style, setStyle] = useState('question')
  const [audience, setAudience] = useState('')
  const [count, setCount] = useState(5)
  const [hooks, setHooks] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [streamText, setStreamText] = useState('')
  const [error, setError] = useState('')
  const [saveTarget, setSaveTarget] = useState(null)
  const [savedNotice, setSavedNotice] = useState(false)
  const [includeTrending, setIncludeTrending] = useState(false)
  const [trendingData, setTrendingData] = useState(null)
  const [fetchingTrending, setFetchingTrending] = useState(false)
  const abortRef = useRef(false)

  async function handleToggleTrending() {
    const next = !includeTrending
    setIncludeTrending(next)
    if (next && !trendingData && window.electronAPI?.trending) {
      setFetchingTrending(true)
      try {
        const niche = await window.electronAPI.settings.get('trendingNiche')
        const data = await window.electronAPI.trending.fetch(niche || null)
        setTrendingData(data)
      } catch (err) {
        setError('Could not load trending data: ' + (err.message || 'Check your Serper key in Settings'))
        setIncludeTrending(false)
      }
      setFetchingTrending(false)
    }
  }

  function buildTrendingContext() {
    if (!includeTrending || !trendingData) return ''
    const sounds = trendingData.sounds.slice(0, 5).map((s) => `- ${s.title}`).join('\n')
    const tags = trendingData.hashtags.slice(0, 5).map((h) => `- ${h.title}`).join('\n')
    return `\n\nCURRENTLY TRENDING ON TIKTOK (reference where relevant):\nTrending Sounds:\n${sounds}\nTrending Hashtags:\n${tags}`
  }

  async function handleGenerate() {
    if (!topic.trim()) {
      setError('Please enter a topic.')
      return
    }
    setError('')
    setHooks([])
    setStreamText('')
    setIsGenerating(true)
    abortRef.current = false

    const prompt = buildPrompt({ topic, platform, style, audience, count }) + buildTrendingContext()

    try {
      if (window.electronAPI) {
        let fullText = ''
        const cleanup = window.electronAPI.ai.stream(
          { prompt, systemPrompt: SYSTEM_PROMPT, maxTokens: 1024 },
          (chunk) => {
            if (abortRef.current) return
            fullText += chunk
            setStreamText(fullText)
          },
          () => {
            if (abortRef.current) return
            const lines = fullText.split('\n').filter((l) => /^\d+\./.test(l.trim()))
            setHooks(lines)
            setStreamText('')
            setIsGenerating(false)
          },
          (errMsg) => {
            setError(errMsg || 'Generation failed.')
            setStreamText('')
            setIsGenerating(false)
          }
        )
      } else {
        // Dev fallback
        const demoHooks = Array.from({ length: count }, (_, i) =>
          `${i + 1}. [Demo hook ${i + 1} for "${topic}" on ${platform}]`
        )
        setHooks(demoHooks)
        setIsGenerating(false)
      }
    } catch (err) {
      setError(err.message || 'Generation failed.')
      setIsGenerating(false)
    }
  }

  function handleStop() {
    abortRef.current = true
    setIsGenerating(false)
    if (streamText) {
      const lines = streamText.split('\n').filter((l) => /^\d+\./.test(l.trim()))
      if (lines.length) setHooks(lines)
    }
    setStreamText('')
  }

  return (
    <div className="flex h-full" style={{ background: 'var(--app-bg)' }}>
      {/* ── Left: Controls ── */}
      <div
        className="w-72 shrink-0 flex flex-col border-r overflow-y-auto"
        style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--border)' }}
      >
        <div className="p-5">
          <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Hook Generator</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>AI-powered hooks that stop the scroll</p>
        </div>

        <div className="px-4 pb-4 flex flex-col gap-4">
          {/* Topic */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Video Topic <span style={{ color: '#f87171' }}>*</span>
            </label>
            <textarea
              className="w-full px-3 py-2 rounded-lg text-sm resize-none"
              style={{ background: 'var(--app-bg)', border: `1px solid ${error && !topic ? '#f87171' : 'var(--border)'}`, color: 'var(--text-primary)', minHeight: '80px' }}
              placeholder="e.g. How to build a morning routine that actually sticks"
              value={topic}
              onChange={(e) => { setTopic(e.target.value); setError('') }}
            />
          </div>

          {/* Platform */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Platform</label>
            <div className="grid grid-cols-2 gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  onClick={() => setPlatform(p)}
                  className="py-1.5 px-2 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: platform === p ? 'rgba(28, 56, 41, 0.2)' : 'var(--app-bg)',
                    color: platform === p ? '#4A7A56' : 'var(--text-secondary)',
                    border: `1px solid ${platform === p ? 'rgba(28, 56, 41, 0.4)' : 'var(--border)'}`,
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Hook Style */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Hook Style</label>
            <select
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              value={style}
              onChange={(e) => setStyle(e.target.value)}
            >
              {HOOK_STYLES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Audience */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Target Audience <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <input
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              placeholder="e.g. busy professionals, Gen Z"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            />
          </div>

          {/* Count */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Number of Hooks: <span style={{ color: '#4A7A56' }}>{count}</span>
            </label>
            <input
              type="range"
              min={3}
              max={10}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full accent-green-800"
            />
            <div className="flex justify-between text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              <span>3</span><span>10</span>
            </div>
          </div>

          {/* Include Trending toggle */}
          {window.electronAPI?.trending && (
            <button
              onClick={handleToggleTrending}
              disabled={fetchingTrending}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all w-full"
              style={{
                background: includeTrending ? 'rgba(28,56,41,0.12)' : 'var(--app-bg)',
                color: includeTrending ? '#1C3829' : 'var(--text-secondary)',
                border: `1px solid ${includeTrending ? 'rgba(28,56,41,0.3)' : 'var(--border)'}`,
              }}
            >
              {fetchingTrending ? (
                <div className="w-3.5 h-3.5 rounded-full border border-current border-t-transparent animate-spin" />
              ) : (
                <span className="text-base">🎵</span>
              )}
              <span className="flex-1 text-left">
                {fetchingTrending ? 'Loading trending…' : 'Include Trending'}
              </span>
              <span
                className="w-8 h-4 rounded-full flex items-center transition-all shrink-0"
                style={{ background: includeTrending ? '#1C3829' : 'var(--border)', padding: '2px' }}
              >
                <span
                  className="w-3 h-3 rounded-full bg-white transition-all"
                  style={{ transform: includeTrending ? 'translateX(16px)' : 'translateX(0)' }}
                />
              </span>
            </button>
          )}

          {error && (
            <p className="text-xs px-3 py-2 rounded-lg" style={{ background: 'rgba(248, 113, 113, 0.1)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}>
              {error}
            </p>
          )}

          {/* Generate Button */}
          {isGenerating ? (
            <button
              onClick={handleStop}
              className="w-full py-2.5 rounded-lg text-sm font-medium transition-all"
              style={{ background: 'rgba(248, 113, 113, 0.15)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}
            >
              Stop Generating
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={!topic.trim()}
              className="w-full py-2.5 rounded-lg text-sm font-semibold btn-press"
              style={{
                background: topic.trim() ? 'linear-gradient(135deg, #1C3829, #2D5233)' : 'var(--surface)',
                color: topic.trim() ? 'white' : 'var(--text-muted)',
                cursor: topic.trim() ? 'pointer' : 'not-allowed',
                boxShadow: topic.trim() ? '0 4px 15px rgba(28, 56, 41, 0.3)' : 'none',
              }}
            >
              Generate Hooks
            </button>
          )}
        </div>
      </div>

      {/* ── Right: Output ── */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Streaming */}
        {isGenerating && streamText && (
          <div
            className="rounded-xl p-4 mb-4"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <p className="text-xs font-medium mb-2" style={{ color: '#4A7A56' }}>Generating...</p>
            <p className="text-sm leading-relaxed streaming-cursor prose-output" style={{ color: 'var(--text-primary)' }}>
              {streamText}
            </p>
          </div>
        )}

        {/* Loading placeholder */}
        {isGenerating && !streamText && (
          <div className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
            <div className="w-4 h-4 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
            Crafting your hooks...
          </div>
        )}

        {/* Results */}
        {!isGenerating && hooks.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                {hooks.length} hooks generated for <span style={{ color: '#4A7A56' }}>{topic}</span>
              </p>
              {savedNotice && (
                <span className="text-xs px-2 py-1 rounded" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#4ade80' }}>
                  Saved to Library
                </span>
              )}
            </div>
            <div className="flex flex-col gap-3">
              {hooks.map((hook, i) => (
                <HookCard
                  key={i}
                  text={hook}
                  index={i}
                  onSave={(text) => setSaveTarget(text)}
                />
              ))}
            </div>
          </>
        )}

        {/* Empty state */}
        {!isGenerating && hooks.length === 0 && !streamText && (
          <div className="h-full flex flex-col items-center justify-center text-center" style={{ color: 'var(--text-muted)' }}>
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'rgba(28, 56, 41, 0.1)', border: '1px solid rgba(28, 56, 41, 0.2)' }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1C3829" strokeWidth="1.5">
                <path d="M12 2a4 4 0 0 1 4 4v4"/>
                <path d="M16 10a4 4 0 0 1-4 4H8a4 4 0 0 0-4 4v0a4 4 0 0 0 4 4h8"/>
                <path d="M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"/>
              </svg>
            </div>
            <p className="text-base font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>No hooks yet</p>
            <p className="text-sm">Enter your topic and click Generate Hooks</p>
          </div>
        )}
      </div>

      {/* Save Modal */}
      {saveTarget && (
        <SaveModal
          hook={saveTarget}
          onSave={() => setSavedNotice(true)}
          onClose={() => setSaveTarget(null)}
        />
      )}
    </div>
  )
}
