import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createSupabaseAuth } from './auth.js';

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('AI authentication rejects requests without a bearer token', async () => {
  const requireUser = createSupabaseAuth('https://study-mate-test.supabase.co');
  const response = createResponse();
  let continued = false;

  await requireUser({ headers: {} }, response, () => { continued = true; });

  assert.equal(response.statusCode, 401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
  assert.equal(continued, false);
});

test('AI authentication fails closed when the Supabase URL is not configured', async () => {
  const requireUser = createSupabaseAuth(undefined);
  const response = createResponse();
  let continued = false;

  await requireUser({ headers: { authorization: 'Bearer test-token' } }, response, () => { continued = true; });

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.error.code, 'AUTH_NOT_CONFIGURED');
  assert.equal(continued, false);
});

test('AI authentication accepts a valid token signed by the configured project key', async () => {
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const publicJwk = await exportJWK(publicKey);
  publicJwk.kid = 'studymate-test-key';
  publicJwk.alg = 'ES256';
  publicJwk.use = 'sig';
  const jwksServer = createServer((_request, response) => {
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ keys: [publicJwk] }));
  });
  await new Promise((resolve) => jwksServer.listen(0, '127.0.0.1', resolve));

  try {
    const address = jwksServer.address();
    const supabaseUrl = `http://127.0.0.1:${address.port}`;
    const token = await new SignJWT({ role: 'authenticated' })
      .setProtectedHeader({ alg: 'ES256', kid: publicJwk.kid })
      .setIssuer(`${supabaseUrl}/auth/v1`)
      .setAudience('authenticated')
      .setSubject('test-user')
      .setExpirationTime('5m')
      .sign(privateKey);
    const requireUser = createSupabaseAuth(supabaseUrl);
    const response = createResponse();
    const request = { headers: { authorization: `Bearer ${token}` } };
    let continued = false;

    await requireUser(request, response, () => { continued = true; });

    assert.equal(continued, true);
    assert.deepEqual(request.auth, { userId: 'test-user' });

    const anonymousToken = await new SignJWT({ role: 'anon' })
      .setProtectedHeader({ alg: 'ES256', kid: publicJwk.kid })
      .setIssuer(`${supabaseUrl}/auth/v1`)
      .setAudience('authenticated')
      .setSubject('anonymous-user')
      .setExpirationTime('5m')
      .sign(privateKey);
    const rejectedResponse = createResponse();
    let rejectedContinued = false;
    await requireUser(
      { headers: { authorization: `Bearer ${anonymousToken}` } },
      rejectedResponse,
      () => { rejectedContinued = true; },
    );
    assert.equal(rejectedResponse.statusCode, 401);
    assert.equal(rejectedContinued, false);
  } finally {
    await new Promise((resolve, reject) => {
      jwksServer.close((error) => error ? reject(error) : resolve());
    });
  }
});
