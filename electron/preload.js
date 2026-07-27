const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  // Auth
  auth: {
    checkSetup: () => ipcRenderer.invoke('auth:check-setup'),
    setup: (pin) => ipcRenderer.invoke('auth:setup', pin),
    login: (pin) => ipcRenderer.invoke('auth:login', pin),
    changePin: (oldPin, newPin) => ipcRenderer.invoke('auth:change-pin', oldPin, newPin)
  },

  // Customers
  customers: {
    list: (page, limit) => ipcRenderer.invoke('customers:list', page, limit),
    search: (query) => ipcRenderer.invoke('customers:search', query),
    get: (id) => ipcRenderer.invoke('customers:get', id),
    create: (data) => ipcRenderer.invoke('customers:create', data),
    update: (id, data) => ipcRenderer.invoke('customers:update', id, data),
    delete: (id) => ipcRenderer.invoke('customers:delete', id),
    totalCount: () => ipcRenderer.invoke('customers:total-count')
  },

  // Transactions
  transactions: {
    list: (customerId, page, limit) => ipcRenderer.invoke('transactions:list', customerId, page, limit),
    create: (data) => ipcRenderer.invoke('transactions:create', data),
    getPhoto: (id) => ipcRenderer.invoke('transactions:get-photo', id),
    recent: (limit) => ipcRenderer.invoke('transactions:recent', limit),
    updateDescription: (id, description) => ipcRenderer.invoke('transactions:update-description', id, description),
    search: (filters) => ipcRenderer.invoke('transactions:search', filters)
  },

  // Dashboard
  dashboard: {
    stats: () => ipcRenderer.invoke('dashboard:stats')
  },

  // File dialog
  dialog: {
    openImage: () => ipcRenderer.invoke('dialog:open-image')
  }
})
