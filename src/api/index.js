// Platform detection
const isElectron = typeof window !== 'undefined' && window?.api

// Export platform info for debugging
export const platform = isElectron ? 'electron' : 'capacitor'

// Unified API — same shape on both platforms
// On Electron: delegates to window.api (injected via preload.js)
// On Capacitor: uses @capacitor-community/sqlite + other Capacitor plugins
export const api = isElectron ? window.api : createCapacitorAPI()

// ─── Capacitor Implementation ────────────────────────────────────────────────

function createCapacitorAPI() {
  // Eagerly load ALL dependencies upfront — prevents stutter when navigating
  const depsPromise = Promise.all([
    import('@capacitor-community/sqlite'),
    import('bcryptjs'),
    import('@capacitor/camera')
  ]).then(([sqliteMod, bcryptMod, cameraMod]) => ({
    CapacitorSQLite: sqliteMod.CapacitorSQLite,
    SQLiteConnection: sqliteMod.SQLiteConnection,
    bcrypt: bcryptMod,
    Camera: cameraMod.Camera,
    CameraResultType: cameraMod.CameraResultType,
    CameraSource: cameraMod.CameraSource
  }))

  let dbPromise = null

  async function getDeps() {
    return depsPromise
  }

  async function getDB() {
    if (!dbPromise) {
      dbPromise = initDatabase()
    }
    return dbPromise
  }

  async function initDatabase() {
    const { CapacitorSQLite, SQLiteConnection } = await getDeps()
    const sqlite = new SQLiteConnection(CapacitorSQLite)
    const conn = await sqlite.createConnection('thebase', false, 'no-encryption', 1)
    await conn.open()

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS admin (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        username TEXT NOT NULL DEFAULT 'admin',
        password_hash TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      )
    `)
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        nickname TEXT DEFAULT '',
        phone TEXT UNIQUE NOT NULL,
        balance REAL NOT NULL DEFAULT 0.0,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      )
    `)
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('add', 'decrement')),
        amount REAL NOT NULL,
        description TEXT NOT NULL,
        photo BLOB,
        photo_mime TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `)
    await conn.execute(`CREATE INDEX IF NOT EXISTS idx_transactions_customer_id ON transactions(customer_id)`)
    await conn.execute(`CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at)`)
    await conn.execute(`CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone)`)

    return conn
  }

  function mapCustomer(row) {
    return {
      id: row.id,
      name: row.name,
      nickname: row.nickname,
      phone: row.phone,
      balance: row.balance,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
  }

  function mapTransaction(row) {
    return {
      id: row.id,
      customerId: row.customer_id,
      type: row.type,
      amount: row.amount,
      description: row.description,
      hasPhoto: row.has_photo === 1,
      photoMime: row.photo_mime,
      createdAt: row.created_at,
      customerName: row.customer_name
    }
  }

  return {
    auth: {
      checkSetup: async () => {
        const conn = await getDB()
        const result = await conn.query('SELECT COUNT(*) as count FROM admin')
        return { isSetup: (result.values?.[0]?.count || 0) > 0 }
      },
      setup: async (pin) => {
        const conn = await getDB()
        const result = await conn.query('SELECT COUNT(*) as count FROM admin')
        if ((result.values?.[0]?.count || 0) > 0) {
          return { success: false, error: 'Ya existe una cuenta de administrador' }
        }
        const { bcrypt } = await getDeps()
        const hash = bcrypt.hashSync(pin, 10)
        await conn.run('INSERT INTO admin (id, password_hash) VALUES (1, ?)', [hash])
        return { success: true }
      },
      login: async (pin) => {
        const conn = await getDB()
        const result = await conn.query('SELECT password_hash FROM admin WHERE id = 1')
        if (!result.values?.[0]) {
          return { success: false, error: 'No se encontró cuenta de administrador' }
        }
        const { bcrypt } = await getDeps()
        return bcrypt.compareSync(pin, result.values[0].password_hash)
          ? { success: true }
          : { success: false, error: 'PIN incorrecto' }
      },
      changePin: async (oldPin, newPin) => {
        const conn = await getDB()
        const result = await conn.query('SELECT password_hash FROM admin WHERE id = 1')
        if (!result.values?.[0]) {
          return { success: false, error: 'No se encontró cuenta de administrador' }
        }
        const { bcrypt } = await getDeps()
        if (!bcrypt.compareSync(oldPin, result.values[0].password_hash)) {
          return { success: false, error: 'El PIN actual es incorrecto' }
        }
        await conn.run('UPDATE admin SET password_hash = ? WHERE id = 1', [bcrypt.hashSync(newPin, 10)])
        return { success: true }
      }
    },

    customers: {
      list: async (page = 1, limit = 10) => {
        const conn = await getDB()
        const offset = (page - 1) * limit
        const countResult = await conn.query('SELECT COUNT(*) as count FROM customers')
        const total = countResult.values?.[0]?.count || 0
        const result = await conn.query(`
          SELECT id, name, nickname, phone, balance, created_at, updated_at
          FROM customers ORDER BY created_at DESC LIMIT ? OFFSET ?
        `, [limit, offset])
        return { customers: (result.values || []).map(mapCustomer), total, page, limit }
      },
      search: async (query) => {
        const conn = await getDB()
        const term = `%${query}%`
        const result = await conn.query(`
          SELECT id, name, nickname, phone, balance, created_at, updated_at
          FROM customers WHERE name LIKE ? OR nickname LIKE ? OR phone LIKE ?
          ORDER BY name ASC LIMIT 20
        `, [term, term, term])
        return { customers: (result.values || []).map(mapCustomer) }
      },
      get: async (id) => {
        const conn = await getDB()
        const result = await conn.query(`
          SELECT id, name, nickname, phone, balance, created_at, updated_at
          FROM customers WHERE id = ?
        `, [id])
        return { customer: result.values?.[0] ? mapCustomer(result.values[0]) : null }
      },
      create: async (data) => {
        const conn = await getDB()
        try {
          const runResult = await conn.run(
            `INSERT INTO customers (name, nickname, phone) VALUES (?, ?, ?)`,
            [data.name, data.nickname || '', data.phone]
          )
          return { success: true, id: runResult.changes?.lastId }
        } catch (err) {
          return { success: false, error: err.message }
        }
      },
      update: async (id, data) => {
        const conn = await getDB()
        try {
          await conn.run(`
            UPDATE customers SET name = ?, nickname = ?, phone = ?,
            updated_at = datetime('now', 'localtime') WHERE id = ?
          `, [data.name, data.nickname || '', data.phone, id])
          return { success: true }
        } catch (err) {
          return { success: false, error: err.message }
        }
      },
      delete: async (id) => {
        const conn = await getDB()
        try {
          await conn.run('DELETE FROM customers WHERE id = ?', [id])
          return { success: true }
        } catch (err) {
          return { success: false, error: err.message }
        }
      },
      totalCount: async () => {
        const conn = await getDB()
        const result = await conn.query('SELECT COUNT(*) as count FROM customers')
        return { total: result.values?.[0]?.count || 0 }
      }
    },

    transactions: {
      list: async (customerId, page = 1, limit = 10) => {
        const conn = await getDB()
        const offset = (page - 1) * limit
        const countResult = await conn.query(
          'SELECT COUNT(*) as count FROM transactions WHERE customer_id = ?', [customerId]
        )
        const total = countResult.values?.[0]?.count || 0
        const result = await conn.query(`
          SELECT id, customer_id, type, amount, description,
                 CASE WHEN photo IS NOT NULL THEN 1 ELSE 0 END as has_photo,
                 photo_mime, created_at
          FROM transactions WHERE customer_id = ?
          ORDER BY created_at DESC LIMIT ? OFFSET ?
        `, [customerId, limit, offset])
        return { transactions: (result.values || []).map(mapTransaction), total, page, limit }
      },

      create: async (data) => {
        const conn = await getDB()
        try {
          const amount = Number(data.amount)
          if (!Number.isInteger(amount) || amount <= 0) {
            return { success: false, error: amount <= 0 ? 'El monto debe ser mayor a cero' : 'El monto debe ser un número entero' }
          }
          if (data.type === 'decrement') {
            const balanceResult = await conn.query('SELECT balance FROM customers WHERE id = ?', [data.customerId])
            const currentBalance = balanceResult.values?.[0]?.balance || 0
            if (currentBalance - amount < 0) {
              return { success: false, error: `Saldo insuficiente. Saldo actual: $${currentBalance.toLocaleString('es-MX', { minimumFractionDigits: 0 })}. Monto restado: $${amount.toLocaleString('es-MX', { minimumFractionDigits: 0 })}` }
            }
          }
          let photoData = null, photoMime = null
          if (data.photoBase64 && data.photoMime) {
            photoData = data.photoBase64.replace(/^data:image\/\w+;base64,/, '')
            photoMime = data.photoMime
          }
          const runResult = await conn.run(`
            INSERT INTO transactions (customer_id, type, amount, description, photo, photo_mime)
            VALUES (?, ?, ?, ?, ?, ?)
          `, [data.customerId, data.type, data.amount, data.description, photoData, photoMime])
          const balanceChange = data.type === 'add' ? amount : -amount
          await conn.run(`
            UPDATE customers SET balance = balance + ?, updated_at = datetime('now', 'localtime') WHERE id = ?
          `, [balanceChange, data.customerId])
          return { success: true, id: runResult.changes?.lastId }
        } catch (err) {
          return { success: false, error: err.message }
        }
      },

      getPhoto: async (id) => {
        const conn = await getDB()
        const result = await conn.query('SELECT photo, photo_mime FROM transactions WHERE id = ? AND photo IS NOT NULL', [id])
        return result.values?.[0]?.photo
          ? { photo: `data:${result.values[0].photo_mime || 'image/jpeg'};base64,${result.values[0].photo}` }
          : { photo: null }
      },

      recent: async (limit = 10) => {
        const conn = await getDB()
        const result = await conn.query(`
          SELECT t.id, t.customer_id, t.type, t.amount, t.description, t.created_at, c.name as customer_name
          FROM transactions t JOIN customers c ON t.customer_id = c.id
          ORDER BY t.created_at DESC LIMIT ?
        `, [limit])
        return { transactions: (result.values || []).map(mapTransaction) }
      },

      search: async (filters) => {
        const conn = await getDB()
        const { query = '', type = '', description = '', amountMin, amountMax, page = 1, limit = 10 } = filters
        const offset = (page - 1) * limit
        const params = []
        const conditions = []
        if (query) {
          const term = `%${query}%`
          conditions.push('(c.name LIKE ? OR c.nickname LIKE ? OR c.phone LIKE ?)')
          params.push(term, term, term)
        }
        if (type && type !== 'all') { conditions.push('t.type = ?'); params.push(type) }
        if (description) { conditions.push('t.description LIKE ?'); params.push(`%${description}%`) }
        if (amountMin !== undefined && amountMin !== null && amountMin !== '') { conditions.push('t.amount >= ?'); params.push(Number(amountMin)) }
        if (amountMax !== undefined && amountMax !== null && amountMax !== '') { conditions.push('t.amount <= ?'); params.push(Number(amountMax)) }
        const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''
        const countResult = await conn.query(`SELECT COUNT(*) as count FROM transactions t JOIN customers c ON t.customer_id = c.id ${where}`, params)
        const total = countResult.values?.[0]?.count || 0
        const result = await conn.query(`
          SELECT t.id, t.customer_id, t.type, t.amount, t.description,
                 CASE WHEN t.photo IS NOT NULL THEN 1 ELSE 0 END as has_photo,
                 t.photo_mime, t.created_at, c.name as customer_name
          FROM transactions t JOIN customers c ON t.customer_id = c.id
          ${where} ORDER BY t.created_at DESC LIMIT ? OFFSET ?
        `, [...params, limit, offset])
        return { transactions: (result.values || []).map(mapTransaction), total, page, limit }
      },

      updateDescription: async (id, description) => {
        const conn = await getDB()
        try {
          await conn.run('UPDATE transactions SET description = ? WHERE id = ?', [description, id])
          return { success: true }
        } catch (err) {
          return { success: false, error: err.message }
        }
      }
    },

    dashboard: {
      stats: async () => {
        const conn = await getDB()
        const q = (sql, p) => conn.query(sql, p)
        const [totalCustomers, totalCredits, activeCustomers, todayTransactions, todayAdded, todayDecrement, topCustomer] = await Promise.all([
          q('SELECT COUNT(*) as count FROM customers').then(r => r.values?.[0]?.count || 0),
          q('SELECT COALESCE(SUM(balance), 0) as total FROM customers WHERE balance > 0').then(r => r.values?.[0]?.total || 0),
          q('SELECT COUNT(*) as count FROM customers WHERE balance > 0').then(r => r.values?.[0]?.count || 0),
          q(`SELECT COUNT(*) as count FROM transactions WHERE date(created_at) = date('now', 'localtime')`).then(r => r.values?.[0]?.count || 0),
          q(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE date(created_at) = date('now', 'localtime') AND type = 'add'`).then(r => r.values?.[0]?.total || 0),
          q(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE date(created_at) = date('now', 'localtime') AND type = 'decrement'`).then(r => r.values?.[0]?.total || 0),
          q('SELECT name, balance FROM customers ORDER BY balance DESC LIMIT 1').then(r => r.values?.[0] ? { name: r.values[0].name, balance: r.values[0].balance } : null)
        ])
        return { totalCustomers, totalCredits, activeCustomers, todayTransactions, todayAdded, todayDecrement, topCustomer }
      }
    },

    dialog: {
      openImage: async () => {
        try {
          const { Camera, CameraResultType, CameraSource } = await getDeps()
          const image = await Camera.getPhoto({ resultType: CameraResultType.Base64, source: CameraSource.Prompt, quality: 80 })
          if (image.base64String) {
            const mime = image.format ? `image/${image.format}` : 'image/jpeg'
            return { file: { data: `data:${mime};base64,${image.base64String}`, mime } }
          }
          return { file: null }
        } catch { return { file: null } }
      }
    }
  }
}
