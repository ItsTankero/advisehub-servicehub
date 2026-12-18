const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { initDb, closeDb } = require('../server/db');
const { createApp, ADVISOR_ACCESS_TOKEN } = require('../server/app');

const TEST_DB_PATH = path.join(__dirname, '..', 'data', 'advisehub-test.db');
let server;
let baseUrl;

function request(method, route, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(route, baseUrl);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        let json = {};
        try { json = JSON.parse(raw); } catch (_) {}
        resolve({ status: res.statusCode, body: json });
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

test.before(async () => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  await initDb(TEST_DB_PATH);
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await closeDb();
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
});

test('J1 Positive Test: GET /api/requests returns seeded records and supports filtering', async () => {
  const res = await request('GET', '/api/requests?status=Open');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.data));
  assert.ok(res.body.data.length >= 2);
  assert.ok(res.body.data.every((r) => r.status === 'Open'));
});

test('J2 Positive Test: POST /api/requests validates and persists a new advising request', async () => {
  const payload = {
    studentId: '245501',
    studentName: 'Nourhan Adel',
    studentEmail: 'nourhan.adel@msa.edu.eg',
    courseCode: 'CSE405',
    category: 'Graduation Audit',
    urgency: 'Medium',
    description: 'Requesting official credit count check for Spring 2027 graduation.'
  };

  const res = await request('POST', '/api/requests', payload);
  assert.equal(res.status, 201);
  assert.equal(res.body.data.studentId, '245501');
  assert.equal(res.body.data.status, 'Open');
});

test('J2 Negative Test: POST /api/requests rejects invalid student ID and non-MSA email with 400', async () => {
  const badPayload = {
    studentId: '99',
    studentName: 'A',
    studentEmail: 'user@gmail.com',
    courseCode: 'X',
    category: 'InvalidCat',
    urgency: 'Low',
    description: 'Too short'
  };

  const res = await request('POST', '/api/requests', badPayload);
  assert.equal(res.status, 400);
  assert.ok(res.body.fields.studentId);
  assert.ok(res.body.fields.studentEmail);
});

test('Business Rule Test 1 (M3/M4): Duplicate active request in same category returns 409 Conflict', async () => {
  const duplicatePayload = {
    studentId: '241715',
    studentName: 'Baraa Hesham',
    studentEmail: 'baraa.hesham@msa.edu.eg',
    courseCode: 'CSE5531',
    category: 'Schedule Conflict',
    urgency: 'High',
    description: 'Attempting to open a second active Schedule Conflict request.'
  };

  const res = await request('POST', '/api/requests', duplicatePayload);
  assert.equal(res.status, 409);
});

test('Security Test (M4): PATCH /api/requests/:id without valid X-Advisor-Token returns 403 Forbidden', async () => {
  const res = await request('PATCH', '/api/requests/1', {
    status: 'In Review',
    advisorName: 'Dr. Ahmed Ayoub'
  });
  assert.equal(res.status, 403);
});

test('Business Rule Test 2 (M4): Resolving a request without an advisorNote returns 422 Unprocessable Entity', async () => {
  const res = await request(
    'PATCH',
    '/api/requests/1',
    {
      status: 'Resolved',
      advisorName: 'Dr. Ahmed Ayoub',
      advisorNote: ''
    },
    { 'X-Advisor-Token': ADVISOR_ACCESS_TOKEN }
  );
  assert.equal(res.status, 422);
  assert.ok(res.body.fields.advisorNote);
});

test('J3 Positive Test: Authorized advisor resolves request #1 with valid resolution note', async () => {
  const res = await request(
    'PATCH',
    '/api/requests/1',
    {
      status: 'Resolved',
      urgency: 'High',
      advisorName: 'Dr. Ahmed Ayoub',
      advisorNote: 'Approved transfer to Lecture Group A lab slot; updated student schedule.'
    },
    { 'X-Advisor-Token': ADVISOR_ACCESS_TOKEN }
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'Resolved');
});
