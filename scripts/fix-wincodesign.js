// 预打包脚本：修复 winCodeSign 缓存中的符号链接问题
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const cacheDir = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache', 'winCodeSign')

if (!fs.existsSync(cacheDir)) {
  console.log('[fix-wincodesign] Cache dir does not exist, skipping.')
  process.exit(0)
}

const sevenZip = path.join(__dirname, '..', 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe')

const entries = fs.readdirSync(cacheDir)

for (const entry of entries) {
  const fullPath = path.join(cacheDir, entry)

  // 处理 .7z 文件：手动提取
  if (entry.endsWith('.7z')) {
    const dirName = entry.replace('.7z', '')
    const dirPath = path.join(cacheDir, dirName)

    if (fs.existsSync(dirPath)) {
      // 检查是否已修复
      const libPath = path.join(dirPath, 'darwin', '10.12', 'lib')
      const dylib1 = path.join(libPath, 'libcrypto.dylib')
      const dylib2 = path.join(libPath, 'libssl.dylib')

      if (fs.existsSync(dylib1) && fs.existsSync(dylib2)) {
        const stat1 = fs.lstatSync(dylib1)
        // 如果是符号链接（大小很小），则需要修复
        if (stat1.size < 1000) {
          console.log(`[fix-wincodesign] Fixing symlinks in: ${dirName}`)
          const real1 = path.join(libPath, 'libcrypto.1.0.0.dylib')
          const real2 = path.join(libPath, 'libssl.1.0.0.dylib')
          if (fs.existsSync(real1)) {
            fs.unlinkSync(dylib1)
            fs.copyFileSync(real1, dylib1)
          }
          if (fs.existsSync(real2)) {
            fs.unlinkSync(dylib2)
            fs.copyFileSync(real2, dylib2)
          }
        } else {
          console.log(`[fix-wincodesign] Already OK: ${dirName}`)
        }
      }
    } else {
      // 提取 7z 文件，忽略符号链接错误
      console.log(`[fix-wincodesign] Extracting: ${entry}`)
      try {
        execSync(`"${sevenZip}" x -y -snld -bd "${fullPath}" -o"${dirPath}"`, {
          stdio: 'pipe',
        })
        console.log(`[fix-wincodesign] Extracted: ${dirName}`)

        // 修复符号链接
        const libPath = path.join(dirPath, 'darwin', '10.12', 'lib')
        const real1 = path.join(libPath, 'libcrypto.1.0.0.dylib')
        const real2 = path.join(libPath, 'libssl.1.0.0.dylib')
        const dylib1 = path.join(libPath, 'libcrypto.dylib')
        const dylib2 = path.join(libPath, 'libssl.dylib')

        if (fs.existsSync(real1) && !fs.existsSync(dylib1)) {
          fs.copyFileSync(real1, dylib1)
          console.log(`[fix-wincodesign] Created: libcrypto.dylib`)
        }
        if (fs.existsSync(real2) && !fs.existsSync(dylib2)) {
          fs.copyFileSync(real2, dylib2)
          console.log(`[fix-wincodesign] Created: libssl.dylib`)
        }
      } catch (e) {
        // 提取有错误（符号链接），但文件可能已提取
        console.log(`[fix-wincodesign] Extraction had errors (symlinks expected), checking...`)
        const libPath = path.join(dirPath, 'darwin', '10.12', 'lib')
        const real1 = path.join(libPath, 'libcrypto.1.0.0.dylib')
        const real2 = path.join(libPath, 'libssl.1.0.0.dylib')
        const dylib1 = path.join(libPath, 'libcrypto.dylib')
        const dylib2 = path.join(libPath, 'libssl.dylib')

        if (fs.existsSync(real1) && !fs.existsSync(dylib1)) {
          fs.copyFileSync(real1, dylib1)
        }
        if (fs.existsSync(real2) && !fs.existsSync(dylib2)) {
          fs.copyFileSync(real2, dylib2)
        }
      }
    }
  }
}

console.log('[fix-wincodesign] Done.')
