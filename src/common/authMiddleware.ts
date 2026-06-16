import { RequestHandler } from "express";
import jwt, { JwtHeader, JwtPayload, SigningKeyCallback } from "jsonwebtoken";
import { JwksClient } from "jwks-rsa";
import { asyncHandler } from "./asyncHandler.js";
import { IConfig } from "./config.js";
import { CustomError, ErrorCode } from "./errors.js";

/** Verified identity attached to the request by the auth middleware. */
export interface AuthContext {
  /** "internal" = trusted service-to-service call; "okta" = verified Bearer JWT. */
  provider: "internal" | "okta";
  subject?: string;
  claims?: JwtPayload;
}

// Augment Express's Request so downstream handlers can read req.auth.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/**
 * AGX dual-auth middleware (applied per-route; health stays unauthenticated).
 *
 * Accepts EITHER:
 *   1. A service-to-service shared secret in the `orchestrator_security_token`
 *      header (compared to config). On match → req.auth = { provider:"internal" }.
 *   2. A Bearer JWT in `Authorization`, whose SIGNATURE is verified against a
 *      cached JWKS (jwks-rsa) and whose expiry is validated.
 */
export function createAuthMiddleware(config: IConfig): RequestHandler {
  const jwks = new JwksClient({
    jwksUri: config.JWKS_URI,
    cache: true,
    cacheMaxEntries: 5,
    cacheMaxAge: 10 * 60 * 1000,
    rateLimit: true,
  });

  // jsonwebtoken key resolver: look up the signing key by `kid` from the JWKS.
  const getSigningKey = (header: JwtHeader, callback: SigningKeyCallback): void => {
    jwks.getSigningKey(header.kid, (err, key) => {
      if (err || !key) {
        return callback(err ?? new Error("Signing key not found"));
      }
      callback(null, key.getPublicKey());
    });
  };

  return asyncHandler(async (req, _res, next) => {
    // --- Path 1: internal service-to-service shared secret ------------------
    const sharedSecret = req.header("orchestrator_security_token");
    if (sharedSecret) {
      if (sharedSecret !== config.ORCHESTRATOR_SECURITY_TOKEN) {
        throw new CustomError(
          "Invalid orchestrator security token",
          401,
          ErrorCode.UNAUTHORIZED,
        );
      }
      req.auth = { provider: "internal" };
      return next();
    }

    // --- Path 2: Bearer JWT verified against JWKS ---------------------------
    const authorization = req.header("authorization");
    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new CustomError(
        "Missing or malformed Authorization header",
        401,
        ErrorCode.UNAUTHORIZED,
      );
    }
    const token = authorization.slice("Bearer ".length).trim();

    const claims = await new Promise<JwtPayload>((resolve, reject) => {
      jwt.verify(
        token,
        getSigningKey,
        {
          issuer: config.JWT_ISSUER,
          algorithms: ["RS256"],
          // TODO(seam): set Okta-specific audience (and any required issuer
          // overrides) here once finalized, e.g. `audience: config.OKTA_AUDIENCE`.
        },
        (err, decoded) => {
          if (err || !decoded || typeof decoded === "string") {
            return reject(
              new CustomError(
                `JWT verification failed: ${err?.message ?? "invalid token"}`,
                401,
                ErrorCode.UNAUTHORIZED,
              ),
            );
          }
          resolve(decoded);
        },
      );
    });

    req.auth = { provider: "okta", subject: claims.sub, claims };
    return next();
  });
}
