import { execFile } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('./dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname)
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    const fromRoot = relative(root, file)
    const contentType = types[extname(file)]
    if (!contentType || !fromRoot || fromRoot === '..' || fromRoot.startsWith('..' + sep) || resolve(root, fromRoot) !== file) {
      response.writeHead(404).end()
      return
    }
    const info = await stat(file)
    if (!info.isFile()) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': info.size, 'X-Content-Type-Options': 'nosniff' })
    if (request.method === 'HEAD') return response.end()
    const stream = createReadStream(file)
    stream.on('error', () => response.destroy())
    stream.pipe(response)
  } catch {
    response.writeHead(404).end()
  }
})

server.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port
  console.log('Seoul Side Offline Demo · ' + url)
  console.log('Press Ctrl+C to stop the local server.')
  if (process.platform === 'win32' && !process.argv.includes('--no-open')) {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], () => {})
  }
})
