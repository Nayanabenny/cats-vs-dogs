const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('./app');

let server;
let url;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://localhost:${server.address().port}`;
});

after(() => server.close());

test('health endpoint returns ok', async () => {
  const res = await fetch(`${url}/health`);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { status: 'ok' });
});

test('home page is served', async () => {
  const res = await fetch(url);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /Cats vs Dogs/);
});

test('a vote for cats is counted', async () => {
  const res = await fetch(`${url}/api/vote/cats`, { method: 'POST' });
  assert.strictEqual((await res.json()).votes.cats, 1);
});

test('an invalid vote is rejected', async () => {
  const res = await fetch(`${url}/api/vote/fish`, { method: 'POST' });
  assert.strictEqual(res.status, 400);
});

test('metrics are exposed for Prometheus', async () => {
  const res = await fetch(`${url}/metrics`);
  assert.match(await res.text(), /votes_total\{animal="cats"\} 1/);
});
