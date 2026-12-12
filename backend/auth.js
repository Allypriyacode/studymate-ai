import { createRemoteJWKSet, decodeProtectedHeader, errors, jwtVerify } from 'jose';

export function createSupabaseAuth(supabaseUrl, legacyJwtSecret) {
  const normalizedUrl = supabaseUrl?.replace(/\/+$/, '');
  const jwks = normalizedUrl
    ? createRemoteJWKSet(new URL(`${normalizedUrl}/auth/v1/.well-known/jwks.json`))
    : null;

  return async function requireSupabaseUser(req, res, next) {
    if (!jwks || !normalizedUrl) {
      return res.status(503).json({
        success: false,
        error: { code: 'AUTH_NOT_CONFIGURED', message: 'Authentication is not configured on the server.' },
      });
    }

    const authorization = req.headers?.authorization;
    const match = typeof authorization === 'string'
      ? authorization.match(/^Bearer\s+([^\s]+)$/i)
      : null;
    if (!match) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Sign in to use this AI feature.' },
      });
    }

    try {
      const token = match[1];
      const header = decodeProtectedHeader(token);
      const claims = {
        issuer: `${normalizedUrl}/auth/v1`,
        audience: 'authenticated',
      };
      const verification = header.alg === 'HS256' && legacyJwtSecret
        ? jwtVerify(token, new TextEncoder().encode(legacyJwtSecret), { ...claims, algorithms: ['HS256'] })
        : jwtVerify(token, jwks, { ...claims, algorithms: ['ES256', 'RS256'] });
      const { payload } = await verification;
      if (payload.role !== 'authenticated' || typeof payload.sub !== 'string' || !payload.sub) {
        return res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Your sign-in session is invalid. Please sign in again.' },
        });
      }

      req.auth = { userId: payload.sub };
      return next();
    } catch (error) {
      if (
        error instanceof errors.JWTExpired
        || error instanceof errors.JWTClaimValidationFailed
        || error instanceof errors.JWTInvalid
        || error instanceof errors.JWSSignatureVerificationFailed
        || error instanceof errors.JWSInvalid
        || error instanceof errors.JWKSNoMatchingKey
      ) {
        return res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Your sign-in session is invalid or expired. Please sign in again.' },
        });
      }

      console.error('Supabase token verification failed.', {
        code: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
      });
      return res.status(503).json({
        success: false,
        error: { code: 'AUTH_UNAVAILABLE', message: 'Authentication could not be verified. Please try again.' },
      });
    }
  };
}
