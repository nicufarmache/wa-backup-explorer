import dotenv from 'dotenv';

dotenv.config();

export const testEnvironmentVariable = process.env.TEST_ENV_VARIABLE;
export const sqlFile = process.env.SQL_FILE;
export const contactsFile = process.env.CONTACTS_FILE;
