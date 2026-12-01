import { createMiddleware } from 'hono/factory';

const SAFE_REQ_ID_RE = /^[a-zA-Z0-9._-]{1,64}$/;

export const requestId = () =>
  createMiddleware<{ Variables: { requestId: string } }>(async (c, next) => {
    const existing = c.req.header('X-Request-Id');
    const id = existing && SAFE_REQ_ID_RE.test(existing) ? existing : crypto.randomUUID();
    c.set('requestId', id);
    c.header('X-Request-Id', id);
    await next();
  });
