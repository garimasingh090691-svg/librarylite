const http = require('http');
const fs = require('fs');
const path = require('path');
const { open } = require('./db');
const books = require('./books');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const db = open();

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data ? JSON.parse(data) : {}));
  });
}

function serveStatic(req, res) {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1);
  const full = path.join(PUBLIC_DIR, file);
  fs.readFile(full, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] || 'text/plain' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0];

    if (req.method === 'GET' && url === '/api/books') {
      return send(res, 200, books.list(db));
    }

    if (req.method === 'POST' && url === '/api/books') {
      const body = await readBody(req);
      return send(res, 201, books.add(db, body));
    }

    let m = url.match(/^\/api\/books\/(\d+)\/borrow$/);
    if (req.method === 'POST' && m) {
      const body = await readBody(req);
      return send(res, 200, books.borrow(db, Number(m[1]), body.borrower));
    }

    m = url.match(/^\/api\/books\/(\d+)\/return$/);
    if (req.method === 'POST' && m) {
      return send(res, 200, books.giveBack(db, Number(m[1])));
    }

    if (req.method === 'GET') return serveStatic(req, res);

    send(res, 404, { error: 'Not found' });
  } catch (e) {
    console.log(e);
    send(res, 500, { error: 'Something went wrong' });
  }
});

server.listen(PORT, () => console.log(`LibraryLite running at http://localhost:${PORT}`));
