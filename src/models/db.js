import dotenv from 'dotenv';
import Database from 'better-sqlite3';
import { sqlFile } from '../settings';

dotenv.config();

export const db = new Database(sqlFile, { readonly: true });
