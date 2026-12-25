const test = require('node:test');
const assert = require('node:assert/strict');
const csrf = require('../middleware/csrf');

const makeResponse = () => {
  const response = { cookies: [], statusCode: 200, body: null };
  response.cookie = (name, value) => response.cookies.push({ name, value });
  response.status = (code) => { response.statusCode = code; return response; };
  response.json = (body) => { response.body = body; return response; };
  return response;
};

test('public project discovery mutations require a matching CSRF token', () => {
  const deniedResponse = makeResponse();
  const deniedRequest = { path: '/api/project-reviews', method: 'POST', cookies: { nwp_csrf: 'a'.repeat(64) }, get: () => '' };
  let deniedNext = false;
  csrf(deniedRequest, deniedResponse, () => { deniedNext = true; });
  assert.equal(deniedNext, false);
  assert.equal(deniedResponse.statusCode, 403);

  const allowedResponse = makeResponse();
  const token = 'b'.repeat(64);
  const allowedRequest = { path: '/api/project-reviews', method: 'POST', cookies: { nwp_csrf: token }, get: (name) => name === 'x-csrf-token' ? token : '' };
  let allowedNext = false;
  csrf(allowedRequest, allowedResponse, () => { allowedNext = true; });
  assert.equal(allowedNext, true);
  assert.equal(allowedResponse.statusCode, 200);
});
