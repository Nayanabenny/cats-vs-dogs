// Stands in for the operations team's chat or email: prints every notification
const http = require('http');

http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', () => {
    try {
      for (const a of JSON.parse(body).alerts) {
        console.log(`[${a.status.toUpperCase()}] ${a.labels.alertname} (${a.labels.severity}): ${a.annotations.summary}`);
      }
    } catch { console.log('Ignored a request that was not an alert'); }
    res.end();
  });
}).listen(5001, () => console.log('Waiting for alerts...'));
