import { app, BrowserWindow, ipcMain, shell, dialog } from 'electron'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createRequire } from 'module'
import { config } from 'dotenv'
import { readFile } from 'fs/promises'
import * as https from 'https'

const require = createRequire(import.meta.url)
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Load environment variables
config({ path: join(__dirname, '..', '.env') })

const isDev = process.env.NODE_ENV === 'development'

// Database setup
let db = null
function initDatabase() {
  try {
    const Database = require('better-sqlite3')
    const dbPath = join(app.getPath('userData'), 'content-creator.db')
    db = new Database(dbPath)

    db.exec(`
      CREATE TABLE IF NOT EXISTS library (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        metadata TEXT,
        status TEXT DEFAULT 'idea',
        favorite INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        context TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `)

    // Migrate: add status/favorite columns if they don't exist yet
    const cols = db.prepare("PRAGMA table_info(library)").all().map(c => c.name)
    if (!cols.includes('status'))   db.exec("ALTER TABLE library ADD COLUMN status TEXT DEFAULT 'idea'")
    if (!cols.includes('favorite')) db.exec("ALTER TABLE library ADD COLUMN favorite INTEGER DEFAULT 0")

    // Migrate: if old single brandContext exists, move it into a profile
    const oldName    = db.prepare("SELECT value FROM settings WHERE key = 'brandProfileName'").get()?.value
    const oldContext = db.prepare("SELECT value FROM settings WHERE key = 'brandContext'").get()?.value
    const profileCount = db.prepare('SELECT COUNT(*) as c FROM profiles').get().c
    if (profileCount === 0 && oldContext?.trim()) {
      const result = db.prepare('INSERT INTO profiles (name, context) VALUES (?, ?)').run(oldName || 'Block Party', oldContext)
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('activeProfileId', String(result.lastInsertRowid))
    }

    console.log('Database initialized at:', dbPath)
  } catch (err) {
    console.error('Database initialization failed:', err)
  }
}

// Window management
let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1C3829',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(join(__dirname, '..', 'dist', 'index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

// App lifecycle
app.whenReady().then(() => {
  initDatabase()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ─── IPC: Settings ────────────────────────────────────────────────────────────

ipcMain.handle('settings:get', (_event, key) => {
  if (!db) return null
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
  return row ? row.value : null
})

ipcMain.handle('settings:set', (_event, key, value) => {
  if (!db) return false
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
  return true
})

ipcMain.handle('settings:getAll', () => {
  if (!db) return {}
  const rows = db.prepare('SELECT key, value FROM settings').all()
  return Object.fromEntries(rows.map((r) => [r.key, r.value]))
})

// ─── IPC: Library ─────────────────────────────────────────────────────────────

ipcMain.handle('library:save', (_event, { type, title, content, metadata }) => {
  if (!db) return null
  const result = db
    .prepare(
      'INSERT INTO library (type, title, content, metadata) VALUES (?, ?, ?, ?)'
    )
    .run(type, title, content, JSON.stringify(metadata || {}))
  return result.lastInsertRowid
})

ipcMain.handle('library:getAll', (_event, type) => {
  if (!db) return []
  const query = type
    ? 'SELECT * FROM library WHERE type = ? ORDER BY created_at DESC'
    : 'SELECT * FROM library ORDER BY created_at DESC'
  const rows = type
    ? db.prepare(query).all(type)
    : db.prepare(query).all()
  return rows.map((r) => ({ ...r, metadata: JSON.parse(r.metadata || '{}') }))
})

ipcMain.handle('library:delete', (_event, id) => {
  if (!db) return false
  db.prepare('DELETE FROM library WHERE id = ?').run(id)
  return true
})

ipcMain.handle('library:updateStatus', (_event, { id, status }) => {
  if (!db) return false
  db.prepare('UPDATE library SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id)
  return true
})

ipcMain.handle('library:toggleFavorite', (_event, id) => {
  if (!db) return false
  db.prepare('UPDATE library SET favorite = CASE WHEN favorite = 1 THEN 0 ELSE 1 END WHERE id = ?').run(id)
  const row = db.prepare('SELECT favorite FROM library WHERE id = ?').get(id)
  return !!row?.favorite
})

ipcMain.handle('library:update', (_event, { id, title, content }) => {
  if (!db) return false
  db
    .prepare(
      'UPDATE library SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    )
    .run(title, content, id)
  return true
})

ipcMain.handle('ai:hasApiKey', () => {
  const fromEnv = !!process.env.OPENROUTER_API_KEY
  const fromDb = !!(db && db.prepare("SELECT value FROM settings WHERE key = 'apiKey'").get()?.value)
  return fromEnv || fromDb
})

// ─── IPC: File Dialog ─────────────────────────────────────────────────────────

ipcMain.handle('dialog:openFile', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Brand Knowledge',
    buttonLabel: 'Import',
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md', 'markdown'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile'],
  })
  if (canceled || !filePaths.length) return null
  const content = await readFile(filePaths[0], 'utf-8')
  return content
})

// ─── IPC: Profiles ────────────────────────────────────────────────────────────

ipcMain.handle('profiles:getAll', () => {
  if (!db) return []
  return db.prepare('SELECT * FROM profiles ORDER BY created_at ASC').all()
})

ipcMain.handle('profiles:create', (_event, { name, context }) => {
  if (!db) return null
  const result = db.prepare('INSERT INTO profiles (name, context) VALUES (?, ?)').run(name, context || '')
  return db.prepare('SELECT * FROM profiles WHERE id = ?').get(result.lastInsertRowid)
})

ipcMain.handle('profiles:update', (_event, { id, name, context }) => {
  if (!db) return false
  db.prepare('UPDATE profiles SET name = ?, context = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(name, context, id)
  return true
})

ipcMain.handle('profiles:delete', (_event, id) => {
  if (!db) return false
  db.prepare('DELETE FROM profiles WHERE id = ?').run(id)
  // Clear active profile if it was this one
  const active = db.prepare("SELECT value FROM settings WHERE key = 'activeProfileId'").get()
  if (active?.value === String(id)) {
    db.prepare("DELETE FROM settings WHERE key = 'activeProfileId'").run()
  }
  return true
})

ipcMain.handle('profiles:setActive', (_event, id) => {
  if (!db) return false
  if (id === null || id === undefined) {
    db.prepare("DELETE FROM settings WHERE key = 'activeProfileId'").run()
  } else {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('activeProfileId', String(id))
  }
  return true
})

ipcMain.handle('profiles:getActive', () => {
  if (!db) return null
  const row = db.prepare("SELECT value FROM settings WHERE key = 'activeProfileId'").get()
  if (!row?.value) return null
  return db.prepare('SELECT * FROM profiles WHERE id = ?').get(Number(row.value)) || null
})

// ─── IPC: Claude AI ───────────────────────────────────────────────────────────

function getBrandContext() {
  if (!db) return ''
  const activeRow = db.prepare("SELECT value FROM settings WHERE key = 'activeProfileId'").get()
  if (!activeRow?.value) return ''
  const profile = db.prepare('SELECT context FROM profiles WHERE id = ?').get(Number(activeRow.value))
  return profile?.context?.trim() || ''
}

function buildSystemPrompt(systemPrompt) {
  const brandContext = getBrandContext()
  if (!brandContext) return systemPrompt || 'You are a helpful content creation assistant.'
  return `${systemPrompt || 'You are a helpful content creation assistant.'}

---
BRAND KNOWLEDGE BASE (use this to make all output specific to this product):
${brandContext}
---`
}

function getOpenRouterClient() {
  const apiKey =
    process.env.OPENROUTER_API_KEY ||
    (db ? db.prepare("SELECT value FROM settings WHERE key = 'apiKey'").get()?.value : null)

  if (!apiKey) throw new Error('No API key configured. Add your OpenRouter API key in Settings.')

  const OpenAI = require('openai')
  return new OpenAI.default({
    apiKey,
    baseURL: 'https://openrouter.ai/api/v1',
    defaultHeaders: {
      'HTTP-Referer': 'app://block-party-content-creator',
      'X-Title': 'Block Party Content Creator',
    },
  })
}

function getModel() {
  if (!db) return 'anthropic/claude-sonnet-4-5'
  const row = db.prepare("SELECT value FROM settings WHERE key = 'model'").get()
  let model = row?.value || 'anthropic/claude-sonnet-4-5'
  // Fix legacy values missing the provider prefix
  if (model && !model.includes('/')) model = 'anthropic/' + model
  return model
}

ipcMain.handle('ai:generate', async (_event, { prompt, systemPrompt, maxTokens }) => {
  const client = getOpenRouterClient()

  const response = await client.chat.completions.create({
    model: getModel(),
    max_tokens: maxTokens || 1024,
    messages: [
      { role: 'system', content: buildSystemPrompt(systemPrompt) },
      { role: 'user', content: prompt },
    ],
  })

  return response.choices[0]?.message?.content || ''
})

ipcMain.handle('ai:stream', async (event, { prompt, systemPrompt, maxTokens }) => {
  try {
    const client = getOpenRouterClient()

    const stream = await client.chat.completions.create({
      model: getModel(),
      max_tokens: maxTokens || 2048,
      stream: true,
      messages: [
        { role: 'system', content: buildSystemPrompt(systemPrompt) },
        { role: 'user', content: prompt },
      ],
    })

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content
      if (text) event.sender.send('ai:stream:chunk', text)
    }

    event.sender.send('ai:stream:done')
    return true
  } catch (err) {
    event.sender.send('ai:stream:error', err?.message || 'Generation failed')
    return false
  }
})

// ─── IPC: Trending (Serper) ───────────────────────────────────────────────────

function getSerperKey() {
  const fromEnv = process.env.SERPER_API_KEY
  const fromDb = db ? db.prepare("SELECT value FROM settings WHERE key = 'serperKey'").get()?.value : null
  return fromEnv || fromDb || null
}

function serperSearch(query, apiKey) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ q: query, num: 8, gl: 'us' })
    const req = https.request({
      hostname: 'google.serper.dev',
      path: '/search',
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = ''
      res.on('data', (chunk) => { data += chunk })
      res.on('end', () => {
        try { resolve(JSON.parse(data)) }
        catch (e) { reject(new Error('Invalid JSON from Serper')) }
      })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

ipcMain.handle('trending:fetch', async (_event, niche) => {
  const apiKey = getSerperKey()
  if (!apiKey) throw new Error('No Serper API key. Add it in Settings.')

  const now = new Date()
  const month = now.toLocaleString('en-US', { month: 'long' })
  const year = now.getFullYear()
  const nicheStr = niche ? niche.trim() : ''

  const soundsQuery = nicheStr
    ? `TikTok trending audio sounds "${nicheStr}" ${year}`
    : `trending TikTok sounds ${month} ${year}`

  const hashtagsQuery = nicheStr
    ? `best TikTok hashtags "${nicheStr}" ${year} viral`
    : `trending TikTok hashtags ${month} ${year}`

  const [soundsRes, hashtagsRes] = await Promise.all([
    serperSearch(soundsQuery, apiKey),
    serperSearch(hashtagsQuery, apiKey),
  ])

  function extractResults(res) {
    const organic    = res.organic    || []
    const topStories = res.topStories || []
    const news       = res.news       || []
    const combined   = [...organic, ...topStories, ...news]
    return combined.slice(0, 8).map((r) => ({
      title:   r.title   || '',
      snippet: r.snippet || r.body || r.date || '',
      link:    r.link    || r.url  || '',
    })).filter((r) => r.title)
  }

  return {
    sounds:    extractResults(soundsRes),
    hashtags:  extractResults(hashtagsRes),
    fetchedAt: Date.now(),
  }
})

ipcMain.handle('trending:hasKey', () => !!getSerperKey())
