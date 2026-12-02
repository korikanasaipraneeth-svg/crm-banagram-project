import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_STORAGE_ROOT = process.env.STORAGE_ROOT
  ? path.resolve(process.env.STORAGE_ROOT)
  : path.resolve(__dirname, '../../storage/chatter');

export const ALLOWED_UPLOAD_MIMES = new Set<string>([
  'application/pdf',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export function getMaxAttachmentBytes(): number {
  const configured = Number(process.env.CHATTER_MAX_FILE_BYTES);
  return Number.isFinite(configured) && configured > 0 ? configured : 10 * 1024 * 1024;
}

/**
 * Sanitizes a filename to prevent path traversal and unsafe characters.
 */
export function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName || 'attachment.bin').replace(/[\x00-\x1f<>:"/\\|?*]+/g, '_');
  const trimmed = base.replace(/^\.+/, '').slice(0, 180);
  return trimmed || 'attachment.bin';
}

/**
 * Validates actual file magic bytes against declared MIME type to prevent MIME spoofing.
 */
export function validateMagicBytes(buffer: Buffer, declaredMime: string): { valid: boolean; detectedMime: string } {
  if (!ALLOWED_UPLOAD_MIMES.has(declaredMime)) {
    throw { status: 400, code: 'UNSUPPORTED_MIME_TYPE', message: `Unsupported MIME type: ${declaredMime}` };
  }
  if (buffer.length === 0) {
    throw { status: 400, code: 'EMPTY_FILE', message: 'Uploaded file cannot be empty.' };
  }

  // Reject Windows PE (MZ) or ELF executables regardless of extension/MIME
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) {
    throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: 'Executable content (PE/MZ) is strictly prohibited.' };
  }
  if (buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: 'Executable content (ELF) is strictly prohibited.' };
  }

  if (declaredMime === 'application/pdf') {
    const isPdf = buffer.slice(0, 5).toString('ascii') === '%PDF-';
    if (!isPdf) throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: 'File content does not match application/pdf signature.' };
    return { valid: true, detectedMime: 'application/pdf' };
  }

  if (declaredMime === 'image/png') {
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buffer.length < 8 || !buffer.subarray(0, 8).equals(pngSig)) {
      throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: 'File content does not match image/png signature.' };
    }
    return { valid: true, detectedMime: 'image/png' };
  }

  if (declaredMime === 'image/jpeg') {
    if (buffer.length < 3 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
      throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: 'File content does not match image/jpeg signature.' };
    }
    return { valid: true, detectedMime: 'image/jpeg' };
  }

  if (declaredMime === 'image/webp') {
    const riff = buffer.slice(0, 4).toString('ascii') === 'RIFF';
    const webp = buffer.slice(8, 12).toString('ascii') === 'WEBP';
    if (buffer.length < 12 || !riff || !webp) {
      throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: 'File content does not match image/webp signature.' };
    }
    return { valid: true, detectedMime: 'image/webp' };
  }

  if (
    declaredMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    declaredMime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    const isZip = buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
    if (!isZip) {
      throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: `File content does not match Office OpenXML signature for ${declaredMime}.` };
    }
    return { valid: true, detectedMime: declaredMime };
  }

  // text/plain or text/csv: reject binary NUL bytes
  if (declaredMime === 'text/plain' || declaredMime === 'text/csv') {
    if (buffer.includes(0x00)) {
      throw { status: 400, code: 'MIME_SPOOFING_DETECTED', message: `Binary NUL bytes detected in ${declaredMime} file.` };
    }
    return { valid: true, detectedMime: declaredMime };
  }

  return { valid: true, detectedMime: declaredMime };
}

export interface StorageProvider {
  save(tenantId: string, fileName: string, buffer: Buffer): Promise<{ storageKey: string; safeName: string }>;
  read(tenantId: string, storageKey: string): Promise<Buffer>;
  delete(tenantId: string, storageKey: string): Promise<void>;
}

export class LocalDiskStorageProvider implements StorageProvider {
  private readonly rootDir: string;

  constructor(rootDir: string = DEFAULT_STORAGE_ROOT) {
    this.rootDir = path.resolve(rootDir);
    fs.mkdirSync(this.rootDir, { recursive: true });
  }

  private resolveSafePath(tenantId: string, storageKey: string): string {
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeTenant) {
      throw { status: 400, code: 'INVALID_TENANT', message: 'Invalid tenant identifier.' };
    }
    // storageKey format: "<tenantId>/<uuid>-<safeName>"
    if (!storageKey.startsWith(`${safeTenant}/`)) {
      throw { status: 403, code: 'CROSS_TENANT_STORAGE_ACCESS', message: 'Forbidden: storage key does not belong to tenant.' };
    }
    const resolved = path.resolve(this.rootDir, storageKey);
    const tenantDir = path.resolve(this.rootDir, safeTenant);
    if (!resolved.startsWith(tenantDir + path.sep)) {
      throw { status: 400, code: 'PATH_TRAVERSAL_BLOCKED', message: 'Invalid storage path.' };
    }
    return resolved;
  }

  async save(tenantId: string, fileName: string, buffer: Buffer): Promise<{ storageKey: string; safeName: string }> {
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeName = sanitizeFileName(fileName);
    const key = `${safeTenant}/${crypto.randomUUID()}-${safeName}`;
    const fullPath = this.resolveSafePath(safeTenant, key);
    await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.promises.writeFile(fullPath, buffer);
    return { storageKey: key, safeName };
  }

  async read(tenantId: string, storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(tenantId, storageKey);
    if (!fs.existsSync(fullPath)) {
      throw { status: 404, code: 'FILE_NOT_FOUND', message: 'Attachment file not found on storage.' };
    }
    return fs.promises.readFile(fullPath);
  }

  async delete(tenantId: string, storageKey: string): Promise<void> {
    const fullPath = this.resolveSafePath(tenantId, storageKey);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }
}

export const chatterStorage: StorageProvider = new LocalDiskStorageProvider();
