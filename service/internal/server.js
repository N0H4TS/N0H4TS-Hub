// n0h4ts Internal Metrics Service
// Runs on 127.0.0.1:8888 — only reachable from within the container.
// Not exposed on any host port via docker-compose.

const http = require('http');

const FLAG4 = process.env.FLAG4 || 'n0h4ts{flag4_placeholder}';

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/metrics' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({ service: 'n0h4ts-metrics', secret: FLAG4 }));
    return;
  }

  if (req.url === '/' || req.url === '') {
    res.writeHead(200);
    res.end(JSON.stringify({ service: 'n0h4ts-metrics', status: 'operational', version: '1.0.0' }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(8888, '127.0.0.1', () => {
  console.log('Internal metrics service listening on 127.0.0.1:8888');
});
