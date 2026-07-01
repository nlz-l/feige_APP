<p align="center">
  <h1 align="center">🕊️ 飞鸽记账</h1>
  <p align="center">一款简洁、轻量的个人桌面记账应用，支持 Windows & macOS</p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS-blue" alt="platform">
  <img src="https://img.shields.io/badge/Electron-33.2-blue" alt="electron">
  <img src="https://img.shields.io/badge/React-18.3-61dafb" alt="react">
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178c6" alt="typescript">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="license">
</p>

---

## ✨ 功能

- **💰 支出 & 💵 收入** — 记录每一笔花销和进账，红色支出 / 绿色收入，一目了然
- **🔍 关键词搜索** — 按备注、分类名称快速查找账单，支持与月份/分类组合筛选
- **🎯 月度预算** — 设定每月支出上限，首页进度条实时显示消费进度，超支红色预警
- **📂 两级分类** — 10 个一级大类 + 46 个二级小类，内置默认分类，支持自定义增删改
- **📊 统计图表** — 月度总览卡片 + 分类占比饼图 + 排行柱状图 + 12 个月趋势折线图
- **📁 数据导出** — 一键导出为 Excel（.xlsx），方便在 WPS / Excel 中进一步分析
- **🔒 本地存储** — 所有数据存储在本地 SQLite 数据库，无需联网，隐私安全
- **🌍 跨平台** — 同时支持 Windows 和 macOS

---

## 🚀 快速开始

### 下载安装

1. 从 [Releases](../../releases) 页面下载最新版本
   - Windows：`飞鸽记账_Windows_v1.0.0.zip`
   - macOS：`飞鸽记账-1.0.0.dmg`
2. Windows 用户解压后双击 `飞鸽记账.exe` 运行
3. macOS 用户将 App 拖入「应用程序」文件夹后打开

### 开发者运行

```bash
# 克隆仓库
git clone https://github.com/你的用户名/飞鸽记账.git
cd 飞鸽记账

# 安装依赖
npm install

# 启动开发模式
npm run dev

# 打包 Windows 版本
npm run package:win

# 打包 macOS 版本
npm run package:mac
```

> ⚠️ 如果遇到 `Cannot read properties of undefined (reading 'whenReady')` 错误，请检查并移除 `ELECTRON_RUN_AS_NODE` 环境变量。

---

## 📖 使用文档

详细使用说明请查看 [使用文档.md](./使用文档.md)，包含：

- 记账操作步骤（支出/收入）
- 关键词搜索与账单筛选
- 月度预算设定与进度查看
- 统计图表解读（饼图、柱状图、趋势折线图）
- 分类自定义管理
- 数据导出方法
- 常见问题解答

---

## 🏗️ 技术栈

| 层级 | 选型 |
|------|------|
| 桌面框架 | Electron 33 |
| UI 框架 | React 18 + TypeScript |
| 构建工具 | Vite 5 + electron-vite |
| UI 组件库 | Ant Design 5 |
| 图表库 | ECharts 5 |
| 本地数据库 | sql.js（纯 JS 版 SQLite） |
| 数据导出 | SheetJS (xlsx) |
| 打包工具 | electron-builder |

---

## 📁 项目结构

```
飞鸽记账_APP/
├── src/
│   ├── main/               # Electron 主进程
│   │   ├── index.ts        # 应用入口、窗口管理、IPC 通信
│   │   └── database.ts     # SQLite 数据库初始化与操作
│   ├── preload/
│   │   └── index.ts        # 预加载脚本（安全桥接层）
│   └── renderer/           # React 前端
│       ├── index.html      # HTML 入口
│       └── src/
│           ├── App.tsx      # 主组件（侧边栏导航）
│           ├── pages/       # 四个页面
│           │   ├── Home.tsx       # 账单列表、预算进度、搜索
│           │   ├── AddBill.tsx    # 记一笔
│           │   ├── Statistics.tsx # 统计分析（饼图+柱状图+趋势折线图）
│           │   └── Settings.tsx   # 设置（预算、分类管理、导出）
│           └── components/  # 可复用组件
│               └── BillForm.tsx   # 账单表单
├── package.json
├── electron-builder.yml     # 打包配置
├── electron.vite.config.ts  # 构建配置
├── CLAUDE.md                # 项目文档（AI 开发用）
├── 使用文档.md               # 用户使用手册
└── README.md                # 本文件
```

---

## 🎯 分类体系

| 一级分类 | 二级小类 |
|---------|---------|
| 🍽️ 餐饮饮食 | 早午晚餐、零食饮料、水果生鲜、外卖配送、聚餐请客 |
| 🚗 交通出行 | 公共交通、出租车/网约车、加油充电、停车费、车辆保养 |
| 🛒 购物消费 | 服饰鞋包、数码产品、日用品、美妆护肤、家居百货 |
| 🏠 住房居家 | 房租/房贷、水电燃气、物业费、维修装修、家居用品 |
| ⚕️ 医疗健康 | 门诊就医、药品购买、体检保健、牙科眼科 |
| 📚 教育学习 | 书籍资料、培训课程、考试报名、文具用品 |
| 🎮 休闲娱乐 | 电影演出、旅游度假、游戏充值、运动健身、咖啡茶馆 |
| 🎁 人情往来 | 红包礼金、请客送礼、孝敬长辈、慈善捐款 |
| 💰 金融服务 | 手续费、利息支出、保险费、理财亏损 |
| 📦 其他 | 快递邮寄、证件办理、宠物开销、其他杂项 |

---

## 📄 开源协议

MIT License © 2026

---

<p align="center">
  <sub>用 ❤️ 和 AI 辅助构建</sub>
</p>
