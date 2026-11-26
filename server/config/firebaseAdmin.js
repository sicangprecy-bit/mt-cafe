import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import {
    initializeApp,
    cert,
    getApps
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";

// ==========================================
// FILE PATH CONFIGURATION
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==========================================
// ENVIRONMENT CONFIGURATION
// ==========================================

dotenv.config({
    path: path.resolve(__dirname, "../.env")
});

// ==========================================
// LOAD FIREBASE SERVICE ACCOUNT
//
// Hosted server (Render, Railway, ...):
//   set FIREBASE_SERVICE_ACCOUNT to the full contents of the JSON file.
//
// Your own computer:
//   keep server/firebase-service-account.json (never commit it to Git).
// ==========================================

function loadServiceAccount() {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        try {
            return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        } catch {
            throw new Error(
                "FIREBASE_SERVICE_ACCOUNT is not valid JSON. Paste the whole service account file as one value."
            );
        }
    }

    const serviceAccountPath = path.resolve(
        __dirname,
        "../firebase-service-account.json"
    );

    if (!fs.existsSync(serviceAccountPath)) {
        throw new Error(
            "Firebase credentials not found. Set FIREBASE_SERVICE_ACCOUNT, or add server/firebase-service-account.json for local use."
        );
    }

    return JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));
}

const serviceAccount = loadServiceAccount();

// Some hosts store the private key with literal "\n" characters.
if (typeof serviceAccount.private_key === "string") {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
}

// ==========================================
// VALIDATE FIREBASE CREDENTIALS
// ==========================================

if (
    !serviceAccount.project_id ||
    !serviceAccount.client_email ||
    !serviceAccount.private_key
) {
    throw new Error(
        "Invalid Firebase service account. Check project_id, client_email, and private_key."
    );
}

// ==========================================
// INITIALIZE FIREBASE ADMIN
// ==========================================

const firebaseApp = getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount)
    });

// ==========================================
// FIREBASE AUTHENTICATION
// ==========================================

const adminAuth = getAuth(firebaseApp);

export default adminAuth;
