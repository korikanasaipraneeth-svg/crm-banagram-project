import { pool } from '../db/client.js';
import crypto from 'crypto';

let tableSchemas: Record<string, string[]> | null = null;
let fetchPromise: Promise<void> | null = null;

export async function fetchTableSchemas() {
  const res = await pool.query("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'");
  const schemas: Record<string, string[]> = {};
  for (const row of res.rows) {
    if (!schemas[row.table_name]) schemas[row.table_name] = [];
    schemas[row.table_name].push(row.column_name);
  }
  tableSchemas = schemas;
}

export async function ensureSchemas() {
  if (tableSchemas) return;
  if (!fetchPromise) {
    fetchPromise = fetchTableSchemas().catch(e => {
      fetchPromise = null;
      throw e;
    });
  }
  await fetchPromise;
}

export function toSnakeCase(str: string) {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

export function toCamelCase(str: string) {
  return str.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
}

export function mapToDb(tableName: string, data: any) {
  const columns = tableSchemas?.[tableName] || [];
  const mapped: any = {};
  for (const [key, value] of Object.entries(data)) {
    const snake = toSnakeCase(key);
    if (columns.includes(snake)) {
      mapped[snake] = value;
    }
  }
  return mapped;
}

export function mapFromDb(data: any) {
  const mapped: any = {};
  for (const [key, value] of Object.entries(data)) {
    mapped[toCamelCase(key)] = value;
  }
  return mapped;
}

export function assertValidTableName(tableName: string): string {
  if (!tableName || !/^[a-z_][a-z0-9_]*$/.test(tableName)) {
    throw new Error(`Invalid SQL table identifier: ${String(tableName)}`);
  }
  if (tableSchemas && !Object.prototype.hasOwnProperty.call(tableSchemas, tableName)) {
    throw new Error(`Unknown SQL table: ${tableName}`);
  }
  return tableName;
}

export async function genericInsert(tableName: string, data: any) {
  assertValidTableName(tableName);
  await ensureSchemas();
  assertValidTableName(tableName);
  
  const payload = { ...data };
  if (!payload.id) {
    payload.id = crypto.randomUUID();
  }
  
  const dbData = mapToDb(tableName, payload);
  const keys = Object.keys(dbData);
  const values = Object.values(dbData);
  if (keys.length === 0) return null;
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
  let query = `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
  if (keys.includes('id')) {
    const updateCols = keys.filter(k => k !== 'id');
    if (updateCols.length > 0) {
      const updateSet = updateCols.map(k => `${k} = EXCLUDED.${k}`).join(', ');
      query += ` ON CONFLICT (id) DO UPDATE SET ${updateSet}`;
    } else {
      query += ` ON CONFLICT (id) DO NOTHING`;
    }
  }
  query += ` RETURNING *`;
  try {
    const res = await pool.query(query, values);
    return mapFromDb(res.rows[0]);
  } catch (e: any) {
    console.error(`[DB] Error inserting into ${tableName}:`, e.message);
    throw e;
  }
}

export async function genericSelect(tableName: string, filter: any) {
  assertValidTableName(tableName);
  await ensureSchemas();
  assertValidTableName(tableName);
  const dbFilter = filter ? mapToDb(tableName, filter) : {};
  const keys = Object.keys(dbFilter);
  const values = Object.values(dbFilter);
  let query = `SELECT * FROM ${tableName}`;
  if (keys.length > 0) {
    const conditions = keys.map((k, i) => `${k} = $${i + 1}`).join(' AND ');
    query += ` WHERE ${conditions}`;
  }
  try {
    const res = await pool.query(query, values);
    return res.rows.map(mapFromDb);
  } catch (e: any) {
    console.error(`[DB] Error fetching from ${tableName}:`, e.message);
    return [];
  }
}

export async function genericUpdate(tableName: string, id: string, updates: any) {
  assertValidTableName(tableName);
  await ensureSchemas();
  assertValidTableName(tableName);
  const dbData = mapToDb(tableName, updates);
  delete dbData.id;
  const keys = Object.keys(dbData);
  const values = Object.values(dbData);
  if (keys.length === 0) return null;
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
  const query = `UPDATE ${tableName} SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`;
  try {
    const res = await pool.query(query, [...values, id]);
    return res.rows.length > 0 ? mapFromDb(res.rows[0]) : null;
  } catch(e: any) {
    console.error(`[DB] Error updating ${tableName}:`, e.message);
    throw e;
  }
}
