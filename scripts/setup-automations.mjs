import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const AUTOMATIONS_DIR = path.join(ROOT_DIR, '.agent', 'automations')
const SIDECARS_DIR = path.join(os.homedir(), '.gemini', 'config', 'sidecars')

const isDryRun = process.argv.includes('--dry-run')

function resolvePlaceholders(value, vars) {
  if (typeof value === 'string') {
    return value
      .replaceAll('{{WORKSPACE_PATH}}', vars.workspacePath)
      .replaceAll('{{WORKSPACE_POSIX_PATH}}', vars.workspacePosixPath)
      .replaceAll('{{WORKSPACE_URI}}', vars.workspaceUri)
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolvePlaceholders(item, vars))
  }
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = resolvePlaceholders(v, vars)
    }
    return out
  }
  return value
}

function main() {
  if (!fs.existsSync(AUTOMATIONS_DIR)) {
    console.error(`[setup-automations] 找不到範本目錄：${AUTOMATIONS_DIR}`)
    process.exit(1)
  }

  const templateFiles = fs
    .readdirSync(AUTOMATIONS_DIR)
    .filter((name) => name.endsWith('.template.json'))

  if (templateFiles.length === 0) {
    console.log('[setup-automations] 未發現任何 *.template.json 排程範本。')
    return
  }

  const vars = {
    workspacePath: ROOT_DIR,
    workspacePosixPath: ROOT_DIR.replaceAll('\\', '/'),
    workspaceUri: pathToFileURL(ROOT_DIR).href,
  }

  console.log(`[setup-automations] 工作區路徑：${vars.workspacePath}`)
  console.log(`[setup-automations] 目標目錄：${SIDECARS_DIR}`)
  if (isDryRun) {
    console.log('[setup-automations] 目前為 --dry-run 預覽模式，不會實際寫入檔案。\n')
  }

  for (const fileName of templateFiles) {
    const sidecarId = fileName.replace(/\.template\.json$/, '')
    const templatePath = path.join(AUTOMATIONS_DIR, fileName)
    const rawJson = fs.readFileSync(templatePath, 'utf-8')
    const parsed = JSON.parse(rawJson)
    const resolved = resolvePlaceholders(parsed, vars)

    const targetDir = path.join(SIDECARS_DIR, sidecarId)
    const targetPath = path.join(targetDir, 'sidecar.json')
    const output = `${JSON.stringify(resolved, null, 2)}\n`

    if (isDryRun) {
      console.log(`--- [Dry Run] ${sidecarId} -> ${targetPath} ---`)
      console.log(output)
    } else {
      fs.mkdirSync(targetDir, { recursive: true })
      fs.writeFileSync(targetPath, output, 'utf-8')
      console.log(`✓ 已建立排程「${resolved.display_name || sidecarId}」-> ${targetPath}`)
    }
  }

  if (!isDryRun) {
    console.log('\n提醒：新建立的排程預設為停用（DISABLED），請至 Antigravity Automations 儀表板手動點擊 Enable 啟用。')
  }
}

main()
