import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { initDatabase, execQuery, execRun } from './database'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: '飞鸽记账',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
    },
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // 开发模式加载 URL，生产模式加载文件
  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// IPC 处理：数据库操作
function setupIPC(): void {
  // ---- 账单相关 ----
  ipcMain.handle('bill:add', (_event, bill) => {
    const lastId = execRun(
      `INSERT INTO bills (amount, type, category_id, date, note, created_at)
       VALUES (?, ?, ?, ?, ?, datetime('now', 'localtime'))`,
      [bill.amount, bill.type || 'expense', bill.categoryId, bill.date, bill.note || '']
    )
    return lastId
  })

  ipcMain.handle('bill:update', (_event, bill) => {
    execRun(
      `UPDATE bills SET amount = ?, type = ?, category_id = ?, date = ?, note = ?
       WHERE id = ?`,
      [bill.amount, bill.type || 'expense', bill.categoryId, bill.date, bill.note || '', bill.id]
    )
    return true
  })

  ipcMain.handle('bill:delete', (_event, id) => {
    execRun('DELETE FROM bills WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('bill:getAll', (_event, filters?: { startDate?: string; endDate?: string; categoryId?: number; keyword?: string }) => {
    let sql = `
      SELECT b.*, c1.name as category_name, c1.icon as category_icon,
             c2.name as sub_category_name
      FROM bills b
      LEFT JOIN categories c2 ON b.category_id = c2.id
      LEFT JOIN categories c1 ON c2.parent_id = c1.id
      WHERE 1=1
    `
    const params: (string | number)[] = []

    if (filters?.startDate) {
      sql += ' AND b.date >= ?'
      params.push(filters.startDate)
    }
    if (filters?.endDate) {
      sql += ' AND b.date <= ?'
      params.push(filters.endDate)
    }
    if (filters?.categoryId) {
      sql += ' AND (b.category_id = ? OR c2.parent_id = ?)'
      params.push(filters.categoryId, filters.categoryId)
    }
    if (filters?.keyword) {
      sql += ' AND (b.note LIKE ? OR c1.name LIKE ? OR c2.name LIKE ?)'
      const kw = `%${filters.keyword}%`
      params.push(kw, kw, kw)
    }

    sql += ' ORDER BY b.date DESC, b.id DESC'
    return execQuery(sql, params)
  })

  ipcMain.handle('bill:getMonthlyStats', (_event, year: number, month: number) => {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`
    return execQuery(`
      SELECT c1.id as category_id, c1.name as category_name, c1.icon,
             COALESCE(SUM(CASE WHEN b.type = 'expense' THEN b.amount ELSE 0 END), 0) as expense_total,
             COALESCE(SUM(CASE WHEN b.type = 'income' THEN b.amount ELSE 0 END), 0) as income_total
      FROM categories c1
      LEFT JOIN categories c2 ON c2.parent_id = c1.id
      LEFT JOIN bills b ON b.category_id = c2.id AND b.date BETWEEN ? AND ?
      WHERE c1.parent_id IS NULL
      GROUP BY c1.id
      ORDER BY expense_total DESC
    `, [startDate, endDate])
  })

  // ---- 分类相关 ----
  ipcMain.handle('category:getAll', () => {
    const parents = execQuery(
      `SELECT * FROM categories WHERE parent_id IS NULL ORDER BY sort_order, id`
    )

    const children = execQuery(
      `SELECT * FROM categories WHERE parent_id IS NOT NULL ORDER BY sort_order, id`
    )

    return parents.map((p: any) => ({
      ...p,
      children: children.filter((c: any) => c.parent_id === p.id),
    }))
  })

  ipcMain.handle('category:getChildren', (_event, parentId: number) => {
    return execQuery(
      `SELECT * FROM categories WHERE parent_id = ? ORDER BY sort_order, id`,
      [parentId]
    )
  })

  ipcMain.handle('category:add', (_event, cat) => {
    const lastId = execRun(
      `INSERT INTO categories (name, icon, parent_id, sort_order)
       VALUES (?, ?, ?, ?)`,
      [cat.name, cat.icon || '📌', cat.parentId || null, cat.sortOrder || 0]
    )
    return lastId
  })

  ipcMain.handle('category:update', (_event, cat) => {
    execRun(
      `UPDATE categories SET name = ?, icon = ?, sort_order = ? WHERE id = ?`,
      [cat.name, cat.icon, cat.sortOrder || 0, cat.id]
    )
    return true
  })

  ipcMain.handle('category:delete', (_event, id: number) => {
    // 检查是否有账单使用此分类
    const countResult = execQuery('SELECT COUNT(*) as cnt FROM bills WHERE category_id = ?', [id])
    if (countResult[0]?.cnt > 0) {
      throw new Error('该分类下有账单记录，无法删除')
    }
    // 检查是否有子分类
    const childrenResult = execQuery('SELECT COUNT(*) as cnt FROM categories WHERE parent_id = ?', [id])
    if (childrenResult[0]?.cnt > 0) {
      throw new Error('该分类下有子分类，请先删除子分类')
    }
    execRun('DELETE FROM categories WHERE id = ?', [id])
    return true
  })

  // ---- 趋势相关 ----
  ipcMain.handle('bill:getYearlyTrend', () => {
    return execQuery(`
      SELECT
        strftime('%Y-%m', date) as month_label,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense_total,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income_total
      FROM bills
      WHERE date >= date('now', '-11 months', 'start of month')
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month_label
    `)
  })

  // ---- 预算相关 ----
  ipcMain.handle('budget:get', (_event, year: number, month: number) => {
    const rows = execQuery(
      'SELECT * FROM budgets WHERE year = ? AND month = ?',
      [year, month]
    )
    return rows[0] || null
  })

  ipcMain.handle('budget:set', (_event, params: { year: number; month: number; amount: number }) => {
    execRun(
      `INSERT INTO budgets (year, month, amount)
       VALUES (?, ?, ?)
       ON CONFLICT(year, month) DO UPDATE SET amount = ?`,
      [params.year, params.month, params.amount, params.amount]
    )
    return execQuery('SELECT * FROM budgets WHERE year = ? AND month = ?', [params.year, params.month])[0]
  })

  // ---- 导出相关 ----
  ipcMain.handle('export:toExcel', (_event, bills: any[]) => {
    const XLSX = require('xlsx')
    const data = bills.map((b: any) => ({
      '日期': b.date,
      '类型': b.type === 'income' ? '收入' : '支出',
      '一级分类': b.category_name,
      '二级分类': b.sub_category_name,
      '金额': b.amount,
      '备注': b.note || '',
    }))

    const ws = XLSX.utils.json_to_sheet(data)
    ws['!cols'] = [
      { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 30 },
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '账单记录')
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    return buffer.toString('base64')
  })
}

app.whenReady().then(async () => {
  try {
    console.log('[飞鸽记账] 正在初始化数据库...')
    await initDatabase()
    console.log('[飞鸽记账] 数据库初始化完成')
    setupIPC()
    console.log('[飞鸽记账] IPC 已设置')
    createWindow()
    console.log('[飞鸽记账] 窗口已创建')

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  } catch (err) {
    console.error('[飞鸽记账] 启动失败:', err)
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
