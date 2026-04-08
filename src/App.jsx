import { useState, useEffect } from 'react'
import HookGenerator from './views/HookGenerator.jsx'
import ConceptIdeator from './views/ConceptIdeator.jsx'
import ScriptWriter from './views/ScriptWriter.jsx'
import Library from './views/Library.jsx'
import BrandProfile from './views/BrandProfile.jsx'
import Trending from './views/Trending.jsx'
import Settings from './views/Settings.jsx'

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconHook() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a4 4 0 0 1 4 4v4" />
      <path d="M16 10a4 4 0 0 1-4 4H8a4 4 0 0 0-4 4v0a4 4 0 0 0 4 4h8" />
      <path d="M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" />
    </svg>
  )
}

function IconIdea() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4l3 3" />
    </svg>
  )
}

function IconScript() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  )
}

function IconLibrary() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3h7v18H3z" />
      <path d="M14 3h7v18h-7z" />
    </svg>
  )
}

function IconTrending() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  )
}

function IconBrand() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
      <line x1="9" y1="7" x2="15" y2="7"/>
      <line x1="9" y1="11" x2="15" y2="11"/>
      <line x1="9" y1="15" x2="12" y2="15"/>
    </svg>
  )
}

function IconSettings() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

// ─── Nav Items ────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { id: 'hooks',    label: 'Hook Generator',  Icon: IconHook     },
  { id: 'concepts', label: 'Concept Ideator', Icon: IconIdea     },
  { id: 'scripts',  label: 'Script Writer',   Icon: IconScript   },
  { id: 'library',  label: 'Library',         Icon: IconLibrary  },
  { id: 'trending', label: 'Trending',        Icon: IconTrending },
  { id: 'brand',    label: 'Brand Profile',   Icon: IconBrand    },
]

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ activeView, onNavigate, activeProfile }) {
  return (
    <aside
      className="flex flex-col w-56 shrink-0"
      style={{
        background: '#1C3829',
        height: '100vh',
      }}
    >
      {/* Title bar drag region + app name */}
      <div
        className="drag-region px-4 pt-8 pb-4"
        style={{ minHeight: '52px' }}
      >
        <div className="flex items-center gap-2 mt-1">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(245, 240, 229, 0.15)', border: '1px solid rgba(245, 240, 229, 0.25)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="font-semibold text-sm" style={{ color: '#F5F0E5' }}>
            Content Creator
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-2 overflow-y-auto">
        <p className="px-3 mb-2 text-xs font-medium uppercase tracking-wider" style={{ color: 'rgba(245, 240, 229, 0.4)' }}>
          Tools
        </p>
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeView === id
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 text-sm font-medium transition-all duration-150"
              style={{
                background: isActive ? 'rgba(245, 240, 229, 0.15)' : 'transparent',
                color: isActive ? '#F5F0E5' : 'rgba(245, 240, 229, 0.6)',
                border: isActive ? '1px solid rgba(245, 240, 229, 0.2)' : '1px solid transparent',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(245, 240, 229, 0.08)'
                  e.currentTarget.style.color = 'rgba(245, 240, 229, 0.9)'
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent'
                  e.currentTarget.style.color = 'rgba(245, 240, 229, 0.6)'
                }
              }}
            >
              <Icon />
              {label}
            </button>
          )
        })}
      </nav>

      {/* Active profile indicator */}
      {activeProfile !== undefined && (
        <div className="px-4 py-2.5" style={{ borderTop: '1px solid rgba(245, 240, 229, 0.1)' }}>
          <button
            onClick={() => onNavigate('brand')}
            className="w-full flex items-center gap-2 text-left transition-all rounded-lg px-2 py-1.5"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(245,240,229,0.07)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: activeProfile ? '#22c55e' : 'rgba(245,240,229,0.3)' }}
            />
            <span className="text-xs truncate" style={{ color: activeProfile ? 'rgba(245,240,229,0.85)' : 'rgba(245,240,229,0.4)' }}>
              {activeProfile ? activeProfile.name : 'No profile'}
            </span>
          </button>
        </div>
      )}

      {/* Settings at bottom */}
      <div className="px-2 py-3 border-t" style={{ borderColor: 'rgba(245, 240, 229, 0.12)' }}>
        <button
          onClick={() => onNavigate('settings')}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150"
          style={{
            background: activeView === 'settings' ? 'rgba(245, 240, 229, 0.15)' : 'transparent',
            color: activeView === 'settings' ? '#F5F0E5' : 'rgba(245, 240, 229, 0.6)',
            border: activeView === 'settings' ? '1px solid rgba(245, 240, 229, 0.2)' : '1px solid transparent',
          }}
          onMouseEnter={(e) => {
            if (activeView !== 'settings') {
              e.currentTarget.style.background = 'rgba(245, 240, 229, 0.08)'
              e.currentTarget.style.color = 'rgba(245, 240, 229, 0.9)'
            }
          }}
          onMouseLeave={(e) => {
            if (activeView !== 'settings') {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'rgba(245, 240, 229, 0.6)'
            }
          }}
        >
          <IconSettings />
          Settings
        </button>
      </div>
    </aside>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [activeView, setActiveView] = useState('hooks')
  const [scriptConcept, setScriptConcept] = useState(null)
  const [activeProfile, setActiveProfile] = useState(undefined) // undefined = not yet loaded

  function handleTurnIntoScript(concept) {
    setScriptConcept(concept)
    setActiveView('scripts')
  }

  // Check for API key on first load and redirect to settings if missing
  // Also load the active profile for the sidebar indicator
  useEffect(() => {
    async function init() {
      if (window.electronAPI) {
        const [hasKey, profile] = await Promise.all([
          window.electronAPI.ai.hasApiKey(),
          window.electronAPI.profiles.getActive(),
        ])
        if (!hasKey) setActiveView('settings')
        setActiveProfile(profile ?? null)
      }
    }
    init()
  }, [])

  function renderView() {
    switch (activeView) {
      case 'hooks':    return <HookGenerator />
      case 'concepts': return <ConceptIdeator onTurnIntoScript={handleTurnIntoScript} />
      case 'scripts':  return <ScriptWriter initialConcept={scriptConcept} />
      case 'library':  return <Library onNavigate={setActiveView} />
      case 'trending': return <Trending />
      case 'brand':    return <BrandProfile onActiveProfileChange={setActiveProfile} />
      case 'settings': return <Settings />
      default:         return <HookGenerator />
    }
  }

  return (
    <div className="flex" style={{ height: '100vh', background: 'var(--app-bg)' }}>
      <Sidebar activeView={activeView} onNavigate={setActiveView} activeProfile={activeProfile} />
      <main
        className="flex-1 overflow-hidden"
        style={{ height: '100vh' }}
      >
        <div key={activeView} className="animate-page-enter" style={{ height: '100%' }}>
          {renderView()}
        </div>
      </main>
    </div>
  )
}
