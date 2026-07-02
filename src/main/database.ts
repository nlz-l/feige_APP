import type { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

// sql.js 数据库实例（内存中操作，需手动 saveToFile 持久化到磁盘）
let db: SqlJsDatabase
// sql.js 初始化后的静态对象，用于创建新的数据库实例
let SQL: SqlJsStatic

// 数据库文件名
const DB_FILENAME = 'feige-accounting.db'

// 默认分类数据（10个一级分类 + 46个二级分类，仅首次运行时写入数据库）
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

/**
 * 获取数据库文件的完整路径
 *
 * 根据操作系统不同，数据库文件存储在：
 * - Windows: C:\Users\用户名\AppData\Roaming\飞鸽记账\
 * - macOS:   ~/Library/Application Support/飞鸽记账/
 */
function getDbPath(): string {
  return path.join(app.getPath('userData'), DB_FILENAME)
}

/**
 * 将内存数据库写入磁盘文件
 *
 * sql.js 默认在内存中操作数据库，每次增删改后需要手动调用此函数
 * 将整个数据库导出为二进制并写入文件，确保数据不丢失
 */
function saveToFile(): void {
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(getDbPath(), buffer)
}

/**
 * 初始化数据库：建表、建索引、写入默认分类
 *
 * 这是应用启动时的核心初始化函数，执行顺序：
 * 1. 如果磁盘上已有数据库文件，读取它；否则创建空数据库
 * 2. 创建 categories（分类）、bills（账单）、budgets（预算）三张表
 * 3. 创建查询索引加速查询
 * 4. 首次运行时，写入 10 个默认一级分类和 46 个二级分类
 *
 * 使用 sql.js（纯 JavaScript 实现的 SQLite），无需安装 C++ 编译工具
 */
export async function initDatabase(): Promise<void> {
  // sql.js 需要动态 require 而非 ESM import
  // 原因：sql.js 内部使用 WebAssembly，打包后的路径解析需要用 CommonJS 的 require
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

  // 创建索引以加速常用查询
  db.run('CREATE INDEX IF NOT EXISTS idx_bills_date ON bills(date)')
  db.run('CREATE INDEX IF NOT EXISTS idx_bills_category ON bills(category_id)')
  db.run('CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id)')

  // 创建预算表（每行存储某年某月的预算金额）
  // UNIQUE(year, month) 确保每个月份只有一条预算记录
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

/**
 * 获取数据库实例（仅供特殊场景直接操作数据库）
 *
 * 大部分情况下应使用 execQuery 和 execRun 而非此函数
 */
export function getDatabase(): SqlJsDatabase {
  if (!db) {
    throw new Error('数据库尚未初始化，请先调用 initDatabase()')
  }
  return db
}

/**
 * 执行 SELECT 查询并将结果转换为 JavaScript 对象数组
 *
 * sql.js 的 exec() 返回原始的 [columns, values] 格式，
 * 此函数将其转换为更易用的 { columnName: value } 对象格式。
 *
 * 对于带参数的查询（params 不为空），使用 prepare/bind 方式
 * 逐行读取，避免 SQL 注入风险。
 *
 * @param sql - SQL 查询语句，参数用 ? 占位
 * @param params - 可选参数，与 ? 按顺序对应
 * @returns 查询结果对象数组，没数据返回空数组 []
 */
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

/**
 * 执行 INSERT / UPDATE / DELETE 操作并自动将数据库保存到磁盘
 *
 * sql.js 在内存中操作数据库，每次写操作后必须调用 saveToFile()
 * 将数据持久化到磁盘文件，否则应用关闭后数据会丢失。
 *
 * @param sql - SQL 语句，参数用 ? 占位
 * @param params - 可选参数，与 ? 按顺序对应
 * @returns 最后插入行的 ID（INSERT 时有用），其他操作返回 0
 */
export function execRun(sql: string, params: any[] = []): number {
  db.run(sql, params)
  saveToFile()
  const result = db.exec('SELECT last_insert_rowid()')
  return (result[0]?.values[0]?.[0] as number) || 0
}
