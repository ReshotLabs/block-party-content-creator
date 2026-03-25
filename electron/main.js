import { app, BrowserWindow, ipcMain, shell, dialog } from 'electron'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createRequire } from 'module'
import { config } from 'dotenv'
import { readFile } from 'fs/promises'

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
    `)

    // Migrate: add status/favorite columns if they don't exist yet
    const cols = db.prepare("PRAGMA table_info(library)").all().map(c => c.name)
    if (!cols.includes('status'))   db.exec("ALTER TABLE library ADD COLUMN status TEXT DEFAULT 'idea'")
    if (!cols.includes('favorite')) db.exec("ALTER TABLE library ADD COLUMN favorite INTEGER DEFAULT 0")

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

// ─── IPC: Claude AI ───────────────────────────────────────────────────────────

function getBrandContext() {
  if (!db) return ''
  const row = db.prepare("SELECT value FROM settings WHERE key = 'brandContext'").get()
  return row?.value?.trim() || ''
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
  return row?.value || 'anthropic/claude-sonnet-4-5'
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
