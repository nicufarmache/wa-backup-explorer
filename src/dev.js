import http from 'http';
import https from 'https';
import dotenv from 'dotenv';

dotenv.config();

export const createMediaProxy = () => {
  if (process.env.NODE_ENV === 'production' || !process.env.MEDIA_PROXY_URL) {
    return null;
  }

  const mediaProxyUrl = process.env.MEDIA_PROXY_URL;
  console.log(`Proxying /files/WhatsApp/Media -> ${mediaProxyUrl}`);

  return (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).end();
      return;
    }

    const targetUrl = new URL(`/files/WhatsApp/Media${req.url}`, mediaProxyUrl);
    const client = targetUrl.protocol === 'https:' ? https : http;
    const headers = {};
    for (const header of ['range', 'if-none-match', 'if-modified-since']) {
      if (req.headers[header]) headers[header] = req.headers[header];
    }

    const proxyReq = client.request(
      targetUrl,
      { method: req.method, headers },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
      },
    );

    proxyReq.on('error', (err) => {
      console.error(`Media proxy error for ${targetUrl}: ${err.message}`);
      if (!res.headersSent) res.status(502).end();
    });

    req.on('close', () => {
      if (!proxyReq.destroyed) proxyReq.destroy();
    });

    proxyReq.end();
  };
};
