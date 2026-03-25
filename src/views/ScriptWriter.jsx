import { useState, useRef, useEffect } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const LENGTHS = ['15s', '30s', '60s']

const PRESENTER_STYLES = [
  { value: 'talking-head', label: 'Talking Head' },
  { value: 'voiceover',    label: 'Voiceover'    },
  { value: 'text-only',    label: 'Text Only'    },
  { value: 'mixed',        label: 'Mixed'        },
]

const TONES = [
  { value: 'casual',       label: 'Casual'       },
  { value: 'energetic',    label: 'Energetic'    },
  { value: 'deadpan',      label: 'Deadpan'      },
  { value: 'storytelling', label: 'Storytelling' },
]

const CTAS = [
  { value: 'download',  label: 'Download the game' },
  { value: 'comment',   label: 'Comment engagement' },
  { value: 'follow',    label: 'Follow / Subscribe' },
  { value: 'duet',      label: 'Duet Challenge'     },
]

const SYSTEM_PROMPT = `You are an expert short-form scriptwriter for TikTok and Instagram Reels, specializing in mobile game promotion. You write punchy, natural-sounding scripts built for short attention spans.

Format the script with timestamps like this:

ESTIMATED RUNTIME: [Xs]

[0:00–0:03] HOOK
[spoken line or action]
📱 ON-SCREEN: [exact text overlay]
🎬 B-ROLL: [visual note if needed]

[0:03–0:XX] BODY
[scene by scene, each beat on its own line]
📱 ON-SCREEN: [text overlays]
🎬 B-ROLL: [visual notes]

[0:XX–0:XX] CTA
[closing line]
📱 ON-SCREEN: [CTA text overlay]

Keep it tight. Every second counts. Write exactly for the requested length.`

// ─── Helpers ──────────────────────────────────────────────────────────────────

function wordStats(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return { words }
}

function conceptToSummary(concept) {
  if (!concept) return ''
  return [
    concept.title,
    concept.logline && `Logline: ${concept.logline}`,
    concept.visualStructure && `Visual structure:\n${concept.visualStructure}`,
    concept.onScreenText && `On-screen text: ${concept.onScreenText}`,
    concept.audioStyle && `Audio style: ${concept.audioStyle}`,
  ].filter(Boolean).join('\n')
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

// ─── Script Section ───────────────────────────────────────────────────────────

function ScriptSection({ title, timestamp, content }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        <div className="px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wide"
          style={{ background: 'rgba(28, 56, 41, 0.15)', color: '#4A7A56' }}>
          {title}
        </div>
        {timestamp && (
          <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{timestamp}</span>
        )}
      </div>
      <div className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
        {content.split('\n').map((line, i) => {
          if (line.startsWith('📱 ON-SCREEN:')) {
            return (
              <div key={i} className="flex gap-2 my-1 px-2.5 py-1.5 rounded-lg italic"
                style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}>
                <span>📱</span><span>{line.replace('📱 ON-SCREEN:', '').trim()}</span>
              </div>
            )
          }
          if (line.startsWith('🎬 B-ROLL:')) {
            return (
              <div key={i} className="flex gap-2 my-1 px-2.5 py-1.5 rounded-lg"
                style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>
                <span>🎬</span><span>{line.replace('🎬 B-ROLL:', '').trim()}</span>
              </div>
            )
          }
          return <p key={i} className={line.trim() ? '' : 'h-2'}>{line}</p>
        })}
      </div>
    </div>
  )
}

// ─── Parse Script ─────────────────────────────────────────────────────────────

function parseScript(text) {
  const runtime = text.match(/ESTIMATED RUNTIME:\s*(.+)/i)?.[1]?.trim() || null
  const sectionRegex = /\[(\d+:\d+–\d+:\d+|\d+:\d+-\d+:\d+)\]\s*(HOOK|BODY|CTA)([\s\S]*?)(?=\[\d+:\d+[–-]\d+:\d+\]|$)/gi
  const sections = []
  let match
  while ((match = sectionRegex.exec(text)) !== null) {
    sections.push({ timestamp: match[1], title: match[2], content: match[3].trim() })
  }
  if (sections.length === 0) {
    return { runtime, sections: [{ title: 'SCRIPT', timestamp: null, content: text }] }
  }
  return { runtime, sections }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ScriptWriter({ initialConcept }) {
  const [concept, setConcept]       = useState(() => conceptToSummary(initialConcept))
  const [length, setLength]         = useState('30s')
  const [presenterStyle, setPresenterStyle] = useState('talking-head')
  const [tone, setTone]             = useState('casual')
  const [cta, setCta]               = useState('download')
  const [script, setScript]         = useState('')
  const [parsed, setParsed]         = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [streamText, setStreamText] = useState('')
  const [error, setError]           = useState('')
  const [copied, setCopied]         = useState(false)
  const [saved, setSaved]           = useState(false)
  const [activeTab, setActiveTab]   = useState('formatted')
  const abortRef = useRef(false)

  // Pre-fill when navigated from Concept Ideator
  useEffect(() => {
    if (initialConcept) setConcept(conceptToSummary(initialConcept))
  }, [initialConcept])

  const ctaLabel = CTAS.find((c) => c.value === cta)?.label || cta
  const presenterLabel = PRESENTER_STYLES.find((s) => s.value === presenterStyle)?.label || presenterStyle
  const toneLabel = TONES.find((t) => t.value === tone)?.label || tone

  function buildPrompt() {
    return `Write a complete ${length} script for TikTok / Instagram Reels.

Video concept / summary:
${concept || '(none provided — create something compelling based on the brand context)'}

Presenter style: ${presenterLabel}
Tone: ${toneLabel}
Call to action: ${ctaLabel}
Target length: ${length}

Make every word count. The hook must land in the first 2 seconds.`
  }

  async function handleGenerate() {
    setError('')
    setScript('')
    setParsed(null)
    setStreamText('')
    setIsGenerating(true)
    abortRef.current = false

    try {
      if (window.electronAPI) {
        let fullText = ''
        window.electronAPI.ai.stream(
          { prompt: buildPrompt(), systemPrompt: SYSTEM_PROMPT, maxTokens: 1500 },
          (chunk) => {
            if (abortRef.current) return
            fullText += chunk
            setStreamText(fullText)
          },
          () => {
            if (abortRef.current) return
            const result = parseScript(fullText)
            setParsed(result)
            setScript(fullText)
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
    if (streamText) {
      setParsed(parseScript(streamText))
      setScript(streamText)
    }
    setStreamText('')
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(script)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleSave() {
    if (!window.electronAPI || !script) return
    const title = concept.split('\n')[0].slice(0, 80) || 'Untitled Script'
    await window.electronAPI.library.save({
      type: 'script',
      title,
      content: script,
      metadata: { length, presenterStyle, tone, cta },
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const stats = script ? wordStats(script) : null

  return (
    <div className="flex h-full" style={{ background: 'var(--app-bg)' }}>

      {/* ── Controls ── */}
      <div className="w-72 shrink-0 flex flex-col border-r overflow-y-auto"
        style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--border)' }}>
        <div className="p-5">
          <h1 className="text-lg font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Script Writer</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Ready-to-film scripts for TikTok & Reels</p>
        </div>

        <div className="px-4 pb-6 flex flex-col gap-5">

          {/* Concept summary */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Concept / Summary
              {initialConcept && (
                <span className="ml-2 px-1.5 py-0.5 rounded text-xs font-normal"
                  style={{ background: 'rgba(74, 222, 128, 0.12)', color: '#4ade80', border: '1px solid rgba(74, 222, 128, 0.25)' }}>
                  From Ideator
                </span>
              )}
            </label>
            <textarea
              className="w-full px-3 py-2 rounded-lg text-sm resize-none"
              style={{ background: 'var(--app-bg)', border: '1px solid var(--border)',
                color: 'var(--text-primary)', minHeight: '100px' }}
              placeholder="Describe the video concept, or leave blank to let AI decide based on your brand profile..."
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
            />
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

          {/* Presenter style */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Presenter Style</label>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESENTER_STYLES.map((s) => (
                <Pill key={s.value} label={s.label} active={presenterStyle === s.value} onClick={() => setPresenterStyle(s.value)} />
              ))}
            </div>
          </div>

          {/* Tone */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Tone</label>
            <div className="grid grid-cols-2 gap-1.5">
              {TONES.map((t) => (
                <Pill key={t.value} label={t.label} active={tone === t.value} onClick={() => setTone(t.value)} />
              ))}
            </div>
          </div>

          {/* CTA */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Call to Action</label>
            <div className="grid grid-cols-2 gap-1.5">
              {CTAS.map((c) => (
                <Pill key={c.value} label={c.label} active={cta === c.value} onClick={() => setCta(c.value)} />
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs px-3 py-2 rounded-lg"
              style={{ background: 'rgba(248, 113, 113, 0.1)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}>
              {error}
            </p>
          )}

          {isGenerating ? (
            <button onClick={handleStop} className="w-full py-2.5 rounded-lg text-sm font-medium"
              style={{ background: 'rgba(248, 113, 113, 0.12)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.3)' }}>
              Stop Generating
            </button>
          ) : (
            <button onClick={handleGenerate} className="w-full py-2.5 rounded-lg text-sm font-semibold btn-press"
              style={{
                background: 'linear-gradient(135deg, #1C3829, #2D5233)',
                color: 'white',
                boxShadow: '0 4px 15px rgba(28, 56, 41, 0.3)',
              }}>
              Write Script
            </button>
          )}
        </div>
      </div>

      {/* ── Output ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Toolbar */}
        {(script || isGenerating) && (
          <div className="shrink-0 flex items-center justify-between px-5 py-2.5 border-b"
            style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-3">
              {script && (
                <>
                  {['formatted', 'raw'].map((tab) => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                      className="text-xs font-medium px-3 py-1 rounded-md transition-all capitalize"
                      style={{
                        background: activeTab === tab ? 'rgba(28, 56, 41, 0.15)' : 'transparent',
                        color: activeTab === tab ? '#4A7A56' : 'var(--text-secondary)',
                      }}>
                      {tab}
                    </button>
                  ))}
                </>
              )}
              {parsed?.runtime && (
                <span className="text-xs font-mono px-2 py-0.5 rounded"
                  style={{ background: 'rgba(28, 56, 41, 0.1)', color: '#4A7A56' }}>
                  ⏱ {parsed.runtime}
                </span>
              )}
              {stats && (
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{stats.words} words</span>
              )}
            </div>

            {script && (
              <div className="flex items-center gap-2">
                {saved && <span className="text-xs px-2 py-1 rounded" style={{ background: 'rgba(74, 222, 128, 0.1)', color: '#4ade80' }}>Saved!</span>}
                <button onClick={handleCopy} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium btn-press${copied ? ' animate-copy-bounce' : ''}`}
                  style={{
                    background: copied ? 'rgba(74, 222, 128, 0.12)' : 'var(--surface)',
                    color: copied ? '#4ade80' : 'var(--text-secondary)',
                    border: `1px solid ${copied ? 'rgba(74, 222, 128, 0.3)' : 'var(--border)'}`,
                  }}>
                  {copied ? 'Copied!' : 'Copy Script'}
                </button>
                {window.electronAPI && (
                  <button onClick={handleSave} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--surface)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                    Save to Library
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isGenerating && (
            <div>
              <div className="flex items-center gap-3 text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                <div className="w-4 h-4 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
                Writing your script...
              </div>
              {streamText && (
                <div className="rounded-xl p-5" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <p className="text-sm leading-relaxed streaming-cursor prose-output" style={{ color: 'var(--text-primary)' }}>
                    {streamText}
                  </p>
                </div>
              )}
            </div>
          )}

          {!isGenerating && parsed && activeTab === 'formatted' && (
            <div className="rounded-xl p-6 max-w-2xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              {parsed.sections.map((section, i) => (
                <ScriptSection key={i} title={section.title} timestamp={section.timestamp} content={section.content} />
              ))}
            </div>
          )}

          {!isGenerating && script && activeTab === 'raw' && (
            <div className="rounded-xl p-6 max-w-2xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <pre className="text-sm leading-relaxed whitespace-pre-wrap font-sans" style={{ color: 'var(--text-primary)' }}>
                {script}
              </pre>
            </div>
          )}

          {!isGenerating && !script && (
            <div className="h-full flex flex-col items-center justify-center text-center" style={{ color: 'var(--text-muted)' }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(28, 56, 41, 0.08)', border: '1px solid rgba(28, 56, 41, 0.18)' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1C3829" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
              </div>
              <p className="text-base font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>No script yet</p>
              <p className="text-sm mb-1">Configure your options and hit Write Script</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Or use <span style={{ color: '#4A7A56' }}>Turn into Script →</span> from the Concept Ideator
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
