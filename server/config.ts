export function cloudMode() {
  const mode = process.env.TRAINETIC_MODE;
  if (mode === 'cloud') return true;
  if (process.env.VERCEL || (mode && mode !== 'local')) {
    throw new Error('Hosted Trainetic requires TRAINETIC_MODE=cloud.');
  }
  return false;
}

export function appOrigin() {
  const origin = process.env.TRAINETIC_ORIGIN;
  if (!origin) throw new Error('Set TRAINETIC_ORIGIN to the canonical app origin.');
  const url = new URL(origin);
  if (url.origin !== origin || (url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname) && !process.env.VERCEL))) {
    throw new Error('Use an HTTPS origin without a path or trailing slash.');
  }
  return origin;
}

export function isTrusted(request: Request) {
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  if (cloudMode()) {
    const canonical = appOrigin();
    return host === new URL(canonical).host && (!origin || origin === canonical);
  }
  return !!host && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && (!origin || origin === 'http://' + host);
}
