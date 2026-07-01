import type { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

let db: SqlJsDatabase
let SQL: SqlJsStatic

const DB_FILENAME = 'feige-accounting.db'

// 默认分类数据
const DEFAULT_CATEGORIES = [
  {
    name: '餐饮饮食',
    icon: '🍽️',
    children: ['早午晚餐', '零食饮料', '水果生鲜', '外卖配送', '聚餐请客'],
  },
  {
    name: '交通出行',
    icon: '🚗',
    children: ['公共交通', '出租车/网约车', '加油充电', '停车费', '车辆保养'],
  },
  {
    name: '购物消费',
    icon: '🛒',
    children: ['服饰鞋包', '数码产品', '日用品', '美妆护肤', '家居百货'],
  },
  {
    name: '住房居家',
    icon: '🏠',
    children: ['房租/房贷', '水电燃气', '物业费', '维修装修', '家居用品'],
  },
  {
    name: '医疗健康',
    icon: '⚕️',
    children: ['门诊就医', '药品购买', '体检保健', '牙科眼科'],
  },
  {
    name: '教育学习',
    icon: '📚',
    children: ['书籍资料', '培训课程', '考试报名', '文具用品'],
  },
  {
    name: '休闲娱乐',
    icon: '🎮',
    children: ['电影演出', '旅游度假', '游戏充值', '运动健身', '咖啡茶馆'],
  },
  {
    name: '人情往来',
    icon: '🎁',
    children: ['红包礼金', '请客送礼', '孝敬长辈', '慈善捐款'],
  },
  {
    name: '金融服务',
    icon: '💰',
    children: ['手续费', '利息支出', '保险费', '理财亏损'],
  },
  {
    name: '其他',
    icon: '📦',
    children: ['快递邮寄', '证件办理', '宠物开销', '其他杂项'],
  },
]

function getDbPath(): string {
  return path.join(app.getPath('userData'), DB_FILENAME)
}

// 将数据库保存到文件
function saveToFile(): void {
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(getDbPath(), buffer)
}

export async function initDatabase(): Promise<void> {
  // 使用 require 动态加载 sql.js，避免模块解析冲突
  const initSqlJs = require('sql.js')
  SQL = await initSqlJs()
  const dbPath = getDbPath()

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // 创建表
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT DEFAULT '📌',
      parent_id INTEGER,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE CASCADE
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      type TEXT NOT NULL DEFAULT 'expense',
      category_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `)

  // 兼容旧数据库：尝试添加 type 列
  try {
    db.run("ALTER TABLE bills ADD COLUMN type TEXT NOT NULL DEFAULT 'expense'")
  } catch (_e) {
    // 列已存在，忽略
  }

  // 创建索引
  db.run('CREATE INDEX IF NOT EXISTS idx_bills_date ON bills(date)')
  db.run('CREATE INDEX IF NOT EXISTS idx_bills_category ON bills(category_id)')
  db.run('CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id)')

  // 创建预算表
  db.run(`
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(year, month)
    )
  `)

  // 初始化默认分类（仅在首次运行时）
  const result = db.exec('SELECT COUNT(*) as cnt FROM categories')
  const count = result[0]?.values[0]?.[0] ?? 0

  if (count === 0) {
    DEFAULT_CATEGORIES.forEach((parent, pIdx) => {
      db.run(
        'INSERT INTO categories (name, icon, parent_id, sort_order) VALUES (?, ?, ?, ?)',
        [parent.name, parent.icon, null, pIdx]
      )
      const idResult = db.exec('SELECT last_insert_rowid()')
      const parentId = idResult[0]?.values[0]?.[0] as number

      parent.children.forEach((childName, cIdx) => {
        db.run(
          'INSERT INTO categories (name, icon, parent_id, sort_order) VALUES (?, ?, ?, ?)',
          [childName, '📌', parentId, cIdx]
        )
      })
    })
    saveToFile()
  }
}

export function getDatabase(): SqlJsDatabase {
  if (!db) {
    throw new Error('数据库尚未初始化，请先调用 initDatabase()')
  }
  return db
}

// 辅助函数：将 sql.js exec 结果转为对象数组
export function execQuery(sql: string, params?: any[]): any[] {
  if (params && params.length > 0) {
    const stmt = db.prepare(sql)
    stmt.bind(params)
    const rows: any[] = []
    while (stmt.step()) {
      rows.push(stmt.getAsObject())
    }
    stmt.free()
    return rows
  }

  const results = db.exec(sql)
  if (!results || results.length === 0) return []

  const [{ columns, values }] = results
  return values.map((row) => {
    const obj: any = {}
    columns.forEach((col, idx) => {
      obj[col] = row[idx]
    })
    return obj
  })
}

// 辅助函数：执行 INSERT/UPDATE/DELETE 并自动保存
export function execRun(sql: string, params: any[] = []): number {
  db.run(sql, params)
  saveToFile()
  const result = db.exec('SELECT last_insert_rowid()')
  return (result[0]?.values[0]?.[0] as number) || 0
}
