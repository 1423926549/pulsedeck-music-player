import { protocol } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const MIME_MAP: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.opus': 'audio/opus',
  '.webm': 'audio/webm',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'media',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        corsEnabled: true,
      },
    },
  ]);
}

export function toMediaUrl(filePath: string): string {
  return `media://local?path=${encodeURIComponent(path.resolve(filePath))}`;
}

export function toProxyMediaUrl(remoteUrl: string): string {
  return `media://proxy?url=${encodeURIComponent(remoteUrl)}`;
}

function isAllowedNeteaseHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host.endsWith('.126.net') ||
    host.endsWith('.127.net') ||
    host.endsWith('.163.com') ||
    host === 'music.163.com'
  );
}

async function handleProxyRequest(request: Request, reqUrl: URL): Promise<Response> {
  const rawUrl = reqUrl.searchParams.get('url');
  if (!rawUrl) {
    return new Response('Missing url', { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return new Response('Invalid url', { status: 400 });
  }

  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return new Response('Forbidden protocol', { status: 403 });
  }

  if (!isAllowedNeteaseHost(target.hostname)) {
    return new Response('Forbidden proxy host', { status: 403 });
  }

  const upstreamHeaders: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    Referer: 'https://music.163.com/',
  };

  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    upstreamHeaders.Range = rangeHeader;
  }

  let upstreamRes: globalThis.Response;
  try {
    upstreamRes = await fetch(target.toString(), {
      headers: upstreamHeaders,
    });
  } catch {
    const toggledUrl =
      target.protocol === 'http:'
        ? target.toString().replace(/^http:/i, 'https:')
        : target.toString().replace(/^https:/i, 'http:');
    upstreamRes = await fetch(toggledUrl, {
      headers: upstreamHeaders,
    });
  }

  const rawContentType = upstreamRes.headers.get('content-type') || '';
  const inferredMime = MIME_MAP[path.extname(target.pathname).toLowerCase()] || 'audio/mpeg';
  const contentType =
    !rawContentType || rawContentType.toLowerCase().includes('octet-stream')
      ? inferredMime
      : rawContentType;

  const respHeaders: Record<string, string> = {
    'Content-Type': contentType,
    'Accept-Ranges': upstreamRes.headers.get('accept-ranges') || 'bytes',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=600',
  };

  const contentLength = upstreamRes.headers.get('content-length');
  if (contentLength) respHeaders['Content-Length'] = contentLength;

  const contentRange = upstreamRes.headers.get('content-range');
  if (contentRange) respHeaders['Content-Range'] = contentRange;

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: respHeaders,
  });
}

export function setupMediaProtocol(): void {
  protocol.handle('media', async (request) => {
    try {
      const reqUrl = new URL(request.url);

      if (reqUrl.hostname === 'proxy') {
        return await handleProxyRequest(request, reqUrl);
      }

      if (reqUrl.hostname !== 'local') {
        return new Response('Forbidden host', { status: 403 });
      }
      const rawPath = reqUrl.searchParams.get('path');
      if (!rawPath) {
        return new Response('Missing path', { status: 400 });
      }

      const resolved = path.resolve(rawPath);
      const ext = path.extname(resolved).toLowerCase();
      const mime = MIME_MAP[ext];
      if (!mime) {
        return new Response('Unsupported file type', { status: 403 });
      }

      const stat = await fs.promises.stat(resolved).catch(() => null);
      if (!stat || !stat.isFile()) {
        return new Response('Not found', { status: 404 });
      }

      const totalSize = stat.size;
      const rangeHeader = request.headers.get('range');
      const commonHeaders: Record<string, string> = {
        'Content-Type': mime,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      };

      if (rangeHeader && rangeHeader.startsWith('bytes=')) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
        let start = startStr ? parseInt(startStr, 10) : 0;
        let end = endStr ? parseInt(endStr, 10) : totalSize - 1;

        if (!Number.isFinite(start) || start < 0) start = 0;
        if (!Number.isFinite(end) || end >= totalSize) end = totalSize - 1;
        if (start > end || start >= totalSize) {
          return new Response('Range Not Satisfiable', {
            status: 416,
            headers: {
              ...commonHeaders,
              'Content-Range': `bytes */${totalSize}`,
            },
          });
        }

        const chunkSize = end - start + 1;
        const nodeStream = fs.createReadStream(resolved, { start, end });
        const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

        return new Response(webStream, {
          status: 206,
          headers: {
            ...commonHeaders,
            'Content-Range': `bytes ${start}-${end}/${totalSize}`,
            'Content-Length': String(chunkSize),
          },
        });
      }

      const nodeStream = fs.createReadStream(resolved);
      const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
      return new Response(webStream, {
        status: 200,
        headers: {
          ...commonHeaders,
          'Content-Length': String(totalSize),
        },
      });
    } catch (err) {
      return new Response(`Media error: ${String(err)}`, { status: 500 });
    }
  });
}
