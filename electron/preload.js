import { contextBridge, ipcRenderer } from 'electron'

// ─── Settings API ─────────────────────────────────────────────────────────────
const settingsAPI = {
  get: (key) => ipcRenderer.invoke('settings:get', key),
  set: (key, value) => ipcRenderer.invoke('settings:set', key, value),
  getAll: () => ipcRenderer.invoke('settings:getAll'),
}

// ─── Library API ──────────────────────────────────────────────────────────────
const libraryAPI = {
  save: (item) => ipcRenderer.invoke('library:save', item),
  getAll: (type) => ipcRenderer.invoke('library:getAll', type),
  delete: (id) => ipcRenderer.invoke('library:delete', id),
  update: (item) => ipcRenderer.invoke('library:update', item),
  updateStatus: (id, status) => ipcRenderer.invoke('library:updateStatus', { id, status }),
  toggleFavorite: (id) => ipcRenderer.invoke('library:toggleFavorite', id),
}

// ─── AI API ───────────────────────────────────────────────────────────────────
const aiAPI = {
  hasApiKey: () => ipcRenderer.invoke('ai:hasApiKey'),
  generate: (params) => ipcRenderer.invoke('ai:generate', params),

  stream: (params, onChunk, onDone, onError) => {
    const chunkHandler = (_event, text) => onChunk(text)
    const doneHandler = () => {
      cleanup()
      onDone()
    }
    const errorHandler = (_event, message) => {
      cleanup()
      if (onError) onError(message)
    }

    function cleanup() {
      ipcRenderer.removeListener('ai:stream:chunk', chunkHandler)
      ipcRenderer.removeListener('ai:stream:done', doneHandler)
      ipcRenderer.removeListener('ai:stream:error', errorHandler)
    }

    ipcRenderer.on('ai:stream:chunk', chunkHandler)
    ipcRenderer.on('ai:stream:done', doneHandler)
    ipcRenderer.on('ai:stream:error', errorHandler)

    ipcRenderer.invoke('ai:stream', params).catch((err) => {
      cleanup()
      if (onError) onError(err?.message || 'Stream failed')
    })

    return cleanup
  },
}

// ─── Profiles API ─────────────────────────────────────────────────────────────
const profilesAPI = {
  getAll:    ()           => ipcRenderer.invoke('profiles:getAll'),
  create:    (data)       => ipcRenderer.invoke('profiles:create', data),
  update:    (data)       => ipcRenderer.invoke('profiles:update', data),
  delete:    (id)         => ipcRenderer.invoke('profiles:delete', id),
  setActive: (id)         => ipcRenderer.invoke('profiles:setActive', id),
  getActive: ()           => ipcRenderer.invoke('profiles:getActive'),
}

// ─── Trending API ─────────────────────────────────────────────────────────────
const trendingAPI = {
  fetch:  (niche) => ipcRenderer.invoke('trending:fetch', niche),
  hasKey: () => ipcRenderer.invoke('trending:hasKey'),
}

// ─── Dialog API ───────────────────────────────────────────────────────────────
const dialogAPI = {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
}

// Expose APIs to renderer
contextBridge.exposeInMainWorld('electronAPI', {
  settings: settingsAPI,
  library: libraryAPI,
  ai: aiAPI,
  dialog: dialogAPI,
  profiles: profilesAPI,
  trending: trendingAPI,
})
