// خادم ثابت بسيط لنشر dist/ على Railway (بلا تبعيات) — مع fallback لتطبيق الصفحة الواحدة
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist')
const port = process.env.PORT || 8080
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain' }

http.createServer((req, res) => {
  if (req.url === '/healthz') { res.writeHead(200); return res.end('ok') }
  let p = decodeURIComponent(req.url.split('?')[0])
  let file = path.normalize(path.join(root, p))
  if (!file.startsWith(root)) { res.writeHead(403); return res.end() }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html')
  const ext = path.extname(file)
  const cache = ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable'
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': p.startsWith('/data/') ? 'public, max-age=86400' : cache })
  fs.createReadStream(file).pipe(res)
}).listen(port, () => console.log(`maher serving dist on :${port}`))
