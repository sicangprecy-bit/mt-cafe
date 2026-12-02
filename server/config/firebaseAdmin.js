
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
// ==========================================

let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    // Production: Load credentials from Render environment variable
    try {
        serviceAccount = JSON.parse(
            process.env.FIREBASE_SERVICE_ACCOUNT
        );
    } catch {
        throw new Error(
            "Invalid FIREBASE_SERVICE_ACCOUNT environment variable. Check its JSON format."
        );
    }
} else {
    // Local development: Load credentials from local JSON file
    const serviceAccountPath = path.resolve(
        __dirname,
        "../firebase-service-account.json"
    );

    if (!fs.existsSync(serviceAccountPath)) {
        throw new Error(
            "Firebase credentials not found. Configure FIREBASE_SERVICE_ACCOUNT or provide server/firebase-service-account.json."
        );
    }

    serviceAccount = JSON.parse(
        fs.readFileSync(serviceAccountPath, "utf8")
    );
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
        "Invalid Firebase service account credentials. Check project_id, client_email, and private_key."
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
