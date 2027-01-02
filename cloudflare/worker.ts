// Cloudflare serves the site's files by itself, except for the recordings in `public/beacon`.
// Safari only plays a video if the server can send it one piece at a time, which Cloudflare's
// file hosting does not do. So requests for those files come through here first.

type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    if (request.method !== 'GET' || !range || (!range[1] && !range[2])) return env.ASSETS.fetch(request);

    const file = await env.ASSETS.fetch(new Request(request.url));
    if (file.status !== 200) return file;

    const bytes = await file.arrayBuffer();
    const size = bytes.byteLength;
    // "100-199" is a stretch, "100-" runs to the end, and "-100" is the last 100 bytes.
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;

    const headers = new Headers(file.headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.delete('Content-Length');
    if (start > end) {
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    return new Response(bytes.slice(start, end + 1), { status: 206, headers });
  },
};

export default worker;
