const { getDatabase } = require('../database')

function dashboardHandlers(ipcMain) {
  ipcMain.handle('dashboard:stats', async () => {
    const db = getDatabase()

    // Total customers
    const totalCustomersResult = db.exec('SELECT COUNT(*) FROM customers')
    const totalCustomers = totalCustomersResult[0]?.values[0]?.[0] || 0

    // Total active credits (sum of all positive balances)
    const totalCreditsResult = db.exec(`
      SELECT COALESCE(SUM(balance), 0) FROM customers WHERE balance > 0
    `)
    const totalCredits = totalCreditsResult[0]?.values[0]?.[0] || 0

    // Total customers with credit (balance > 0)
    const activeCustomersResult = db.exec(
      'SELECT COUNT(*) FROM customers WHERE balance > 0'
    )
    const activeCustomers = activeCustomersResult[0]?.values[0]?.[0] || 0

    // Today's transactions count
    const todayTransactionsResult = db.exec(`
      SELECT COUNT(*) FROM transactions
      WHERE date(created_at) = date('now', 'localtime')
    `)
    const todayTransactions = todayTransactionsResult[0]?.values[0]?.[0] || 0

    // Today's total added credits
    const todayAddedResult = db.exec(`
      SELECT COALESCE(SUM(amount), 0) FROM transactions
      WHERE date(created_at) = date('now', 'localtime') AND type = 'add'
    `)
    const todayAdded = todayAddedResult[0]?.values[0]?.[0] || 0

    // Today's total decremented
    const todayDecrementResult = db.exec(`
      SELECT COALESCE(SUM(amount), 0) FROM transactions
      WHERE date(created_at) = date('now', 'localtime') AND type = 'decrement'
    `)
    const todayDecrement = todayDecrementResult[0]?.values[0]?.[0] || 0

    // Top customer (highest balance)
    const topCustomerResult = db.exec(`
      SELECT name, balance FROM customers
      ORDER BY balance DESC LIMIT 1
    `)
    const topCustomer = topCustomerResult[0]?.values[0]
      ? { name: topCustomerResult[0].values[0][0], balance: topCustomerResult[0].values[0][1] }
      : null

    return {
      totalCustomers,
      totalCredits,
      activeCustomers,
      todayTransactions,
      todayAdded,
      todayDecrement,
      topCustomer
    }
  })
}

module.exports = { dashboardHandlers }
