import { Request } from 'express';

export interface ParsedMultipartFile {
  fieldName: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface ParsedMultipartResult {
  fields: Record<string, string>;
  files: ParsedMultipartFile[];
}

/**
 * Bounded RFC 7578 multipart/form-data parser with zero external dependencies.
 */
export async function parseMultipartFormData(req: Request, maxTotalBytes: number): Promise<ParsedMultipartResult> {
  const contentType = req.headers['content-type'] || '';
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) {
    throw { status: 400, code: 'INVALID_MULTIPART', message: 'Missing multipart/form-data boundary.' };
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];

  const chunks: Buffer[] = [];
  let total = 0;
  let exceeded = false;

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > maxTotalBytes + 64 * 1024) {
    req.resume();
    throw {
      status: 413,
      code: 'FILE_TOO_LARGE',
      message: `Upload exceeds maximum allowed size of ${Math.round(maxTotalBytes / (1024 * 1024))} MB.`,
    };
  }

  await new Promise<void>((resolve, reject) => {
    req.on('data', (chunk: Buffer) => {
      if (exceeded) return;
      total += chunk.length;
      if (total > maxTotalBytes + 64 * 1024) {
        exceeded = true;
        req.pause();
        reject({
          status: 413,
          code: 'FILE_TOO_LARGE',
          message: `Upload exceeds maximum allowed size of ${Math.round(maxTotalBytes / (1024 * 1024))} MB.`,
        });
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!exceeded) resolve();
    });
    req.on('error', (err) => {
      if (!exceeded) reject(err);
    });
  });

  const bodyBuf = Buffer.concat(chunks);
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const parts: Buffer[] = [];

  let start = bodyBuf.indexOf(boundaryBuf);
  while (start !== -1) {
    const next = bodyBuf.indexOf(boundaryBuf, start + boundaryBuf.length);
    if (next === -1) break;
    // Skip leading CRLF after boundary and trailing CRLF before next boundary
    let partStart = start + boundaryBuf.length;
    if (bodyBuf[partStart] === 0x0d && bodyBuf[partStart + 1] === 0x0a) partStart += 2;
    let partEnd = next;
    if (bodyBuf[partEnd - 2] === 0x0d && bodyBuf[partEnd - 1] === 0x0a) partEnd -= 2;
    if (partEnd > partStart) {
      parts.push(bodyBuf.subarray(partStart, partEnd));
    }
    start = next;
  }

  const fields: Record<string, string> = {};
  const files: ParsedMultipartFile[] = [];

  for (const part of parts) {
    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd === -1) continue;
    const headerText = part.subarray(0, headerEnd).toString('utf8');
    const content = part.subarray(headerEnd + 4);

    const nameMatch = headerText.match(/name="([^"]+)"/i);
    if (!nameMatch) continue;
    const fieldName = nameMatch[1];

    const fileNameMatch = headerText.match(/filename="([^"]*)"/i);
    if (fileNameMatch) {
      const mimeMatch = headerText.match(/Content-Type:\s*([^\r\n;]+)/i);
      files.push({
        fieldName,
        fileName: fileNameMatch[1] || 'upload.bin',
        mimeType: (mimeMatch ? mimeMatch[1] : 'application/octet-stream').trim().toLowerCase(),
        buffer: Buffer.from(content),
      });
    } else {
      fields[fieldName] = content.toString('utf8');
    }
  }

  return { fields, files };
}
