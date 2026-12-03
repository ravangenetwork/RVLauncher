const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8008;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

function send404(res) {
  const page = path.join(ROOT, '404.html');
  fs.readFile(page, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end('<h1>404 Not Found</h1>');
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': data.length }).end(data);
  });
}

function sendFile(res, filePath, stat) {
  const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size });
  fs.createReadStream(filePath).pipe(res);
}

http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  // Keep URLs extensionless: /gallery.html -> /gallery, /index.html -> /
  if (urlPath.endsWith('.html')) {
    const clean = urlPath.slice(0, -'.html'.length);
    const target = clean === '' || clean === '/index' ? '/' : clean;
    res.writeHead(301, { Location: target + (new URL(req.url, 'http://localhost').search || '') }).end();
    return;
  }

  let filePath = path.join(ROOT, path.normalize(urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath));

  if (!filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isFile()) {
      sendFile(res, filePath, stat);
      return;
    }
    if (!path.extname(urlPath)) {
      const htmlPath = filePath + '.html';
      fs.stat(htmlPath, (err2, stat2) => {
        if (!err2 && stat2.isFile()) sendFile(res, htmlPath, stat2);
        else send404(res);
      });
      return;
    }
    send404(res);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`RVlauncher site running at http://127.0.0.1:${PORT}`);
});
