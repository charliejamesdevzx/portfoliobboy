// Stops a build when the files carry common signs of slipped-in code.
// Vercel runs this before anything else from the project (`buildCommand` in
// vercel.json), so such a commit cannot replace the live site.
// It only reads files: it never imports or runs them.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const SKIPPED_FOLDERS = new Set(['node_modules', '.git', '.vercel', 'dist', 'test-results', 'playwright-report'])
const BINARY = /\.(png|jpe?g|webp|gif|avif|ico|mp3|m4a|wav|ogg|pdf|woff2?|ttf|eot|zip)$/i
const INSTALL_HOOKS = ['preinstall', 'install', 'postinstall', 'prepare', 'prepack', 'postpack', 'prebuild', 'postbuild', 'predev']

export function findRepositoryProblems(files, read) {
  const problems = []
  for (const file of files) {
    if (/^init(\.[cm]?js)?$/.test(file) || /\.orc$/i.test(file)) problems.push(`${file}: a loader that does not belong here`)
    if (/(^|\/)\.vscode\//.test(file) && !file.endsWith('.vscode/extensions.json')) problems.push(`${file}: editor files can run code when the folder is opened`)
    if (BINARY.test(file) || file === 'package-lock.json') continue
    if (/[ \t]{200,}\S/.test(read(file))) problems.push(`${file}: code hidden after a long run of spaces`)
  }
  if (files.includes('package.json')) {
    const { scripts = {} } = JSON.parse(read('package.json'))
    for (const [name, command] of Object.entries(scripts)) {
      const outside = [...command.matchAll(/\bnode\s+([^\s&|;]+)/g)].some(([, file]) => !/^(scripts\/|--)/.test(file))
      if (INSTALL_HOOKS.includes(name)) problems.push(`package.json: "${name}" would run by itself`)
      else if (outside || /curl\s|wget\s|\|\s*(ba)?sh\b/.test(command)) problems.push(`package.json: "${name}" runs code from outside scripts/`)
    }
  }
  return problems
}

export function listFiles(root) {
  const walk = folder => readdirSync(join(root, folder), { withFileTypes: true }).flatMap(entry => {
    const path = folder ? `${folder}/${entry.name}` : entry.name
    if (entry.isDirectory()) return SKIPPED_FOLDERS.has(entry.name) ? [] : walk(path)
    return entry.isFile() ? [path] : []
  })
  try {
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    const files = tracked.split('\0').filter(file => file && existsSync(join(root, file)))
    if (files.length > 0) return files
  } catch { /* an upload without Git history: look at every file instead */ }
  return walk('')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.cwd()
  const files = listFiles(root)
  const problems = findRepositoryProblems(files, file => readFileSync(join(root, file), 'utf8'))
  if (problems.length > 0) {
    console.error(`Build stopped. These files look like injected code:\n${problems.map(problem => `- ${problem}`).join('\n')}`)
    process.exitCode = 1
  } else console.log(`Repository check passed (${files.length} files).`)
}
