const { getDatabase, saveDatabase, execParams } = require('../database')
const { dialog } = require('electron')
const fs = require('fs')

function transactionHandlers(ipcMain) {
  // List transactions for a customer with pagination
  ipcMain.handle('transactions:list', async (_event, customerId, page = 1, limit = 10) => {
    const db = getDatabase()
    const offset = (page - 1) * limit

    const totalResult = execParams(
      'SELECT COUNT(*) as count FROM transactions WHERE customer_id = ?',
      [customerId]
    )
    const total = totalResult[0]?.values[0]?.[0] || 0

    const result = execParams(`
      SELECT id, customer_id, type, amount, description,
             CASE WHEN photo IS NOT NULL THEN 1 ELSE 0 END as has_photo,
             photo_mime, created_at
      FROM transactions
      WHERE customer_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [customerId, limit, offset])

    const rows = result[0]?.values.map(row => ({
      id: row[0],
      customerId: row[1],
      type: row[2],
      amount: row[3],
      description: row[4],
      hasPhoto: row[5] === 1,
      photoMime: row[6],
      createdAt: row[7]
    })) || []

    return { transactions: rows, total, page, limit }
  })

  // Create transaction
  ipcMain.handle('transactions:create', async (_event, data) => {
    const db = getDatabase()
    try {
      // Validate amount is a whole number
      if (!Number.isInteger(Number(data.amount))) {
        return { success: false, error: 'El monto debe ser un número entero' }
      }

      if (Number(data.amount) <= 0) {
        return { success: false, error: 'El monto debe ser mayor a cero' }
      }

      // Check if decrement would make balance negative
      if (data.type === 'decrement') {
        const balanceResult = execParams(
          'SELECT balance FROM customers WHERE id = ?',
          [data.customerId]
        )
        const currentBalance = balanceResult[0]?.values[0]?.[0] || 0

        if (currentBalance - Number(data.amount) < 0) {
          return {
            success: false,
            error: `Saldo insuficiente. Saldo actual: $${currentBalance.toLocaleString('es-MX', { minimumFractionDigits: 0 })}. Monto de resta: $${Number(data.amount).toLocaleString('es-MX', { minimumFractionDigits: 0 })}`
          }
        }
      }

      // Insert transaction
      let photoBuffer = null
      let photoMime = null

      if (data.photoBase64 && data.photoMime) {
        const base64Data = data.photoBase64.replace(/^data:image\/\w+;base64,/, '')
        photoBuffer = Buffer.from(base64Data, 'base64')
        photoMime = data.photoMime
      }

      db.run(`
        INSERT INTO transactions (customer_id, type, amount, description, photo, photo_mime)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [data.customerId, data.type, data.amount, data.description, photoBuffer, photoMime])

      // Update customer balance
      const balanceChange = data.type === 'add' ? Number(data.amount) : -Number(data.amount)
      db.run(`
        UPDATE customers
        SET balance = balance + ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `, [balanceChange, data.customerId])

      saveDatabase()

      const idResult = db.exec('SELECT last_insert_rowid()')
      const id = idResult[0]?.values[0]?.[0]

      return { success: true, id }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  // Get photo for a transaction
  ipcMain.handle('transactions:get-photo', async (_event, id) => {
    const db = getDatabase()
    const result = execParams(
      'SELECT photo, photo_mime FROM transactions WHERE id = ? AND photo IS NOT NULL',
      [id]
    )

    if (!result[0]?.values[0]) {
      return { photo: null }
    }

    const row = result[0].values[0]
    const photoData = row[0]
    const mimeType = row[1]

    if (photoData) {
      const base64 = Buffer.from(photoData).toString('base64')
      return { photo: `data:${mimeType || 'image/jpeg'};base64,${base64}` }
    }

    return { photo: null }
  })

  // Get recent transactions (for dashboard)
  ipcMain.handle('transactions:recent', async (_event, limit = 10) => {
    const db = getDatabase()
    const result = execParams(`
      SELECT t.id, t.customer_id, t.type, t.amount, t.description, t.created_at,
             c.name as customer_name
      FROM transactions t
      JOIN customers c ON t.customer_id = c.id
      ORDER BY t.created_at DESC
      LIMIT ?
    `, [limit])

    const rows = result[0]?.values.map(row => ({
      id: row[0],
      customerId: row[1],
      type: row[2],
      amount: row[3],
      description: row[4],
      createdAt: row[5],
      customerName: row[6]
    })) || []

    return { transactions: rows }
  })

  // Search transactions with filters (for Transacciones module)
  ipcMain.handle('transactions:search', async (_event, filters) => {
    const db = getDatabase()
    const { query = '', type = '', description = '', amountMin, amountMax, page = 1, limit = 10 } = filters
    const offset = (page - 1) * limit
    const params = []
    const conditions = []

    if (query) {
      const term = `%${query}%`
      conditions.push('(c.name LIKE ? OR c.nickname LIKE ? OR c.phone LIKE ?)')
      params.push(term, term, term)
    }

    if (type && type !== 'all') {
      conditions.push('t.type = ?')
      params.push(type)
    }

    if (description) {
      conditions.push('t.description LIKE ?')
      params.push(`%${description}%`)
    }

    if (amountMin !== undefined && amountMin !== null && amountMin !== '') {
      conditions.push('t.amount >= ?')
      params.push(Number(amountMin))
    }

    if (amountMax !== undefined && amountMax !== null && amountMax !== '') {
      conditions.push('t.amount <= ?')
      params.push(Number(amountMax))
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    const countResult = execParams(`
      SELECT COUNT(*) as count
      FROM transactions t
      JOIN customers c ON t.customer_id = c.id
      ${whereClause}
    `, params)
    const total = countResult[0]?.values[0]?.[0] || 0

    const result = execParams(`
      SELECT t.id, t.customer_id, t.type, t.amount, t.description,
             CASE WHEN t.photo IS NOT NULL THEN 1 ELSE 0 END as has_photo,
             t.photo_mime, t.created_at, c.name as customer_name
      FROM transactions t
      JOIN customers c ON t.customer_id = c.id
      ${whereClause}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset])

    const rows = result[0]?.values.map(row => ({
      id: row[0],
      customerId: row[1],
      type: row[2],
      amount: row[3],
      description: row[4],
      hasPhoto: row[5] === 1,
      photoMime: row[6],
      createdAt: row[7],
      customerName: row[8]
    })) || []

    return { transactions: rows, total, page, limit }
  })

  // Update transaction description
  ipcMain.handle('transactions:update-description', async (_event, id, description) => {
    const db = getDatabase()
    try {
      db.run('UPDATE transactions SET description = ? WHERE id = ?', [description, id])
      saveDatabase()
      return { success: true }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  // Open image file dialog
  ipcMain.handle('dialog:open-image', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }
      ]
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { file: null }
    }

    const filePath = result.filePaths[0]
    const fileBuffer = fs.readFileSync(filePath)
    const ext = filePath.split('.').pop().toLowerCase()
    const mimeMap = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp'
    }

    // Convert to base64
    const base64 = fileBuffer.toString('base64')
    const mimeType = mimeMap[ext] || 'image/jpeg'

    return {
      file: {
        data: `data:${mimeType};base64,${base64}`,
        mime: mimeType
      }
    }
  })
}

module.exports = { transactionHandlers }
