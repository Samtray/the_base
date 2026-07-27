const initSqlJs = require('sql.js')
const fs = require('fs')
const path = require('path')
const { app } = require('electron')

let db = null
let dbPath = null

async function initDatabase() {
  const SQL = await initSqlJs()

  const userDataPath = app.getPath('userData')
  dbPath = path.join(userDataPath, 'thebase.db')

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      username TEXT NOT NULL DEFAULT 'admin',
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  db.run(`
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

  db.run(`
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

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_transactions_customer_id
    ON transactions(customer_id)
  `)

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_transactions_created_at
    ON transactions(created_at)
  `)

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_customers_phone
    ON customers(phone)
  `)

  saveDatabase()
  return db
}

function saveDatabase() {
  if (!db || !dbPath) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(dbPath, buffer)
}

function getDatabase() {
  return db
}

// Parameterized SELECT queries — db.exec() doesn't support bind params
// This uses db.prepare() to safely bind parameters and returns results
// in the same format as db.exec() for backward compatibility
function execParams(sql, params = []) {
  if (!db) return []
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const columns = stmt.getColumnNames()
  const values = []
  while (stmt.step()) {
    values.push(stmt.get())
  }
  stmt.free()
  return [{ columns, values }]
}

module.exports = { initDatabase, getDatabase, saveDatabase, execParams }
