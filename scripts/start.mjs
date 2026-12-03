// 个人工作台一键启动脚本（Windows / macOS 通用）
// 由 启动项目.bat（Windows 双击）或 启动项目.command（macOS 双击）调用
// 功能：自动装依赖 → 清理被占用的 3000/5173 端口 → 启动后端和前端
//       重复运行一次 = 自动重启（旧进程会被先清掉）
import { execSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const IS_WIN = process.platform === 'win32'

const SERVICES = [
  { name: '后端', dir: path.join(ROOT, 'backend'), port: 3000 },
  { name: '前端', dir: path.join(ROOT, 'frontend'), port: 5173 }
]

const log = (msg) => console.log(`[启动脚本] ${msg}`)

// 查出占用端口的进程 PID 列表，端口空闲返回 []
function findPidsByPort(port) {
  try {
    if (IS_WIN) {
      const out = execSync('netstat -ano -p TCP', { encoding: 'utf-8' })
      const pids = new Set()
      for (const line of out.split('\n')) {
        const cols = line.trim().split(/\s+/)
        // 列：协议 本地地址 远程地址 状态 PID
        if (cols.length >= 5 && cols[3] === 'LISTENING' && cols[1].endsWith(`:${port}`)) {
          pids.add(cols[4])
        }
      }
      return [...pids]
    }
    const out = execSync(`lsof -ti :${port}`, { encoding: 'utf-8' })
    return out.trim().split('\n').filter((p) => /^\d+$/.test(p))
  } catch {
    return [] // 查不到 = 端口空闲
  }
}

// 端口被占用就结束旧进程（这就是「重启」的实现方式）
function killPort(port) {
  const pids = findPidsByPort(port)
  if (!pids.length) return
  let killed = 0
  for (const pid of pids) {
    try {
      if (IS_WIN) execSync(`taskkill /PID ${pid} /F /T`, { stdio: 'ignore' })
      else process.kill(Number(pid), 'SIGKILL')
      killed++
    } catch {
      /* 有的进程恰好自己退出了，忽略 */
    }
  }
  log(`端口 ${port} 被旧进程占用，已结束 ${killed} 个（PID: ${pids.join(', ')}）`)
}

// 依赖没装就自动装（只有第一次会走到）
function ensureDeps(dir, name) {
  if (existsSync(path.join(dir, 'node_modules'))) return
  log(`${name}首次运行，正在安装依赖，可能需要几分钟…`)
  execSync('npm install', { cwd: dir, stdio: 'inherit' })
}

const children = []
function startService(svc) {
  log(`正在启动${svc.name}（端口 ${svc.port}）…`)
  // Windows 上 npm 实际是 npm.cmd，必须走 shell 才能启动
  const child = spawn('npm', ['run', 'dev'], {
    cwd: svc.dir,
    detached: true, // 独立进程组，方便整组一起关掉
    shell: IS_WIN
  })
  children.push(child)
  const tag = `[${svc.name}]`
  const forward = (buf) =>
    String(buf)
      .split('\n')
      .filter((l) => l.trim())
      .forEach((l) => console.log(`${tag} ${l}`))
  child.stdout.on('data', forward)
  child.stderr.on('data', forward)
  child.on('exit', (code) => console.log(`${tag} 进程已退出（代码 ${code}）`))
}

// 退出时把前后端一起关干净
function stopAll() {
  log('正在停止前后端…')
  for (const child of children) {
    try {
      if (IS_WIN) execSync(`taskkill /PID ${child.pid} /F /T`, { stdio: 'ignore' })
      else process.kill(-child.pid, 'SIGKILL') // 负数 PID = 结束整个进程组
    } catch {
      /* 进程可能已经退出了，忽略 */
    }
  }
  process.exit(0)
}
process.on('SIGINT', stopAll) // Ctrl+C
process.on('SIGTERM', stopAll)
if (!IS_WIN) process.on('SIGHUP', stopAll) // macOS 直接关终端窗口

// ===== 主流程 =====
log('=== 个人工作台 一键启动（重复运行 = 重启）===')
for (const svc of SERVICES) {
  killPort(svc.port)
  ensureDeps(svc.dir, svc.name)
  startService(svc)
}
log('')
log('启动完成！')
log('  前端页面: http://localhost:5173')
log('  后端接口: http://localhost:3000/api/system/health')
log('停止：在本窗口按 Ctrl+C（会同时关掉前后端）')
