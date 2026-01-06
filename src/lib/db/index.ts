import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';
import fs from 'fs';

// 确保数据库目录存在
const dbDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// 创建数据库连接
const sqlite = new Database(path.join(dbDir, 'wms.db'));

// 启用外键约束
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });

// 导出原始数据库连接，用于执行原始SQL
export const rawDb = sqlite;

// 导出 schema
export * from './schema';
