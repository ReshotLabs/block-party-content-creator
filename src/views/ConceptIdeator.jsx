import { useState, useRef } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const PLATFORMS = ['TikTok', 'Instagram Reels', 'Both']
const LENGTHS   = ['15s', '30s', '60s']
const ANGLES    = [
  'Gameplay Showcase',
  'Social Proof',
  'Challenge',
  'Reaction',
  'Tutorial',
  'Behind the Scenes',
]

const EFFORT_STYLES = {
  'Easy':             { bg: 'rgba(74, 222, 128, 0.12)',  color: '#4ade80',  border: 'rgba(74, 222, 128, 0.3)'  },
  'Medium':           { bg: 'rgba(251, 191, 36, 0.12)',  color: '#fbbf24',  border: 'rgba(251, 191, 36, 0.3)'  },
  'Needs production': { bg: 'rgba(248, 113, 113, 0.12)', color: '#f87171',  border: 'rgba(248, 113, 113, 0.3)' },
}

const SYSTEM_PROMPT = `You are an expert short-form video strategist specializing in mobile gaming content for TikTok and Instagram Reels. You create highly specific, production-ready video concepts that are native to each platform.

Output exactly 3 concepts using this format (no extra commentary before or after):

---
TITLE: [punchy, specific concept title]
LOGLINE: [one sentence — what this video is and why it works]
VISUAL STRUCTURE:
1. [what the camera shows, first shot/moment]
2. [second beat]
3. [third beat]
4. [fourth beat — add more if needed]
ON-SCREEN TEXT: [exact captions or text overlays to use]
AUDIO STYLE: [trending sound / voiceover / native game audio / specific vibe]
EFFORT: [Easy OR Medium OR Needs production]
---

Be highly specific. Reference real TikTok/IG content patterns. Make it feel filmable tomorrow.`

// ─── Parse Concepts ───────────────────────────────────────────────────────────

function parseConcepts(text) {
  const blocks = text.split('---').map((b) => b.trim()).filter(Boolean)
  return blocks.map((block) => {
    const get = (key) => {
      const match = block.match(new RegExp(`${key}:\\s*(.+?)(?=\\n[A-Z][A-Z\\s-]*:|$)`, 's'))
      return match ? match[1].trim() : ''
    }
    return {
      title:           get('TITLE'),
      logline:         get('LOGLINE'),
      visualStructure: get('VISUAL STRUCTURE'),
      onScreenText:    get('ON-SCREEN TEXT'),
      audioStyle:      get('AUDIO STYLE'),
      effort:          get('EFFORT'),
    }
  }).filter((c) => c.title)
}

// ─── Pill Button ──────────────────────────────────────────────────────────────

function Pill({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className="py-1.5 px-3 rounded-lg text-xs font-medium transition-all"
      style={{
        background: active ? 'rgba(28, 56, 41, 0.2)' : 'var(--app-bg)',
        color:      active ? '#4A7A56' : 'var(--text-secondary)',
        border:     `1px solid ${active ? 'rgba(28, 56, 41, 0.4)' : 'var(--border)'}`,
      }}
    >
      {label}
    </button>
  )
}

// ─── Concept Card ─────────────────────────────────────────────────────────────

function ConceptCard({ concept, index, onSave, onTurnIntoScript, savedId }) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied]     = useState(false)
  const effortStyle = EFFORT_STYLES[concept.effort] || EFFORT_STYLES['Medium']

  const fullText = [
    `Title: ${concept.title}`,
    `Logline: ${concept.logline}`,
    `\nVisual Structure:\n${concept.visualStructure}`,
    `\nOn-Screen Text: ${concept.onScreenText}`,
    `Audio Style: ${concept.audioStyle}`,
    `Effort: ${concept.effort}`,
  ].join('\n')

  async function handleCopy(e) {
    e.stopPropagation()
    await navigator.clipboard.writeText(fullText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="rounded-xl overflow-visible"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        animation: `slideUp 0.3s ease both`,
        animationDelay: `${index * 80}ms`,
      }}
    >
      {/* Header */}
      <button
        className="w-full text-left px-5 py-4 flex items-start gap-3 transition-colors"
        style={{ background: 'transparent' }}
        onClick={() => setExpanded(!expanded)}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface-hover)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
      >
        <span
          className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold mt-0.5"
          style={{ background: 'rgba(28, 56, 41, 0.15)', color: '#4A7A56' }}
        >
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ background: effortStyle.bg, color: effortStyle.color, border: `1px solid ${effortStyle.border}` }}
            >
              {concept.effort || 'Medium'}
            </span>
          </div>
          <h3 className="font-semibold text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>
            {concept.title}
          </h3>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)',
            display: '-webkit-box', WebkitLineClamp: expanded ? 'none' : 2,
            WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {concept.logline}
          </p>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          style={{ color: 'var(--text-muted)', transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s', flexShrink: 0, marginTop: '2px' }}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {/* Expanded */}
      {expanded && (
        <div className="px-5 pb-5 border-t flex flex-col gap-4" style={{ borderColor: 'var(--border)', paddingTop: '16px' }}>

          {concept.visualStructure && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--text-muted)' }}>Visual Structure</p>
              <div className="flex flex-col gap-1">
                {concept.visualStructure.split('\n').filter(Boolean).map((line, i) => (
                  <div key={i} className="flex gap-2 text-sm" style={{ color: 'var(--text-primary)' }}>
                    <span style={{ color: '#4A7A56', fontWeight: 600, flexShrink: 0 }}>{line.match(/^\d+\./) ? '' : `${i + 1}.`}</span>
                    <span>{line.replace(/^\d+\.\s*/, '')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {concept.onScreenText && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--text-muted)' }}>On-Screen Text</p>
              <p className="text-sm px-3 py-2 rounded-lg italic"
                style={{ background: 'rgba(28, 56, 41, 0.06)', border: '1px solid rgba(28, 56, 41, 0.15)', color: 'var(--text-primary)' }}>
                "{concept.onScreenText}"
              </p>
            </div>
          )}

          {concept.audioStyle && (
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4A7A56" strokeWidth="2">
                <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
              </svg>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{concept.audioStyle}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <button
              onClick={() => onTurnIntoScript(concept)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: 'linear-gradient(135deg, #1C3829, #2D5233)',
                color: 'white',
                boxShadow: '0 2px 8px rgba(28, 56, 41, 0.25)',
              }}
            >
              Turn into Script
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
              </svg>
            </button>

            <button
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium btn-press${copied ? ' animate-copy-bounce' : ''}`}
              style={{
                background: copied ? 'rgba(74, 222, 128, 0.12)' : 'var(--surface-hover)',
                color: copied ? '#4ade80' : 'var(--text-secondary)',
                border: `1px solid ${copied ? 'rgba(74, 222, 128, 0.3)' : 'var(--border)'}`,
              }}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>

            {window.electronAPI && (
              <button
                onClick={() => onSave(concept)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium btn-press${copied ? ' animate-copy-bounce' : ''}`}
                style={{
                  background: savedId === concept.title ? 'rgba(74, 222, 128, 0.12)' : 'var(--surface-hover)',
                  color: savedId === concept.title ? '#4ade80' : 'var(--text-secondary)',
                  border: `1px solid ${savedId === concept.title ? 'rgba(74, 222, 128, 0.3)' : 'var(--border)'}`,
                }}
              >
                {savedId === concept.title ? 'Saved!' : 'Save to Library'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ConceptIdeator({ onTurnIntoScript }) {
  const [platform, setPlatform] = useState('TikTok')
  const [length, setLength]     = useState('30s')
  const [angle, setAngle]       = useState('Gameplay Showcase')
  const [vibe, setVibe]         = useState('')
  const [concepts, setConcepts] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [streamText, setStreamText]     = useState('')
  const [error, setError]               = useState('')
  const [savedNotice, setSavedNotice]   = useState('')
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
    return `\n\nCURRENTLY TRENDING ON TIKTOK:\nSounds:\n${sounds}\nHashtags:\n${tags}\nSuggest audio style based on these trends.`
  }

  function buildPrompt() {
    return `Generate 3 video concepts for the following brief:

Platform: ${platform}
Video length: ${length}
Content angle: ${angle}
${vibe ? `Trending vibe / audio direction: ${vibe}` : ''}

Make each concept specific and immediately filmable. Tailor everything to the ${platform} audience and the ${length} format.`
  }

  async function handleGenerate() {
    setError('')
    setConcepts([])
    setStreamText('')
    setIsGenerating(true)
    abortRef.current = false

    try {
      if (window.electronAPI) {
        let fullText = ''
        window.electronAPI.ai.stream(
          { prompt: buildPrompt() + buildTrendingContext(), systemPrompt: SYSTEM_PROMPT, maxTokens: 2048 },
          (chunk) => {
            if (abortRef.current) return
            fullText += chunk
            setStreamText(fullText)
          },
          () => {
            if (abortRef.current) return
            setConcepts(parseConcepts(fullText))
            setStreamText('')
            setIsGenerating(false)
          },
          (errMsg) => {
            setError(errMsg || 'Generation failed.')
            setStreamText('')
            setIsGenerating(false)
          }
        )
      }
    } catch (err) {
      setError(err.message || 'Generation failed.')
      setIsGenerating(false)
    }
  }

  function handleStop() {
    abortRef.current = true
    setIsGenerating(false)
    if (streamText) setConcepts(parseConcepts(streamText))
    setStreamText('')
  }

  async function handleSave(concept) {
    if (!window.electronAPI) return
    await window.electronAPI.library.save({
      type: 'concept',
      title: concept.title,
      content: [
        `Logline: ${concept.logline}`,
        `\nVisual Structure:\n${concept.visualStructure}`,
        `\nOn-Screen Text: ${concept.onScreenText}`,
        `Audio Style: ${concept.audioStyle}`,
        `Effort: ${concept.effort}`,
      ].join('\n'),
      metadata: { platform, length, angle },
    })
    setSavedNotice(concept.title)
    setTimeout(() => setSavedNotice(''), 3000)
  }

  return (
    <div className="flex h-full" style={{ background: 'var(--app-bg)' }}>

      {/* ── Controls ── */}
      <div className="w-72 shrink-0 flex flex-col border-r overflow-y-auto"
        style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--border)' }}>
        <div className="p-5">
          <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Concept Ideator</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Generate ready-to-film short-form video concepts</p>
        </div>

        <div className="px-4 pb-6 flex flex-col gap-5">

          {/* Platform */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Platform</label>
            <div className="flex gap-1.5">
              {PLATFORMS.map((p) => (
                <Pill key={p} label={p} active={platform === p} onClick={() => setPlatform(p)} />
              ))}
            </div>
          </div>

          {/* Length */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Video Length</label>
            <div className="flex gap-1.5">
              {LENGTHS.map((l) => (
                <Pill key={l} label={l} active={length === l} onClick={() => setLength(l)} />
              ))}
            </div>
          </div>

          {/* Angle */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Content Angle</label>
            <div className="grid grid-cols-2 gap-1.5">
              {ANGLES.map((a) => (
                <Pill key={a} label={a} active={angle === a} onClick={() => setAngle(a)} />
              ))}
            </div>
          </div>

          {/* Trending vibe */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Trending Vibe / Audio <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <input
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              placeholder="e.g. chaotic reaction style, Hozier vibe..."
              value={vibe}
              onChange={(e) => setVibe(e.target.value)}
            />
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
            <p className="text-xs px-3 py-2 rounded-lg"
              style={{ background: 'rgba(248, 113, 113, 0.1)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}>
              {error}
            </p>
          )}

          {isGenerating ? (
            <button
              onClick={handleStop}
              className="w-full py-2.5 rounded-lg text-sm font-medium"
              style={{ background: 'rgba(248, 113, 113, 0.12)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}
            >
              Stop Generating
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              className="w-full py-2.5 rounded-lg text-sm font-semibold btn-press"
              style={{
                background: 'linear-gradient(135deg, #1C3829, #2D5233)',
                color: 'white',
                boxShadow: '0 4px 15px rgba(28, 56, 41, 0.3)',
              }}
            >
              Generate Concepts
            </button>
          )}
        </div>
      </div>

      {/* ── Output ── */}
      <div className="flex-1 overflow-y-auto p-6">
        {isGenerating && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
              <div className="w-4 h-4 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
              Generating concepts...
            </div>
            {streamText && (
              <div className="rounded-xl p-4" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <p className="text-sm leading-relaxed streaming-cursor prose-output" style={{ color: 'var(--text-primary)' }}>
                  {streamText}
                </p>
              </div>
            )}
          </div>
        )}

        {!isGenerating && concepts.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                3 concepts · <span style={{ color: '#4A7A56' }}>{platform} · {length} · {angle}</span>
              </p>
              {savedNotice && (
                <span className="text-xs px-2 py-1 rounded" style={{ background: 'rgba(74, 222, 128, 0.1)', color: '#4ade80' }}>
                  Saved!
                </span>
              )}
            </div>
            <div className="flex flex-col gap-3">
              {concepts.map((c, i) => (
                <ConceptCard
                  key={i}
                  concept={c}
                  index={i}
                  onSave={handleSave}
                  onTurnIntoScript={onTurnIntoScript}
                  savedId={savedNotice}
                />
              ))}
            </div>
          </>
        )}

        {!isGenerating && concepts.length === 0 && !streamText && (
          <div className="h-full flex flex-col items-center justify-center text-center" style={{ color: 'var(--text-muted)' }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'rgba(28, 56, 41, 0.08)', border: '1px solid rgba(28, 56, 41, 0.18)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1C3829" strokeWidth="1.5">
                <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/>
                <line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
            </div>
            <p className="text-base font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>No concepts yet</p>
            <p className="text-sm">Pick a platform, length, and angle — then generate</p>
          </div>
        )}
      </div>
    </div>
  )
}
