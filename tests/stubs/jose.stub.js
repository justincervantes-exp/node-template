// Test-only stub for `jose` (an ESM-only package pulled in transitively by
// jwks-rsa). Node can require() ESM natively at runtime, but Jest's CommonJS
// module runtime cannot parse it. The tests authenticate via the internal
// shared-secret path and never invoke JWKS/jose, so any actual access throws a
// clear error rather than silently passing.
module.exports = new Proxy(
  {},
  {
    get() {
      return () => {
        throw new Error("jose is stubbed in tests; JWKS verification is not exercised here");
      };
    },
  },
);
