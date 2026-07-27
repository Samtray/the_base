const { getDatabase, saveDatabase, execParams } = require('../database')

function customerHandlers(ipcMain) {
  // List customers with pagination
  ipcMain.handle('customers:list', async (_event, page = 1, limit = 10) => {
    const db = getDatabase()
    const offset = (page - 1) * limit

    const totalResult = db.exec('SELECT COUNT(*) as count FROM customers')
    const total = totalResult[0]?.values[0]?.[0] || 0

    const customers = execParams(`
      SELECT id, name, nickname, phone, balance, created_at, updated_at
      FROM customers
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset])

    const rows = customers[0]?.values.map(row => ({
      id: row[0],
      name: row[1],
      nickname: row[2],
      phone: row[3],
      balance: row[4],
      createdAt: row[5],
      updatedAt: row[6]
    })) || []

    return { customers: rows, total, page, limit }
  })

  // Search customers
  ipcMain.handle('customers:search', async (_event, query) => {
    const db = getDatabase()
    const searchTerm = `%${query}%`

    const result = execParams(`
      SELECT id, name, nickname, phone, balance, created_at, updated_at
      FROM customers
      WHERE name LIKE ? OR nickname LIKE ? OR phone LIKE ?
      ORDER BY name ASC
      LIMIT 20
    `, [searchTerm, searchTerm, searchTerm])

    const rows = result[0]?.values.map(row => ({
      id: row[0],
      name: row[1],
      nickname: row[2],
      phone: row[3],
      balance: row[4],
      createdAt: row[5],
      updatedAt: row[6]
    })) || []

    return { customers: rows }
  })

  // Get single customer
  ipcMain.handle('customers:get', async (_event, id) => {
    const db = getDatabase()
    const result = execParams(`
      SELECT id, name, nickname, phone, balance, created_at, updated_at
      FROM customers WHERE id = ?
    `, [id])

    if (!result[0]?.values[0]) {
      return { customer: null }
    }

    const row = result[0].values[0]
    return {
      customer: {
        id: row[0],
        name: row[1],
        nickname: row[2],
        phone: row[3],
        balance: row[4],
        createdAt: row[5],
        updatedAt: row[6]
      }
    }
  })

  // Create customer
  ipcMain.handle('customers:create', async (_event, data) => {
    const db = getDatabase()
    try {
      db.run(`
        INSERT INTO customers (name, nickname, phone)
        VALUES (?, ?, ?)
      `, [data.name, data.nickname || '', data.phone])
      saveDatabase()

      const idResult = db.exec('SELECT last_insert_rowid()')
      const id = idResult[0]?.values[0]?.[0]

      return { success: true, id }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  // Update customer
  ipcMain.handle('customers:update', async (_event, id, data) => {
    const db = getDatabase()
    try {
      db.run(`
        UPDATE customers
        SET name = ?, nickname = ?, phone = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `, [data.name, data.nickname || '', data.phone, id])
      saveDatabase()
      return { success: true }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  // Delete customer
  ipcMain.handle('customers:delete', async (_event, id) => {
    const db = getDatabase()
    try {
      db.run('DELETE FROM customers WHERE id = ?', [id])
      saveDatabase()
      return { success: true }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  // Total customer count
  ipcMain.handle('customers:total-count', async () => {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM customers')
    return { total: result[0]?.values[0]?.[0] || 0 }
  })
}

module.exports = { customerHandlers }
