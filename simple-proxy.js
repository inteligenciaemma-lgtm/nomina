const http = require('http');

const server = http.createServer((req, res) => {
  // Forward all requests to frontend container
  const options = {
    hostname: 'localhost',
    port: 3005,
    path: req.url,
    method: req.method,
    headers: {
      ...req.headers,
      'host': 'nomina.agentesia.cloud'
    }
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    console.error('Proxy error:', err);
    res.writeHead(502);
    res.end('Bad Gateway');
  });

  req.pipe(proxyReq);
});

server.listen(80, () => {
  console.log('Simple proxy server running on port 80 -> localhost:3005');
});