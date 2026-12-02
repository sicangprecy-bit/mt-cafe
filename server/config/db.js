
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, "../.env")
});

// Optional SSL certificate for TiDB Cloud
let ssl;

if (process.env.DB_SSL_CA_CERT) {
    // Use certificate contents from an environment variable
    ssl = {
        ca: process.env.DB_SSL_CA_CERT
    };
} else if (process.env.DB_SSL_CA) {
    // Use a certificate file from a local path
    ssl = {
        ca: fs.readFileSync(process.env.DB_SSL_CA)
    };
}

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ...(ssl ? { ssl } : {}),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

export default db;
