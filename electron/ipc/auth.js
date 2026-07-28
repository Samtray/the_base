const bcrypt = require('bcryptjs')
const { getDatabase, saveDatabase } = require('../database')

function authHandlers(ipcMain) {
  // Check if admin account exists
  ipcMain.handle('auth:check-setup', async () => {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM admin')
    const count = result[0]?.values[0]?.[0] || 0
    return { isSetup: count > 0 }
  })

  // Setup initial admin account
  ipcMain.handle('auth:setup', async (_event, pin) => {
    const db = getDatabase()
    const result = db.exec('SELECT COUNT(*) as count FROM admin')
    const count = result[0]?.values[0]?.[0] || 0

    if (count > 0) {
      return { success: false, error: 'Ya existe una cuenta de administrador' }
    }

    const hash = bcrypt.hashSync(pin, 10)
    db.run('INSERT INTO admin (id, password_hash) VALUES (1, ?)', [hash])
    saveDatabase()
    return { success: true }
  })

  // Login with PIN
  ipcMain.handle('auth:login', async (_event, pin) => {
    const db = getDatabase()
    const result = db.exec('SELECT password_hash FROM admin WHERE id = 1')

    if (!result[0]?.values[0]) {
      return { success: false, error: 'No se encontró cuenta de administrador' }
    }

    const hash = result[0].values[0][0]
    const isValid = bcrypt.compareSync(pin, hash)

    if (isValid) {
      return { success: true }
    } else {
      return { success: false, error: 'PIN incorrecto' }
    }
  })

  // Change PIN
  ipcMain.handle('auth:change-pin', async (_event, oldPin, newPin) => {
    const db = getDatabase()
    const result = db.exec('SELECT password_hash FROM admin WHERE id = 1')

    if (!result[0]?.values[0]) {
      return { success: false, error: 'No se encontró cuenta de administrador' }
    }

    const hash = result[0].values[0][0]
    const isValid = bcrypt.compareSync(oldPin, hash)

    if (!isValid) {
      return { success: false, error: 'El PIN actual es incorrecto' }
    }

    const newHash = bcrypt.hashSync(newPin, 10)
    db.run('UPDATE admin SET password_hash = ? WHERE id = 1', [newHash])
    saveDatabase()
    return { success: true }
  })
}

module.exports = { authHandlers }
