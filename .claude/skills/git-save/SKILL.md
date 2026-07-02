---
name: git-save
description: Git 保存 — 将代码变更暂存并提交到本地仓库
---

# Git Save 技能

## 概述

将当前工作区的代码变更 `git add` 并 `git commit` 到本地仓库。

## 执行流程

### 1. 检查工作区状态

```bash
git status --short
```

- 如果没有任何变更（输出为空），提示用户"没有需要提交的变更"并退出
- 如果有变更，列出文件清单供用户确认

### 2. 暂存文件

```bash
git add -A
```

暂存所有变更（新增、修改、删除）。

### 3. 生成 Commit Message

根据变更文件自动推断 commit 类型：

| 变更特征 | 类型 | 示例 |
|------|:--:|------|
| 新增文件为主 | `新增` | `新增：用户登录功能` |
| 修改文件为主 | `更新` | `更新：优化账单列表性能` |
| 删除文件为主 | `移除` | `移除：删除废弃的工具函数` |
| 修复 bug | `修复` | `修复：导出 Excel 日期格式错误` |
| 仅文档/注释 | `文档` | `文档：补充代码注释` |

commit message 格式：
```
<类型>：<简要描述>

- 具体变更点 1
- 具体变更点 2

Co-Authored-By: Claude <noreply@anthropic.com>
```

### 4. 提交

```bash
git commit -m "<生成的 commit message>"
```

## 注意事项

- 提交前确认用户是否有未保存的重要工作
- 不要提交包含敏感信息的文件（`.github_token`、`.env` 等）
- commit message 使用中文，方便用户阅读提交历史
