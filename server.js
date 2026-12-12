const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function createAppServer() {
  return http.createServer((req, res) => {
    const rawUrl = (req.url || '/').split('?')[0];

    if (rawUrl === '/health') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=UTF-8',
        'Cache-Control': 'no-cache'
      });
      res.end(JSON.stringify({
        status: 'ok',
        app: 'taskflow-pro',
        uptime: Math.floor(process.uptime())
      }));
      return;
    }

    let decodedPath;
    try {
      decodedPath = decodeURIComponent(rawUrl);
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end('400 Bad Request');
      return;
    }

    const reqPath = decodedPath === '/' || decodedPath === '' ? '/index.html' : decodedPath;
    const relativePath = reqPath.replace(/^[/\\]+/, '');
    const filePath = path.resolve(PUBLIC_DIR, relativePath);

    // Prevent directory traversal outside PUBLIC_DIR and access to hidden files (.git, .vscode, etc.)
    const segments = relativePath.split(/[/\\]+/);
    if (
      filePath !== PUBLIC_DIR &&
      !filePath.startsWith(PUBLIC_DIR + path.sep) ||
      segments.some(seg => seg.startsWith('.'))
    ) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end('403 Forbidden');
      return;
    }

    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
        res.end('404 Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache'
      });

      fs.createReadStream(filePath).pipe(res);
    });
  });
}

if (require.main === module) {
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}/`);
  });
}

module.exports = { createAppServer };
