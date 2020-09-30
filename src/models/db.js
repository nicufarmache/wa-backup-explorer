import Database from 'better-sqlite3';
import { sqlFile } from '../settings';

export const db = new Database(sqlFile, { readonly: true });
