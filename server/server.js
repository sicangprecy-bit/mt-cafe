import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { Server } from "socket.io";
import { v2 as cloudinary } from "cloudinary";

import db from "./config/db.js";
import adminAuth from "./config/firebaseAdmin.js";
import transporter from "./config/email.js";

// ==========================================
// ENVIRONMENT CONFIGURATION
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, ".env")
});

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from server/.env");
}

const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:3002",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:5173",
    "https://mt-cafe.vercel.app"
];
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json({ limit: "10mb" }));

// ==========================================
// SOCKET.IO
// ==========================================

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        credentials: true
    }
});

io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    // Customers join only the room belonging to their verified JWT user ID.
    socket.on("joinCustomerRoom", (token) => {
        try {
            const decoded = jwt.verify(
                String(token || ""),
                process.env.JWT_SECRET
            );

            if (!decoded.userId || decoded.role !== "customer") {
                return;
            }

            socket.join(`customer:${decoded.userId}`);
        } catch (error) {
            console.warn("Socket customer room authentication failed.");
        }
    });

    socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
    });
});

// ==========================================
// GENERAL HELPERS
// ==========================================

const generateToken = (customer) => {
    return jwt.sign(
        {
            userId: customer.id,
            role: customer.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    );
};

const createPendingToken = (userId, purpose) => {
    return jwt.sign(
        {
            userId,
            purpose
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "10m"
        }
    );
};

const verifyPendingToken = (token) => {
    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const allowedPurposes = [
            "login_otp",
            "register_otp",
            "password_reset"
        ];

        if (
            !allowedPurposes.includes(decoded.purpose) ||
            !decoded.userId
        ) {
            return null;
        }

        return decoded;
    } catch {
        return null;
    }
};

const formatCustomer = (customer) => ({
    id: customer.id,
    fullName: customer.full_name,
    email: customer.email,
    role: customer.role,
    accountStatus: customer.account_status,
    authProvider: customer.auth_provider,
    profilePicture: customer.profile_picture || null
});

const generateOTP = () => {
    return crypto
        .randomInt(100000, 1000000)
        .toString();
};

const hashOTP = (otp) => {
    return crypto
        .createHmac("sha256", process.env.JWT_SECRET)
        .update(otp)
        .digest("hex");
};

const compareOTP = (providedOTP, storedHash) => {
    const providedHash = Buffer.from(
        hashOTP(providedOTP),
        "hex"
    );

    const savedHash = Buffer.from(
        storedHash,
        "hex"
    );

    return (
        providedHash.length === savedHash.length &&
        crypto.timingSafeEqual(
            providedHash,
            savedHash
        )
    );
};

const normalizeEmail = (email) => {
    return String(email || "")
        .trim()
        .toLowerCase();
};

const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// ==========================================
// CUSTOMER AUTHENTICATION MIDDLEWARE
// ==========================================

const authenticateCustomer = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Please sign in to continue."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (!decoded.userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        req.userId = decoded.userId;
        req.userRole = decoded.role;

        next();

    } catch {
        return res.status(401).json({
            success: false,
            message: "Your session has expired. Please sign in again."
        });
    }
};

// ==========================================
// STAFF AUTHENTICATION MIDDLEWARE
// ==========================================

const authenticateStaff = async (req, res, next) => {
    try {
        const [users] = await db.execute(
            `
            SELECT
                id,
                role,
                account_status
            FROM users
            WHERE id = ?
            LIMIT 1
            `,
            [req.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Staff account not found."
            });
        }

        const staff = users[0];

        if (staff.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active."
            });
        }

        if (!["admin", "cashier"].includes(staff.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access staff features."
            });
        }

        req.staffId = staff.id;
        req.staffRole = staff.role;

        next();

    } catch (error) {
        console.error("Staff authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify staff access."
        });
    }
};

// ==========================================
// ADMIN-ONLY MIDDLEWARE
// ==========================================

const authenticateAdmin = (req, res, next) => {
    if (req.staffRole !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Only administrators can perform this action."
        });
    }

    next();
};

// ==========================================
// GET ORDER STATUS ENUM VALUES
// ==========================================

const getAllowedOrderStatuses = async (connection = db) => {
    const [columns] = await connection.execute(
        `
        SELECT COLUMN_TYPE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'orders'
        AND COLUMN_NAME = 'order_status'
        LIMIT 1
        `
    );

    if (columns.length === 0) {
        throw new Error("Order status column was not found.");
    }

    const columnType = columns[0].COLUMN_TYPE;

    const matches = [
        ...columnType.matchAll(/'((?:[^'\\]|\\.)*)'/g)
    ];

    return matches.map((match) =>
        match[1]
            .replace(/\\'/g, "'")
            .replace(/\\\\/g, "\\")
    );
};

// ==========================================
// ORDER STATUS TRANSITIONS
// ==========================================

const getNextOrderStatuses = (currentStatus, allowedStatuses) => {
    const transitions = {
        pending: [
            "confirmed",
            "preparing",
            "cancelled",
            "canceled"
        ],

        confirmed: [
            "preparing",
            "cancelled",
            "canceled"
        ],

        preparing: [
            "ready",
            "cancelled",
            "canceled"
        ],

        ready: [
            "out_for_delivery",
            "completed"
        ],

        out_for_delivery: [
            "completed"
        ]
    };

    return (transitions[currentStatus] || []).filter(
        (status) => allowedStatuses.includes(status)
    );
};

// ==========================================
// CUSTOMER NOTIFICATION HELPER
// ==========================================

const createCustomerNotification = async ({
    userId,
    orderId = null,
    title,
    message,
    notificationType = "order",
    connection = db
}) => {
    const [result] = await connection.execute(
        `
        INSERT INTO notifications (
            user_id,
            order_id,
            title,
            message,
            notification_type,
            is_read
        )
        VALUES (?, ?, ?, ?, ?, 0)
        `,
        [userId, orderId, title, message, notificationType]
    );

    const notification = {
    id: result.insertId,
    user_id: userId,
    order_id: orderId,
    title,
    message,
    notification_type: notificationType,
    is_read: 0,
    created_at: new Date()
};

emitCustomerNotification(userId, notification);

return notification;
};

const emitCustomerNotification = (userId, notification) => {
    io.to(`customer:${userId}`).emit("newNotification", notification);
    io.to(`customer:${userId}`).emit("notificationsUpdated", {
        userId,
        notificationId: notification.id
    });
};

// ==========================================
// EMAIL OTP
// ==========================================
const sendOTPEmail = async (
    email,
    otp,
    purpose = "login"
) => {
    let subject = "M&T Cafe Email Verification";
    let heading = "Verify Your Email";
    let description = "Use this verification code to continue signing in.";

    if (purpose === "register") {
        subject = "M&T Cafe Account Verification";
        heading = "Complete Your Registration";
        description = "Use this code to activate your M&T Cafe account.";
    }

    if (purpose === "password_reset") {
        subject = "M&T Cafe Password Reset";
        heading = "Reset Your Password";
        description = "Use this code to verify your email before changing your password.";
    }

    const text = `${heading}

Your verification code is ${otp}.

This code expires in 5 minutes. Do not share this code with anyone.`;

    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 30px; border: 1px solid #eeeeee; border-radius: 14px;">
            <h2 style="color: #171717;">M&T Cafe</h2>
            <h3>${heading}</h3>
            <p>${description}</p>

            <div style="background: #f5f5f5; padding: 20px; text-align: center; border-radius: 10px; margin: 25px 0;">
                <h1 style="letter-spacing: 10px; color: #171717;">
                    ${otp}
                </h1>
            </div>

            <p>This code expires in <strong>5 minutes</strong>.</p>

            <p style="color: #777777; font-size: 13px;">
                If you did not request this code, you can ignore this email.
                Never share your verification code with anyone.
            </p>

            <hr style="border: none; border-top: 1px solid #eeeeee; margin-top: 25px;" />

            <p style="font-size: 12px; color: #999999;">
                © 2026 M&T Cafe. All rights reserved.
            </p>
        </div>
    `;

    const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
    const secret = process.env.GOOGLE_SCRIPT_SECRET;

    if (!scriptUrl || !secret) {
        throw new Error("Google Apps Script email settings are missing.");
    }

    const response = await fetch(scriptUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            secret,
            email,
            subject,
            text,
            html
        }),
        signal: AbortSignal.timeout(15000)
    });

    const responseText = await response.text();

    let result;

    try {
        result = JSON.parse(responseText);
    } catch {
        throw new Error("Google Apps Script returned an invalid response.");
    }

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || `Email service failed (${response.status}).`
        );
    }

    console.log(`OTP email sent successfully to ${email}`);
};

// ==========================================
// LOGIN / REGISTRATION OTP HELPERS
// ==========================================

const saveOTP = async (userId, otp) => {
    const otpHash = hashOTP(otp);

    await db.execute(
        `
        INSERT INTO login_otps
            (user_id, otp_hash, expires_at, attempts, last_sent_at)
        VALUES
            (
                ?,
                ?,
                DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE),
                0,
                UTC_TIMESTAMP()
            )
        ON DUPLICATE KEY UPDATE
            otp_hash = VALUES(otp_hash),
            expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE),
            attempts = 0,
            last_sent_at = UTC_TIMESTAMP()
        `,
        [userId, otpHash]
    );
};

const startEmailVerification = async (
    customer,
    purpose
) => {
    const otp = generateOTP();

    await saveOTP(customer.id, otp);

    try {
        await sendOTPEmail(
            customer.email,
            otp,
            purpose === "register_otp"
                ? "register"
                : "login"
        );
    } catch (error) {
        await db.execute(
            "DELETE FROM login_otps WHERE user_id = ?",
            [customer.id]
        );

        throw error;
    }

    return createPendingToken(
        customer.id,
        purpose
    );
};

// ==========================================
// PASSWORD RESET OTP HELPERS
// ==========================================

const savePasswordResetOTP = async (userId, otp) => {
    const otpHash = hashOTP(otp);

    await db.execute(
        `
        INSERT INTO password_reset_otps
            (user_id, otp_hash, expires_at, attempts, last_sent_at)
        VALUES
            (
                ?,
                ?,
                DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE),
                0,
                UTC_TIMESTAMP()
            )
        ON DUPLICATE KEY UPDATE
            otp_hash = VALUES(otp_hash),
            expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE),
            attempts = 0,
            last_sent_at = UTC_TIMESTAMP()
        `,
        [userId, otpHash]
    );
};

const sendPasswordResetCode = async (customer) => {
    const otp = generateOTP();

    await savePasswordResetOTP(
        customer.id,
        otp
    );

    try {
        await sendOTPEmail(
            customer.email,
            otp,
            "password_reset"
        );
    } catch (error) {
        await db.execute(
            "DELETE FROM password_reset_otps WHERE user_id = ?",
            [customer.id]
        );

        throw error;
    }
};

// ==========================================
// API HEALTH CHECK
// ==========================================

app.get("/api", (req, res) => {
    res.json({
        success: true,
        message: "M&T Cafe API is running!",
        port: String(PORT)
    });
});

// ==========================================
// PROFILE ROUTE TEST
// ==========================================

app.get("/api/profile-test", (req, res) => {
    res.json({
        success: true,
        message: "The updated server.js is running!"
    });
});

// ==========================================
// DATABASE TEST
// ==========================================

app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            message: "MySQL connected successfully!",
            database: rows[0].database_name
        });

    } catch (error) {
        console.error("Database test error:", error);

        res.status(500).json({
            success: false,
            message: "MySQL connection failed."
        });
    }
});

// ==========================================
// CUSTOMER REGISTRATION
// ==========================================


app.post("/api/auth/register", async (req, res) => {
    try {
        const fullName = String(
            req.body.fullName || ""
        ).trim();

        const email = normalizeEmail(req.body.email);
        const password = String(req.body.password || "");

        if (fullName.length < 2 || fullName.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid full name."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must contain 8 to 72 characters."
            });
        }

        const [existingUsers] = await db.execute(
            "SELECT id FROM users WHERE email = ? LIMIT 1",
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const [result] = await db.execute(
            `
            INSERT INTO users
                (full_name, email, password_hash, role, account_status, auth_provider)
            VALUES
                (?, ?, ?, 'customer', 'inactive', 'local')
            `,
            [fullName, email, passwordHash]
        );

        const customer = {
            id: result.insertId,
            full_name: fullName,
            email,
            role: "customer",
            account_status: "inactive",
            auth_provider: "local"
        };

        // Generate the verification token BEFORE attempting email delivery.
        const pendingToken = createPendingToken(
            customer.id,
            "register_otp"
        );

        // Start sending the OTP without blocking registration.
startEmailVerification(
    customer,
    "register_otp"
).catch((emailError) => {
    console.error(
        "Registration OTP email error:",
        emailError
    );
});
        return res.status(201).json({
            success: true,
            requiresOtp: true,
            requiresOTP: true,
            pendingToken,
            emailSent: false,
message: "Your account was created. Your verification email is being processed."
        });

    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create your account. Please try again."
        });
    }
});


// ==========================================
// CUSTOMER EMAIL LOGIN
// ==========================================

app.post("/api/auth/login", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = String(req.body.password || "");

        if (!isValidEmail(email) || !password) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email and password."
            });
        }

        const [rows] = await db.execute(
            "SELECT * FROM users WHERE email = ? LIMIT 1",
            [email]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const customer = rows[0];

        // Accounts created with Google can ALSO sign in with their email once
        // they have a password (they create one through "Forgot password").
        if (customer.account_status === "inactive") {
            return res.status(403).json({
                success: false,
                message: "Please complete your email verification first."
            });
        }

        if (customer.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not currently available."
            });
        }

        if (!customer.password_hash) {
            // Google-only account that has no password yet.
            if (customer.auth_provider === "google") {
                return res.status(400).json({
                    success: false,
                    message: "This account was created with Google and has no password yet. Tap \"Forgot password\" to create one, or continue with Google."
                });
            }

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            customer.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // No OTP on login. OTP is only used when creating a new account.
        return res.json({
            success: true,
            message: "Signed in successfully.",
            token: generateToken(customer),
            user: formatCustomer(customer)
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to sign in. Please try again."
        });
    }
});

// ==========================================
// VERIFY LOGIN / REGISTRATION OTP
// ==========================================

app.post("/api/auth/verify-login-otp", async (req, res) => {
    try {
        const pendingToken = req.body.pendingToken;
        const otp = String(req.body.otp || "").trim();

        if (!pendingToken || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid verification code."
            });
        }

        const decoded = verifyPendingToken(pendingToken);

        if (
            !decoded ||
            !["login_otp", "register_otp"].includes(decoded.purpose)
        ) {
            return res.status(401).json({
                success: false,
                message: "Your verification session has expired. Please sign in again."
            });
        }

        const [otpRows] = await db.execute(
            `
            SELECT *,
                (expires_at <= UTC_TIMESTAMP()) AS is_expired
            FROM login_otps
            WHERE user_id = ?
            LIMIT 1
            `,
            [decoded.userId]
        );

        if (otpRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Verification code not found. Please request another code."
            });
        }

        const savedOTP = otpRows[0];

        if (Number(savedOTP.is_expired) === 1) {
            await db.execute(
                "DELETE FROM login_otps WHERE user_id = ?",
                [decoded.userId]
            );

            return res.status(400).json({
                success: false,
                message: "Your verification code has expired. Please request another code."
            });
        }

        if (Number(savedOTP.attempts) >= 5) {
            await db.execute(
                "DELETE FROM login_otps WHERE user_id = ?",
                [decoded.userId]
            );

            return res.status(429).json({
                success: false,
                message: "Too many incorrect attempts. Please request a new code."
            });
        }

        const validOTP = compareOTP(otp, savedOTP.otp_hash);

        if (!validOTP) {
            await db.execute(
                `
                UPDATE login_otps
                SET attempts = attempts + 1
                WHERE user_id = ?
                `,
                [decoded.userId]
            );

            return res.status(400).json({
                success: false,
                message: "Incorrect verification code."
            });
        }

        const [users] = await db.execute(
            "SELECT * FROM users WHERE id = ? LIMIT 1",
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer account not found."
            });
        }

        const customer = users[0];

        if (decoded.purpose === "register_otp") {
            await db.execute(
                `
                UPDATE users
                SET account_status = 'active'
                WHERE id = ?
                `,
                [customer.id]
            );

            customer.account_status = "active";

        } else if (customer.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active."
            });
        }

        await db.execute(
            "DELETE FROM login_otps WHERE user_id = ?",
            [customer.id]
        );

        return res.json({
            success: true,
            message: "Email verified successfully.",
            token: generateToken(customer),
            user: formatCustomer(customer)
        });

    } catch (error) {
        console.error("OTP verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify your code."
        });
    }
});

// ==========================================
// RESEND LOGIN / REGISTRATION OTP
// ==========================================

app.post("/api/auth/resend-login-otp", async (req, res) => {
    try {
        const { pendingToken } = req.body;

        const decoded = verifyPendingToken(pendingToken);

        if (
            !decoded ||
            !["login_otp", "register_otp"].includes(decoded.purpose)
        ) {
            return res.status(401).json({
                success: false,
                message: "Your verification session has expired."
            });
        }

        const [users] = await db.execute(
            "SELECT * FROM users WHERE id = ? LIMIT 1",
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer account not found."
            });
        }

        const customer = users[0];

        if (
            decoded.purpose === "register_otp" &&
            customer.account_status !== "inactive"
        ) {
            return res.status(400).json({
                success: false,
                message: "This account has already been activated."
            });
        }

        if (
            decoded.purpose === "login_otp" &&
            customer.account_status !== "active"
        ) {
            return res.status(403).json({
                success: false,
                message: "Your account is not active."
            });
        }

        const [existingOTP] = await db.execute(
            `
            SELECT
                TIMESTAMPDIFF(
                    SECOND,
                    last_sent_at,
                    UTC_TIMESTAMP()
                ) AS seconds_since_sent
            FROM login_otps
            WHERE user_id = ?
            `,
            [customer.id]
        );

        if (existingOTP.length > 0) {
            const elapsed = Number(existingOTP[0].seconds_since_sent);

            if (elapsed < 60) {
                return res.status(429).json({
                    success: false,
                    retryAfter: Math.max(1, 60 - elapsed),
                    message: "Please wait before requesting another code."
                });
            }
        }

        await startEmailVerification(customer, decoded.purpose);

        return res.json({
            success: true,
            message: "A new verification code has been sent to your email."
        });

    } catch (error) {
        console.error("Resend OTP error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to resend your verification code."
        });
    }
});

// ==========================================
// FORGOT PASSWORD - REQUEST OTP
// ==========================================

app.post("/api/auth/forgot-password", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const [users] = await db.execute(
            `
            SELECT *
            FROM users
            WHERE email = ?
            AND account_status = 'active'
            LIMIT 1
            `,
            [email]
        );

        if (users.length === 0) {
            return res.json({
                success: true,
                message: "If an account exists for this email, a verification code will be sent."
            });
        }

        const customer = users[0];

        // Google accounts are allowed here too: this is how they create a
        // password so they can also sign in with their email.

        const [existingOTP] = await db.execute(
            `
            SELECT
                TIMESTAMPDIFF(
                    SECOND,
                    last_sent_at,
                    UTC_TIMESTAMP()
                ) AS seconds_since_sent
            FROM password_reset_otps
            WHERE user_id = ?
            `,
            [customer.id]
        );

        if (existingOTP.length > 0) {
            const elapsed = Number(existingOTP[0].seconds_since_sent);

            if (elapsed < 60) {
                return res.status(429).json({
                    success: false,
                    retryAfter: Math.max(1, 60 - elapsed),
                    message: "Please wait before requesting another verification code."
                });
            }
        }

        await sendPasswordResetCode(customer);

        return res.json({
            success: true,
            message: "A password reset verification code has been sent to your email."
        });

    } catch (error) {
        console.error("Forgot password error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to process your request. Please try again."
        });
    }
});

// ==========================================
// FORGOT PASSWORD - VERIFY OTP
// ==========================================

app.post("/api/auth/verify-reset-otp", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const otp = String(req.body.otp || "").trim();

        if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email and valid 6-digit code."
            });
        }

        const [users] = await db.execute(
            `
            SELECT *
            FROM users
            WHERE email = ?
            AND account_status = 'active'
            AND auth_provider IN ('local', 'google')
            LIMIT 1
            `,
            [email]
        );

        if (users.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code."
            });
        }

        const customer = users[0];

        const [otpRows] = await db.execute(
            `
            SELECT *,
                (expires_at <= UTC_TIMESTAMP()) AS is_expired
            FROM password_reset_otps
            WHERE user_id = ?
            LIMIT 1
            `,
            [customer.id]
        );

        if (otpRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Verification code not found. Please request another code."
            });
        }

        const savedOTP = otpRows[0];

        if (Number(savedOTP.is_expired) === 1) {
            await db.execute(
                "DELETE FROM password_reset_otps WHERE user_id = ?",
                [customer.id]
            );

            return res.status(400).json({
                success: false,
                message: "Your verification code has expired. Please request another code."
            });
        }

        if (Number(savedOTP.attempts) >= 5) {
            await db.execute(
                "DELETE FROM password_reset_otps WHERE user_id = ?",
                [customer.id]
            );

            return res.status(429).json({
                success: false,
                message: "Too many incorrect attempts. Please request a new code."
            });
        }

        const validOTP = compareOTP(otp, savedOTP.otp_hash);

        if (!validOTP) {
            await db.execute(
                `
                UPDATE password_reset_otps
                SET attempts = attempts + 1
                WHERE user_id = ?
                `,
                [customer.id]
            );

            return res.status(400).json({
                success: false,
                message: "Incorrect verification code."
            });
        }

        await db.execute(
            "DELETE FROM password_reset_otps WHERE user_id = ?",
            [customer.id]
        );

        const resetToken = jwt.sign(
            {
                userId: customer.id,
                purpose: "password_reset"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "10m"
            }
        );

        return res.json({
            success: true,
            resetToken,
            message: "Email verified. You can now create a new password."
        });

    } catch (error) {
        console.error("Verify reset OTP error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to verify your code."
        });
    }
});

// ==========================================
// FORGOT PASSWORD - RESET PASSWORD
// ==========================================

app.post("/api/auth/reset-password", async (req, res) => {
    try {
        const resetToken = req.body.resetToken;
        const newPassword = String(req.body.newPassword || "");

        if (!resetToken) {
            return res.status(400).json({
                success: false,
                message: "Password reset session is missing."
            });
        }

        if (newPassword.length < 8 || newPassword.length > 72) {
            return res.status(400).json({
                success: false,
                message: "Your password must contain 8 to 72 characters."
            });
        }

        let decoded;

        try {
            decoded = jwt.verify(
                resetToken,
                process.env.JWT_SECRET
            );
        } catch {
            return res.status(401).json({
                success: false,
                message: "Your password reset session has expired. Please start again."
            });
        }

        if (
            decoded.purpose !== "password_reset" ||
            !decoded.userId
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid password reset session."
            });
        }

        const [users] = await db.execute(
            `
            SELECT id, auth_provider, account_status
            FROM users
            WHERE id = ?
            LIMIT 1
            `,
            [decoded.userId]
        );

        if (
            users.length === 0 ||
            !["local", "google"].includes(users[0].auth_provider) ||
            users[0].account_status !== "active"
        ) {
            return res.status(404).json({
                success: false,
                message: "Customer account not found."
            });
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);

        await db.execute(
            `
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
            `,
            [passwordHash, decoded.userId]
        );

        return res.json({
            success: true,
            message: "Your password has been changed successfully. You can now sign in."
        });

    } catch (error) {
        console.error("Reset password error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to reset your password. Please try again."
        });
    }
});

// ==========================================
// FORGOT PASSWORD - RESEND OTP
// ==========================================

app.post("/api/auth/resend-reset-otp", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);

        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const [users] = await db.execute(
            `
            SELECT *
            FROM users
            WHERE email = ?
            AND account_status = 'active'
            AND auth_provider IN ('local', 'google')
            LIMIT 1
            `,
            [email]
        );

        if (users.length === 0) {
            return res.json({
                success: true,
                message: "If an account exists for this email, a new code will be sent."
            });
        }

        const customer = users[0];

        const [existingOTP] = await db.execute(
            `
            SELECT
                TIMESTAMPDIFF(
                    SECOND,
                    last_sent_at,
                    UTC_TIMESTAMP()
                ) AS seconds_since_sent
            FROM password_reset_otps
            WHERE user_id = ?
            `,
            [customer.id]
        );

        if (existingOTP.length > 0) {
            const elapsed = Number(existingOTP[0].seconds_since_sent);

            if (elapsed < 60) {
                return res.status(429).json({
                    success: false,
                    retryAfter: Math.max(1, 60 - elapsed),
                    message: "Please wait before requesting another code."
                });
            }
        }

        await sendPasswordResetCode(customer);

        return res.json({
            success: true,
            message: "A new password reset code has been sent to your email."
        });

    } catch (error) {
        console.error("Resend reset OTP error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to resend your verification code."
        });
    }
});

// ==========================================
// GOOGLE SIGN-IN
// ==========================================

app.post("/api/auth/google", async (req, res) => {
    try {
        const { idToken } = req.body;

        if (!idToken) {
            return res.status(400).json({
                success: false,
                message: "Google authentication token is missing."
            });
        }

        const decodedToken = await adminAuth.verifyIdToken(idToken);

        if (!decodedToken.email || !decodedToken.email_verified) {
            return res.status(401).json({
                success: false,
                message: "Please use a verified Google email address."
            });
        }

        const email = normalizeEmail(decodedToken.email);

        const fullName =
            decodedToken.name ||
            email.split("@")[0];

        const profilePicture = decodedToken.picture || null;
        const firebaseUid = decodedToken.uid;

        const [users] = await db.execute(
            `
            SELECT *
            FROM users
            WHERE email = ? OR firebase_uid = ?
            LIMIT 1
            `,
            [email, firebaseUid]
        );

        let customer;

        if (users.length > 0) {
            customer = users[0];

            if (
                customer.account_status === "suspended" ||
                customer.account_status !== "active"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Your account is not currently available."
                });
            }

            await db.execute(
                `
                UPDATE users
                SET
                    firebase_uid = ?,
                    auth_provider = 'google',
                    account_status = 'active',
                    profile_picture = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                `,
                [
                    firebaseUid,
                    profilePicture,
                    customer.id
                ]
            );

            customer.firebase_uid = firebaseUid;
            customer.auth_provider = "google";
            customer.account_status = "active";
            customer.profile_picture = profilePicture;

        } else {
            const [result] = await db.execute(
                `
                INSERT INTO users
                    (
                        full_name,
                        email,
                        password_hash,
                        role,
                        account_status,
                        firebase_uid,
                        auth_provider,
                        profile_picture
                    )
                VALUES
                    (?, ?, NULL, 'customer', 'active', ?, 'google', ?)
                `,
                [
                    fullName,
                    email,
                    firebaseUid,
                    profilePicture
                ]
            );

            customer = {
                id: result.insertId,
                full_name: fullName,
                email,
                role: "customer",
                account_status: "active",
                auth_provider: "google",
                profile_picture: profilePicture
            };
        }

        return res.json({
            success: true,
            message: "Google sign-in successful.",
            token: generateToken(customer),
            user: formatCustomer(customer)
        });

    } catch (error) {
        console.error("Google authentication error:", error);

        res.status(401).json({
            success: false,
            message: "Unable to authenticate your Google account."
        });
    }
});

// ==========================================
// CUSTOMER PROFILE - GET PROFILE
// ==========================================

app.get(
    "/api/customer/profile",
    authenticateCustomer,
    async (req, res) => {
        try {
            const [users] = await db.execute(
                `
                SELECT
                    id,
                    full_name,
                    email,
                    phone,
                    role,
                    account_status,
                    auth_provider,
                    profile_picture,
                    created_at
                FROM users
                WHERE id = ?
                LIMIT 1
                `,
                [req.userId]
            );

            if (users.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer account not found."
                });
            }

            const customer = users[0];

            if (
                customer.role !== "customer" ||
                customer.account_status !== "active"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Your account is not available."
                });
            }

            return res.json({
                success: true,
                user: {
                    id: customer.id,
                    fullName: customer.full_name,
                    email: customer.email,
                    phone: customer.phone || "",
                    role: customer.role,
                    authProvider: customer.auth_provider,
                    profilePicture: customer.profile_picture || null,
                    createdAt: customer.created_at
                }
            });

        } catch (error) {
            console.error("Get customer profile error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to retrieve your profile."
            });
        }
    }
);

// ==========================================
// CUSTOMER PROFILE - UPDATE PROFILE
// ==========================================

app.put(
    "/api/customer/profile",
    authenticateCustomer,
    async (req, res) => {
        try {
            const fullName = String(req.body.fullName || "").trim();
            const phone = String(req.body.phone || "").trim();

            if (fullName.length < 2 || fullName.length > 150) {
                return res.status(400).json({
                    success: false,
                    message: "Full name must contain 2 to 150 characters."
                });
            }

            if (phone.length > 30) {
                return res.status(400).json({
                    success: false,
                    message: "Phone number is too long."
                });
            }

            // Optional profile photo:
            // not sent = keep current, "" or null = remove, data URL = new photo
            const photoProvided = Object.prototype.hasOwnProperty.call(
                req.body,
                "profilePicture"
            );

            let profilePicture = null;

            if (photoProvided && req.body.profilePicture) {
                const photoText = String(req.body.profilePicture);

                if (photoText.length > 700000) {
                    return res.status(400).json({
                        success: false,
                        message: "Your photo is too large. Please choose a smaller one."
                    });
                }

                if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photoText)) {
                    return res.status(400).json({
                        success: false,
                        message: "Please upload a valid JPG, PNG, or WebP photo."
                    });
                }

                profilePicture = photoText;
            }

            const [users] = await db.execute(
                `
                SELECT id, role, account_status
                FROM users
                WHERE id = ?
                LIMIT 1
                `,
                [req.userId]
            );

            if (users.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer account not found."
                });
            }

            if (
                users[0].role !== "customer" ||
                users[0].account_status !== "active"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Your account is not available."
                });
            }

            const updateValues = [fullName, phone || null];

            if (photoProvided) {
                updateValues.push(profilePicture);
            }

            updateValues.push(req.userId);

            await db.execute(
                `
                UPDATE users
                SET
                    full_name = ?,
                    phone = ?,
                    ${photoProvided ? "profile_picture = ?," : ""}
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                `,
                updateValues
            );

            const [updatedUsers] = await db.execute(
                `
                SELECT
                    id,
                    full_name,
                    email,
                    phone,
                    role,
                    account_status,
                    auth_provider,
                    profile_picture,
                    created_at
                FROM users
                WHERE id = ?
                LIMIT 1
                `,
                [req.userId]
            );

            const customer = updatedUsers[0];

            return res.json({
                success: true,
                message: "Your profile has been updated successfully.",
                user: {
                    id: customer.id,
                    fullName: customer.full_name,
                    email: customer.email,
                    phone: customer.phone || "",
                    role: customer.role,
                    authProvider: customer.auth_provider,
                    profilePicture: customer.profile_picture || null,
                    createdAt: customer.created_at
                }
            });

        } catch (error) {
            console.error("Update customer profile error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update your profile."
            });
        }
    }
);


// ==========================================
// CUSTOMER DELIVERY DETAILS (saved phone + address)
// Paste into server.js right after the "CUSTOMER PROFILE - UPDATE PROFILE"
// route. Uses the same authenticateCustomer and db as your other routes.
// ==========================================

const toDeliveryJson = (row) => ({
    phone: row.phone || "",
    building: row.address_building || "",
    street: row.address_street || "",
    barangay: row.address_barangay || "",
    landmark: row.address_landmark || ""
});

app.get("/api/customer/delivery-details", authenticateCustomer, async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT phone, address_building, address_street,
                    address_barangay, address_landmark
             FROM users WHERE id = ? LIMIT 1`,
            [req.userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "Customer account not found." });
        }

        return res.json({ success: true, details: toDeliveryJson(rows[0]) });
    } catch (error) {
        console.error("Get delivery details error:", error);
        return res.status(500).json({ success: false, message: "Unable to load delivery details." });
    }
});

app.put("/api/customer/delivery-details", authenticateCustomer, async (req, res) => {
    try {
        const clean = (value, max) => String(value || "").trim().slice(0, max);

        const phone = clean(req.body.phone, 30);
        const building = clean(req.body.building, 150);
        const street = clean(req.body.street, 150);
        const barangay = clean(req.body.barangay, 100);
        const landmark = clean(req.body.landmark, 200);

        if (phone && !/^[0-9+()\-\s]{7,30}$/.test(phone)) {
            return res.status(400).json({ success: false, message: "Please enter a valid phone number." });
        }

        await db.execute(
            `UPDATE users
             SET phone = ?, address_building = ?, address_street = ?,
                 address_barangay = ?, address_landmark = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND role = 'customer'`,
            [phone || null, building || null, street || null,
             barangay || null, landmark || null, req.userId]
        );

        return res.json({
            success: true,
            details: { phone, building, street, barangay, landmark }
        });
    } catch (error) {
        console.error("Save delivery details error:", error);
        return res.status(500).json({ success: false, message: "Unable to save delivery details." });
    }
});

// ==========================================
// CUSTOMER NOTIFICATIONS - GET ALL
// ==========================================

app.get(
    "/api/customer/notifications",
    authenticateCustomer,
    async (req, res) => {
        try {
            if (req.userRole !== "customer") {
                return res.status(403).json({
                    success: false,
                    message: "Customer access only."
                });
            }

            const [notifications] = await db.execute(
                `
                SELECT
                    id,
                    user_id,
                    order_id,
                    title,
                    message,
                    notification_type,
                    is_read,
                    created_at
                FROM notifications
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT 50
                `,
                [req.userId]
            );

            const [unreadRows] = await db.execute(
                `
                SELECT COUNT(*) AS unreadCount
                FROM notifications
                WHERE user_id = ?
                AND is_read = 0
                `,
                [req.userId]
            );

            return res.json({
                success: true,
                notifications,
                unreadCount: Number(unreadRows[0].unreadCount)
            });

        } catch (error) {
            console.error("Get customer notifications error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to retrieve notifications."
            });
        }
    }
);

// ==========================================
// CUSTOMER NOTIFICATIONS - MARK ONE AS READ
// ==========================================

app.patch(
    "/api/customer/notifications/:id/read",
    authenticateCustomer,
    async (req, res) => {
        try {
            const notificationId = Number(req.params.id);

            if (!Number.isSafeInteger(notificationId) || notificationId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid notification ID."
                });
            }

            const [result] = await db.execute(
                `
                UPDATE notifications
                SET is_read = 1
                WHERE id = ?
                AND user_id = ?
                `,
                [notificationId, req.userId]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Notification not found."
                });
            }

            return res.json({
                success: true,
                message: "Notification marked as read."
            });

        } catch (error) {
            console.error("Mark notification as read error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update notification."
            });
        }
    }
);

// ==========================================
// CUSTOMER NOTIFICATIONS - MARK ALL AS READ
// ==========================================

app.patch(
    "/api/customer/notifications/read-all",
    authenticateCustomer,
    async (req, res) => {
        try {
            await db.execute(
                `
                UPDATE notifications
                SET is_read = 1
                WHERE user_id = ?
                AND is_read = 0
                `,
                [req.userId]
            );

            return res.json({
                success: true,
                message: "All notifications marked as read."
            });

        } catch (error) {
            console.error("Mark all notifications as read error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update notifications."
            });
        }
    }
);


// ==========================================
// CUSTOMER ORDER HISTORY - GET ORDERS
// ==========================================

app.get(
    "/api/customer/orders",
    authenticateCustomer,
    async (req, res) => {
        try {
            const [orders] = await db.execute(
                `
                SELECT
                    id,
                    order_number,
                    user_id,
                    order_type,
                    delivery_address,
                    subtotal,
                    discount,
                    delivery_fee,
                    total_amount,
                    promo_code,
                    payment_method,
                    payment_status,
                    order_status,
                    customer_notes,
                    pickup_time,
                    created_at,
                    updated_at
                FROM orders
                WHERE user_id = ?
                ORDER BY created_at DESC
                `,
                [req.userId]
            );

            if (orders.length === 0) {
                return res.json({
                    success: true,
                    orders: [],
                    message: "You have no previous orders yet."
                });
            }

            const orderIds = orders.map(order => order.id);
            const placeholders = orderIds.map(() => "?").join(",");

            const [items] = await db.execute(
                `
                SELECT
                    id,
                    order_id,
                    product_id,
                    product_name,
                    product_price,
                    quantity,
                    subtotal,
                    special_instructions
                FROM order_items
                WHERE order_id IN (${placeholders})
                ORDER BY id ASC
                `,
                orderIds
            );

            const itemsByOrder = {};

            for (const item of items) {
                if (!itemsByOrder[item.order_id]) {
                    itemsByOrder[item.order_id] = [];
                }

                itemsByOrder[item.order_id].push({
                    id: item.id,
                    productId: item.product_id,
                    productName: item.product_name,
                    productPrice: Number(item.product_price),
                    quantity: Number(item.quantity),
                    subtotal: Number(item.subtotal),
                    specialInstructions: item.special_instructions
                });
            }

            const formattedOrders = orders.map(order => ({
                id: order.id,
                orderNumber: order.order_number,
                orderType: order.order_type,
                deliveryAddress: order.delivery_address,
                subtotal: Number(order.subtotal),
                discount: Number(order.discount),
                deliveryFee: Number(order.delivery_fee),
                totalAmount: Number(order.total_amount),
                promoCode: order.promo_code,
                paymentMethod: order.payment_method,
                paymentStatus: order.payment_status,
                orderStatus: order.order_status,
                customerNotes: order.customer_notes,
                pickupTime: order.pickup_time,
                createdAt: order.created_at,
                updatedAt: order.updated_at,
                items: itemsByOrder[order.id] || []
            }));

            return res.json({
                success: true,
                orders: formattedOrders
            });

        } catch (error) {
            console.error("Customer order history error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to retrieve your order history."
            });
        }
    }
);

// ==========================================
// CREATE CUSTOMER ORDER - MYSQL CHECKOUT
// ==========================================

app.post(
    "/api/customer/orders",
    authenticateCustomer,
    async (req, res) => {
        let connection;
        let transactionStarted = false;

        try {
            if (req.userRole !== "customer") {
                return res.status(403).json({
                    success: false,
                    message: "Only customer accounts can place orders."
                });
            }

            const {
                items,
                orderType,
                promoCode,
                paymentMethod,
                deliveryAddress,
                customerNotes,
                pickupTime
            } = req.body;

            if (!["delivery", "pickup"].includes(orderType)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order type."
                });
            }

            if (!["cash", "gcash"].includes(paymentMethod)) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a valid payment method."
                });
            }

            const cleanAddress = String(
                deliveryAddress || ""
            ).trim();

            if (orderType === "delivery" && !cleanAddress) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter your delivery address."
                });
            }

            if (cleanAddress.length > 500) {
                return res.status(400).json({
                    success: false,
                    message: "Delivery address is too long."
                });
            }

            const cleanNotes = String(
                customerNotes || ""
            ).trim();

            if (cleanNotes.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Customer notes must not exceed 1000 characters."
                });
            }

            if (!Array.isArray(items) || items.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart is empty."
                });
            }

            if (items.length > 50) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains too many items."
                });
            }

            for (const item of items) {
                const productId = Number(item.id);
                const quantity = Number(item.quantity);

                if (
                    !Number.isSafeInteger(productId) ||
                    productId < 1 ||
                    !Number.isSafeInteger(quantity) ||
                    quantity < 1 ||
                    quantity > 100
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid product or quantity."
                    });
                }

                if (
                    item.selectedOption !== null &&
                    item.selectedOption !== undefined &&
                    typeof item.selectedOption !== "string"
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid product option."
                    });
                }
            }

            const [customers] = await db.execute(
                `
                SELECT id, role, account_status
                FROM users
                WHERE id = ?
                LIMIT 1
                `,
                [req.userId]
            );

            if (
                customers.length === 0 ||
                customers[0].role !== "customer" ||
                customers[0].account_status !== "active"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Your customer account is not available."
                });
            }

            connection = await db.getConnection();

            await connection.beginTransaction();
            transactionStarted = true;

            // Scheduled pickup (optional). Empty / "asap" = as soon as possible.
            let validatedPickupTime = null;

            if (
                pickupTime !== undefined &&
                pickupTime !== null &&
                pickupTime !== "" &&
                pickupTime !== "asap"
            ) {
                if (orderType !== "pickup") {
                    throw new Error(
                        "A pickup time can only be chosen for pickup orders."
                    );
                }

                validatedPickupTime = await validatePickupSlot(
                    connection,
                    pickupTime
                );
            }

            let subtotal = 0;
            const verifiedItems = [];

            for (const item of items) {
                const productId = Number(item.id);
                const quantity = Number(item.quantity);

                const selectedOption = String(
                    item.selectedOption || ""
                ).trim();

                const [products] = await connection.execute(
                    `
                    SELECT
                        id,
                        product_name,
                        price,
                        availability
                    FROM products
                    WHERE id = ?
                    LIMIT 1
                    FOR UPDATE
                    `,
                    [productId]
                );

                if (products.length === 0) {
                    throw new Error(
                        `Product ID ${productId} does not exist.`
                    );
                }

                const product = products[0];

                if (
                    String(product.availability).toLowerCase() !== "available"
                ) {
                    throw new Error(
                        `${product.product_name} is currently unavailable.`
                    );
                }

                let actualPrice = Number(product.price);

                if (selectedOption) {
                    const [variants] = await connection.execute(
                        `
                        SELECT
                            id,
                            product_id,
                            option_name,
                            price
                        FROM product_variants
                        WHERE product_id = ?
                        AND option_name = ?
                        LIMIT 1
                        `,
                        [productId, selectedOption]
                    );

                    if (variants.length === 0) {
                        throw new Error(
                            `${selectedOption} option is unavailable for ${product.product_name}.`
                        );
                    }

                    actualPrice = Number(variants[0].price);

                } else {
                    const [availableVariants] = await connection.execute(
                        `
                        SELECT id
                        FROM product_variants
                        WHERE product_id = ?
                        LIMIT 1
                        `,
                        [productId]
                    );

                    if (availableVariants.length > 0) {
                        throw new Error(
                            `Please select an option for ${product.product_name}.`
                        );
                    }
                }

                if (!Number.isFinite(actualPrice) || actualPrice < 0) {
                    throw new Error(
                        `Invalid price for ${product.product_name}.`
                    );
                }

                const itemSubtotal = actualPrice * quantity;

                subtotal += itemSubtotal;

                verifiedItems.push({
                    productId,
                    productName: product.product_name,
                    price: actualPrice,
                    quantity,
                    subtotal: itemSubtotal,
                    selectedOption
                });
            }

            const validPromoCodes = [
                "MTAntique2026",
                "SACStudent",
                "SeniorDiscount"
            ];

            const normalizedPromo = String(
                promoCode || ""
            ).trim();

            const discount =
                validPromoCodes.includes(normalizedPromo)
                    ? Math.min(20, subtotal)
                    : 0;

            const deliveryFee = orderType === "delivery" ? 50 : 0;

            const totalAmount = Math.max(
                0,
                subtotal + deliveryFee - discount
            );

            const orderNumber =
                `MT-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

            const paymentStatus = "pending";

            const [orderResult] = await connection.execute(
                `
                INSERT INTO orders (
                    order_number,
                    user_id,
                    order_type,
                    delivery_address,
                    subtotal,
                    discount,
                    delivery_fee,
                    total_amount,
                    promo_code,
                    payment_method,
                    payment_status,
                    customer_notes,
                    pickup_time
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
                [
                    orderNumber,
                    req.userId,
                    orderType,
                    orderType === "delivery" ? cleanAddress : null,
                    subtotal,
                    discount,
                    deliveryFee,
                    totalAmount,
                    discount > 0 ? normalizedPromo : null,
                    paymentMethod,
                    paymentStatus,
                    cleanNotes || null,
                    validatedPickupTime
                ]
            );

            const orderId = orderResult.insertId;

            for (const item of verifiedItems) {
                const specialInstructions = item.selectedOption
                    ? `Option: ${item.selectedOption}`
                    : null;

                await connection.execute(
                    `
                    INSERT INTO order_items (
                        order_id,
                        product_id,
                        product_name,
                        product_price,
                        quantity,
                        subtotal,
                        special_instructions
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    `,
                    [
                        orderId,
                        item.productId,
                        item.productName,
                        item.price,
                        item.quantity,
                        item.subtotal,
                        specialInstructions
                    ]
                );
            }

            await connection.commit();
transactionStarted = false;

try {
    await createCustomerNotification({
        userId: req.userId,
        orderId,
        title: "Order Received",
        message: "Your order has been received.",
        notificationType: "order"
    });
} catch (notificationError) {
    console.error(
        "Checkout notification error:",
        notificationError
    );
}

io.emit("newOrder", {
    orderId,
    orderNumber,
    userId: req.userId,
    orderType,
    paymentMethod,
    paymentStatus,
    orderStatus: "pending",
    pickupTime: validatedPickupTime
});

            return res.status(201).json({
                success: true,
                message: "Order placed successfully.",
                order: {
                    id: orderId,
                    queueNumber: orderNumber,
                    orderNumber,
                    orderType,
                    deliveryAddress: orderType === "delivery"
                        ? cleanAddress
                        : null,
                    customerNotes: cleanNotes || null,
                    pickupTime: validatedPickupTime,
                    paymentMethod,
                    paymentStatus,
                    subtotal,
                    discount,
                    deliveryFee,
                    total: totalAmount,
                    status: "pending",
                    items: verifiedItems
                }
            });

        } catch (error) {
            if (connection && transactionStarted) {
                await connection.rollback();
                transactionStarted = false;
            }

            console.error("Create customer order error:", error);

            return res.status(400).json({
                success: false,
                message: error.message || "Unable to place your order."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

// ==========================================
// ESTIMATED WAIT TIME + SCHEDULED PICKUP
//
// Routes added here:
//   GET /api/wait-estimate[?orderId=123]   public   estimated wait
//   GET /api/pickup-slots                  public   open pickup slots
//   GET /api/staff/wait-settings           admin    read wait numbers
//   PUT /api/staff/wait-settings           admin    change wait numbers
//
// Wait formula:
//   minutes = min(max, base + queuedItems * perItem + (busy ? busyExtra : 0))
//
// Pickup slots: every 15 minutes, today and tomorrow, inside opening
// hours, starting after the current wait. Each slot holds a limited
// number of orders. Times are stored as text with the Philippine offset
// (for example 2026-12-02T15:30:00+08:00) so the server's own timezone
// never changes them.
// ==========================================

await db.execute(
    `
    CREATE TABLE IF NOT EXISTS app_settings (
        setting_key VARCHAR(50) PRIMARY KEY,
        setting_value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ON UPDATE CURRENT_TIMESTAMP
    )
    `
).catch((error) => {
    console.error("Could not create app_settings table:", error.message);
});

// Add orders.pickup_time once (NULL = "as soon as possible").
try {
    const [pickupColumns] = await db.execute(
        `
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'orders'
        AND COLUMN_NAME = 'pickup_time'
        LIMIT 1
        `
    );

    if (pickupColumns.length === 0) {
        await db.execute(
            "ALTER TABLE orders ADD COLUMN pickup_time VARCHAR(25) NULL"
        );
        await db.execute(
            "CREATE INDEX idx_orders_pickup_time ON orders (pickup_time)"
        );
        console.log("Added orders.pickup_time column.");
    }
} catch (error) {
    console.error("Could not add orders.pickup_time:", error.message);
}

// ---------- wait settings ----------

const DEFAULT_WAIT_SETTINGS = {
    baseMinutes: 5,
    perItemMinutes: 2,
    maxMinutes: 60,
    busyMode: false,
    busyExtraMinutes: 10
};

const wholeNumberInRange = (value, min, max) => {
    const number = Number(value);

    return Number.isInteger(number) && number >= min && number <= max
        ? number
        : null;
};

// Returns { value } when valid, or { error } with a message for the admin.
const validateWaitSettings = (input) => {
    const baseMinutes = wholeNumberInRange(input?.baseMinutes, 0, 120);
    const perItemMinutes = wholeNumberInRange(input?.perItemMinutes, 0, 30);
    const maxMinutes = wholeNumberInRange(input?.maxMinutes, 5, 240);
    const busyExtraMinutes = wholeNumberInRange(input?.busyExtraMinutes, 0, 120);

    if (baseMinutes === null) {
        return { error: "Base minutes must be a whole number from 0 to 120." };
    }
    if (perItemMinutes === null) {
        return { error: "Minutes per drink must be a whole number from 0 to 30." };
    }
    if (maxMinutes === null) {
        return { error: "Maximum wait must be a whole number from 5 to 240." };
    }
    if (busyExtraMinutes === null) {
        return { error: "Busy-mode extra must be a whole number from 0 to 120." };
    }
    if (typeof input.busyMode !== "boolean") {
        return { error: "Busy mode must be on or off." };
    }
    if (maxMinutes < baseMinutes) {
        return { error: "Maximum wait cannot be lower than the base minutes." };
    }

    return {
        value: {
            baseMinutes,
            perItemMinutes,
            maxMinutes,
            busyMode: input.busyMode,
            busyExtraMinutes
        }
    };
};

const loadWaitSettings = async () => {
    try {
        const [rows] = await db.execute(
            `
            SELECT setting_value
            FROM app_settings
            WHERE setting_key = 'wait_time'
            LIMIT 1
            `
        );

        if (rows.length === 0) return { ...DEFAULT_WAIT_SETTINGS };

        const result = validateWaitSettings({
            ...DEFAULT_WAIT_SETTINGS,
            ...JSON.parse(rows[0].setting_value)
        });

        return result.value || { ...DEFAULT_WAIT_SETTINGS };
    } catch (error) {
        console.error("Load wait settings error:", error);
        return { ...DEFAULT_WAIT_SETTINGS };
    }
};

// ---------- Philippine time helpers (UTC+8, no daylight saving) ----------

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const pad2 = (number) => String(number).padStart(2, "0");

const manilaParts = (ms) => {
    const date = new Date(ms + MANILA_OFFSET_MS);

    return {
        y: date.getUTCFullYear(),
        m: date.getUTCMonth() + 1,
        d: date.getUTCDate(),
        h: date.getUTCHours(),
        min: date.getUTCMinutes(),
        dow: date.getUTCDay()
    };
};

const toManilaIso = (y, m, d, h, min) =>
    `${y}-${pad2(m)}-${pad2(d)}T${pad2(h)}:${pad2(min)}:00+08:00`;

const manilaIsoFromMs = (ms) => {
    const p = manilaParts(ms);
    return toManilaIso(p.y, p.m, p.d, p.h, p.min);
};

const formatClock = (minuteOfDay) => {
    const hour = Math.floor(minuteOfDay / 60);
    const minute = minuteOfDay % 60;

    return `${hour % 12 === 0 ? 12 : hour % 12}:${pad2(minute)} ${
        hour >= 12 ? "PM" : "AM"
    }`;
};

// ---------- wait estimate ----------

// Orders scheduled further than this far ahead do not make today's
// "as soon as possible" wait longer.
const SCHEDULED_COUNTS_WITHIN_MIN = 30;

const computeWait = async (orderId = null) => {
    const settings = await loadWaitSettings();

    const params = [
        manilaIsoFromMs(Date.now() + SCHEDULED_COUNTS_WITHIN_MIN * 60000)
    ];

    let aheadClause = "";

    if (orderId) {
        aheadClause = "AND o.id < ?";
        params.push(orderId);
    }

    const [rows] = await db.execute(
        `
        SELECT
            COUNT(DISTINCT o.id) AS queued_orders,
            COALESCE(SUM(oi.quantity), 0) AS queued_items
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE o.order_status IN ('pending', 'confirmed', 'preparing')
        AND (o.pickup_time IS NULL OR o.pickup_time <= ?)
        ${aheadClause}
        `,
        params
    );

    const queuedOrders = Number(rows[0].queued_orders);
    const queuedItems = Number(rows[0].queued_items);

    const minutes = Math.min(
        settings.maxMinutes,
        settings.baseMinutes +
            queuedItems * settings.perItemMinutes +
            (settings.busyMode ? settings.busyExtraMinutes : 0)
    );

    return {
        minutes,
        queuedOrders,
        queuedItems,
        busyMode: settings.busyMode
    };
};

// PUBLIC: estimate for a new order, or for one order (counts orders ahead).
app.get("/api/wait-estimate", async (req, res) => {
    try {
        const orderId = Number(req.query.orderId);
        const hasOrderId = Number.isSafeInteger(orderId) && orderId > 0;

        const wait = await computeWait(hasOrderId ? orderId : null);

        return res.json({ success: true, ...wait });
    } catch (error) {
        console.error("Wait estimate error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to estimate the wait time."
        });
    }
});

// ADMIN: read the numbers
app.get(
    "/api/staff/wait-settings",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        return res.json({
            success: true,
            settings: await loadWaitSettings()
        });
    }
);

// ADMIN: change the numbers
app.put(
    "/api/staff/wait-settings",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const result = validateWaitSettings(req.body);

            if (result.error) {
                return res.status(400).json({
                    success: false,
                    message: result.error
                });
            }

            await db.execute(
                `
                INSERT INTO app_settings (setting_key, setting_value)
                VALUES ('wait_time', ?)
                ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
                `,
                [JSON.stringify(result.value)]
            );

            return res.json({
                success: true,
                message: "Wait time settings saved.",
                settings: result.value
            });
        } catch (error) {
            console.error("Save wait settings error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to save the wait time settings."
            });
        }
    }
);

// ---------- scheduled pickup ----------

// Opening hours by day (0 = Sunday), 24-hour time. Keep in sync with the
// hours shown on the website until they live in AdminSettings.
const OPENING_HOURS = {
    0: [9, 18],
    1: [7, 20],
    2: [7, 20],
    3: [7, 20],
    4: [7, 20],
    5: [7, 20],
    6: [8, 21]
};

const PICKUP_SLOT_MINUTES = 15;
const PICKUP_SLOT_CAPACITY = Number(process.env.PICKUP_SLOT_CAPACITY || 5);
const LAST_PICKUP_BEFORE_CLOSE_MIN = 30;
const PICKUP_DAYS_AHEAD = 1; // today + tomorrow

const buildPickupSlots = async (executor = db) => {
    const nowMs = Date.now();
    const wait = await computeWait();

    const [booked] = await executor.execute(
        `
        SELECT pickup_time, COUNT(*) AS total
        FROM orders
        WHERE pickup_time IS NOT NULL
        AND pickup_time >= ?
        AND order_status NOT IN ('cancelled', 'canceled')
        GROUP BY pickup_time
        `,
        [manilaIsoFromMs(nowMs)]
    );

    const bookedBySlot = new Map(
        booked.map((row) => [row.pickup_time, Number(row.total)])
    );

    const days = [];

    for (let offset = 0; offset <= PICKUP_DAYS_AHEAD; offset++) {
        const p = manilaParts(nowMs + offset * 24 * 60 * 60 * 1000);
        const hours = OPENING_HOURS[p.dow];
        const slots = [];

        if (hours) {
            const openMinute = hours[0] * 60;
            const lastMinute =
                hours[1] * 60 - LAST_PICKUP_BEFORE_CLOSE_MIN;

            let startMinute = openMinute;

            if (offset === 0) {
                // Earliest slot = now + current wait, rounded up.
                const earliest =
                    Math.ceil(
                        (p.h * 60 + p.min + wait.minutes) /
                            PICKUP_SLOT_MINUTES
                    ) * PICKUP_SLOT_MINUTES;

                startMinute = Math.max(openMinute, earliest);
            }

            for (
                let minute = startMinute;
                minute <= lastMinute;
                minute += PICKUP_SLOT_MINUTES
            ) {
                const time = toManilaIso(
                    p.y,
                    p.m,
                    p.d,
                    Math.floor(minute / 60),
                    minute % 60
                );

                slots.push({
                    time,
                    label: formatClock(minute),
                    remaining: Math.max(
                        0,
                        PICKUP_SLOT_CAPACITY - (bookedBySlot.get(time) || 0)
                    )
                });
            }
        }

        days.push({
            date: `${p.y}-${pad2(p.m)}-${pad2(p.d)}`,
            label:
                offset === 0
                    ? "Today"
                    : offset === 1
                        ? "Tomorrow"
                        : `${p.y}-${pad2(p.m)}-${pad2(p.d)}`,
            slots
        });
    }

    return {
        days,
        capacity: PICKUP_SLOT_CAPACITY,
        waitMinutes: wait.minutes
    };
};

// Used by checkout. Throws a customer-friendly Error if the slot is not
// a real, open slot. Returns the exact stored value when it is fine.
const validatePickupSlot = async (executor, requested) => {
    const requestedTime = String(requested).trim();

    if (requestedTime.length > 30) {
        throw new Error("Invalid pickup time.");
    }

    const { days } = await buildPickupSlots(executor);

    for (const day of days) {
        const slot = day.slots.find((item) => item.time === requestedTime);

        if (slot) {
            if (slot.remaining <= 0) {
                throw new Error(
                    `The ${slot.label} pickup slot is full. Please choose another time.`
                );
            }

            return slot.time;
        }
    }

    throw new Error(
        "That pickup time is no longer available. Please choose another time."
    );
};

// PUBLIC: open pickup slots
app.get("/api/pickup-slots", async (req, res) => {
    try {
        const result = await buildPickupSlots();

        return res.json({ success: true, ...result });
    } catch (error) {
        console.error("Pickup slots error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load pickup times."
        });
    }
});

// ==========================================
// CATEGORIES - GET ALL CATEGORIES
// ==========================================

// ==========================================
// CUSTOMER MEMORY WALL (PHOTO UPLOADS)
// ==========================================

const PHOTO_DIR = path.join(__dirname, "uploads", "photos");
const MAX_PHOTOS_PER_CUSTOMER = 20;

fs.mkdirSync(PHOTO_DIR, { recursive: true });

// Serve uploaded photos
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"), { maxAge: "7d" })
);

// GET ALL WALL PHOTOS (public)
app.get("/api/photos", async (req, res) => {
    try {
        const [rows] = await db.execute(
            `
            SELECT
                p.id,
                p.user_id,
                p.image_path,
                p.caption,
                p.created_at,
                u.full_name
            FROM customer_photos p
            LEFT JOIN users u ON u.id = p.user_id
            ORDER BY p.created_at DESC, p.id DESC
            LIMIT 100
            `
        );

        return res.json({
            success: true,
            photos: rows.map((row) => ({
                id: row.id,
                userId: row.user_id,
                imageUrl: row.image_path,
                caption: row.caption || "",
                ownerName:
                    String(row.full_name || "Guest").trim().split(/\s+/)[0] ||
                    "Guest",
                createdAt: row.created_at
            }))
        });

    } catch (error) {
        console.error("Get photos error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load the memory wall."
        });
    }
});

// UPLOAD A PHOTO (customers only)
app.post("/api/photos", authenticateCustomer, async (req, res) => {
    try {
        const [users] = await db.execute(
            "SELECT id, role, account_status FROM users WHERE id = ? LIMIT 1",
            [req.userId]
        );

        if (
            users.length === 0 ||
            users[0].role !== "customer" ||
            users[0].account_status !== "active"
        ) {
            return res.status(403).json({
                success: false,
                message: "Only customer accounts can post photos."
            });
        }

        const image = String(req.body.image || "");

        const caption = String(req.body.caption || "")
            .replace(/[\u0000-\u001f\u007f]/g, "")
            .trim()
            .slice(0, 40);

        if (image.length > 2800000) {
            return res.status(400).json({
                success: false,
                message: "That photo is too large."
            });
        }

        const match = image.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);

        if (!match) {
            return res.status(400).json({
                success: false,
                message: "Please upload a valid photo."
            });
        }

        const buffer = Buffer.from(match[1], "base64");

        // JPEG files always start with FF D8 FF
        if (
            buffer.length < 1000 ||
            buffer.length > 1500000 ||
            buffer[0] !== 0xff ||
            buffer[1] !== 0xd8 ||
            buffer[2] !== 0xff
        ) {
            return res.status(400).json({
                success: false,
                message: "Please upload a valid photo."
            });
        }

        const [[countRow]] = await db.execute(
            "SELECT COUNT(*) AS total FROM customer_photos WHERE user_id = ?",
            [req.userId]
        );

        if (Number(countRow.total) >= MAX_PHOTOS_PER_CUSTOMER) {
            return res.status(400).json({
                success: false,
                message: `You can post up to ${MAX_PHOTOS_PER_CUSTOMER} photos. Remove one to add another.`
            });
        }

        const uploadResult = await cloudinary.uploader.upload(image, {
    folder: "mt-cafe/photo-wall",
    resource_type: "image",
    format: "jpg"
});

const imagePath = uploadResult.secure_url;
const cloudinaryPublicId = uploadResult.public_id;

        let insertId;

        try {
            const [result] = await db.execute(
                `
                INSERT INTO customer_photos (user_id, image_path, caption)
                VALUES (?, ?, ?)
                `,
                [req.userId, imagePath, caption || null]
            );

            insertId = result.insertId;

      } catch (insertError) {
    await cloudinary.uploader
        .destroy(cloudinaryPublicId)
        .catch((deleteError) => {
            console.error("Cloudinary cleanup error:", deleteError);
        });

    throw insertError;
}

        const [[owner]] = await db.execute(
            "SELECT full_name FROM users WHERE id = ? LIMIT 1",
            [req.userId]
        );

        return res.status(201).json({
            success: true,
            message: "Your photo is on the wall!",
            photo: {
                id: insertId,
                userId: req.userId,
                imageUrl: imagePath,
                caption,
                ownerName:
                    String(owner?.full_name || "Guest").trim().split(/\s+/)[0] ||
                    "Guest",
                createdAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error("Upload photo error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to post your photo. Please try again."
        });
    }
});

// DELETE A PHOTO (the owner or an admin)
app.delete("/api/photos/:id", authenticateCustomer, async (req, res) => {
    try {
        const photoId = Number(req.params.id);

        if (!Number.isInteger(photoId) || photoId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid photo."
            });
        }

        const [rows] = await db.execute(
            "SELECT id, user_id, image_path FROM customer_photos WHERE id = ? LIMIT 1",
            [photoId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Photo not found."
            });
        }

        const [accounts] = await db.execute(
            "SELECT role, account_status FROM users WHERE id = ? LIMIT 1",
            [req.userId]
        );

        const isOwner = Number(rows[0].user_id) === Number(req.userId);
        const isAdmin =
            accounts.length > 0 &&
            accounts[0].role === "admin" &&
            accounts[0].account_status === "active";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You can only remove your own photos."
            });
        }

        await db.execute("DELETE FROM customer_photos WHERE id = ?", [photoId]);

        const imagePath = rows[0].image_path;

if (imagePath && imagePath.includes("res.cloudinary.com")) {
    const publicId = cloudinary.utils.extractPublicId(imagePath);

    if (publicId) {
        await cloudinary.uploader.destroy(publicId);
    }
} else if (imagePath) {
    // Clean up older photos stored locally
    await fs.promises
        .unlink(path.join(PHOTO_DIR, path.basename(imagePath)))
        .catch(() => {});
}

        return res.json({
            success: true,
            message: "Photo removed."
        });

    } catch (error) {
        console.error("Delete photo error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to remove this photo."
        });
    }
});

// ==========================================
// CONTACT MESSAGES
// ==========================================

await db.execute(
    `
    CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        message TEXT NOT NULL,
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (is_read),
        INDEX (created_at)
    )
    `
).catch((error) => {
    console.error("Could not create contact_messages table:", error.message);
});

// Allow 3 messages per 10 minutes from the same IP address.
const contactHits = new Map();
const CONTACT_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_MAX_HITS = 3;

const isContactRateLimited = (key) => {
    const now = Date.now();
    const recent = (contactHits.get(key) || []).filter(
        (time) => now - time < CONTACT_WINDOW_MS
    );

    if (recent.length >= CONTACT_MAX_HITS) {
        contactHits.set(key, recent);
        return true;
    }

    recent.push(now);
    contactHits.set(key, recent);
    return false;
};

setInterval(() => {
    const now = Date.now();

    for (const [key, list] of contactHits) {
        const recent = list.filter((time) => now - time < CONTACT_WINDOW_MS);

        if (recent.length > 0) contactHits.set(key, recent);
        else contactHits.delete(key);
    }
}, CONTACT_WINDOW_MS).unref();

// SEND A MESSAGE (guests and customers)
app.post("/api/contact", async (req, res) => {
    try {
        const name = String(req.body?.name || "").trim();
        const email = String(req.body?.email || "").trim();
        const message = String(req.body?.message || "").trim();

        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: "Name, email and message are required."
            });
        }

        if (name.length > 100 || email.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Name or email is too long."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email."
            });
        }

        if (message.length < 5 || message.length > 1500) {
            return res.status(400).json({
                success: false,
                message: "Message must be between 5 and 1500 characters."
            });
        }

        if (isContactRateLimited(req.ip)) {
            return res.status(429).json({
                success: false,
                message: "You have sent several messages already. Please try again in a few minutes."
            });
        }

        // If the sender is logged in, remember which customer it was.
        let userId = null;
        const authHeader = req.headers.authorization || "";

        if (authHeader.startsWith("Bearer ")) {
            try {
                const decoded = jwt.verify(
                    authHeader.split(" ")[1],
                    process.env.JWT_SECRET
                );

                userId = decoded.userId || null;
            } catch {
                userId = null;
            }
        }

        await db.execute(
            `
            INSERT INTO contact_messages (user_id, name, email, message)
            VALUES (?, ?, ?, ?)
            `,
            [userId, name, email, message]
        );

        return res.json({
            success: true,
            message: "Message sent."
        });

    } catch (error) {
        console.error("Contact send error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send your message right now."
        });
    }
});

// ADMIN - LIST MESSAGES
app.get(
    "/api/staff/contact-messages",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const [rows] = await db.execute(
                `
                SELECT
                    id,
                    user_id AS userId,
                    name,
                    email,
                    message,
                    is_read AS isRead,
                    created_at AS createdAt
                FROM contact_messages
                ORDER BY created_at DESC, id DESC
                LIMIT 500
                `
            );

            return res.json({
                success: true,
                messages: rows.map((row) => ({
                    ...row,
                    isRead: Boolean(row.isRead)
                }))
            });

        } catch (error) {
            console.error("Contact list error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to load messages."
            });
        }
    }
);

// ADMIN - MARK READ / UNREAD
app.put(
    "/api/staff/contact-messages/:id/read",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const messageId = Number(req.params.id);

            if (!Number.isInteger(messageId) || messageId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid message."
                });
            }

            const [result] = await db.execute(
                "UPDATE contact_messages SET is_read = ? WHERE id = ?",
                [req.body?.isRead === false ? 0 : 1, messageId]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Message not found."
                });
            }

            return res.json({ success: true });

        } catch (error) {
            console.error("Contact read error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update message."
            });
        }
    }
);

// ADMIN - DELETE MESSAGE
app.delete(
    "/api/staff/contact-messages/:id",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const messageId = Number(req.params.id);

            if (!Number.isInteger(messageId) || messageId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid message."
                });
            }

            const [result] = await db.execute(
                "DELETE FROM contact_messages WHERE id = ?",
                [messageId]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Message not found."
                });
            }

            return res.json({ success: true });

        } catch (error) {
            console.error("Contact delete error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to delete message."
            });
        }
    }
);

app.get("/api/categories", async (req, res) => {
    try {
        const [categories] = await db.execute(
            `
            SELECT
                id,
                category_name,
                description,
                created_at
            FROM categories
            ORDER BY id ASC
            `
        );

        return res.json({
            success: true,
            categories
        });

    } catch (error) {
        console.error("Get categories error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve categories."
        });
    }
});

// ==========================================
// ADMIN - CREATE CATEGORY
// ==========================================

app.post(
    "/api/staff/categories",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const categoryName = String(
                req.body.category_name || req.body.categoryName || ""
            ).trim();

            const description = String(
                req.body.description || ""
            ).trim();

            if (!categoryName || categoryName.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Category name is required and must not exceed 100 characters."
                });
            }

            if (description.length > 500) {
                return res.status(400).json({
                    success: false,
                    message: "Description must not exceed 500 characters."
                });
            }

            const [existing] = await db.execute(
                `
                SELECT id
                FROM categories
                WHERE LOWER(category_name) = LOWER(?)
                LIMIT 1
                `,
                [categoryName]
            );

            if (existing.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "A category with this name already exists."
                });
            }

            const [result] = await db.execute(
                `
                INSERT INTO categories (
                    category_name,
                    description
                )
                VALUES (?, ?)
                `,
                [
                    categoryName,
                    description || null
                ]
            );

            const [newCategory] = await db.execute(
                `
                SELECT
                    id,
                    category_name,
                    description,
                    created_at
                FROM categories
                WHERE id = ?
                LIMIT 1
                `,
                [result.insertId]
            );

            io.emit("categoriesUpdated");

            return res.status(201).json({
                success: true,
                message: "Category created successfully.",
                category: newCategory[0]
            });

        } catch (error) {
            console.error("Create category error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to create category."
            });
        }
    }
);

// ==========================================
// ADMIN - UPDATE CATEGORY
// ==========================================

app.put(
    "/api/staff/categories/:id",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const categoryId = Number(req.params.id);

            const categoryName = String(
                req.body.category_name || req.body.categoryName || ""
            ).trim();

            const description = String(
                req.body.description || ""
            ).trim();

            if (!Number.isSafeInteger(categoryId) || categoryId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            if (!categoryName || categoryName.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Category name is required and must not exceed 100 characters."
                });
            }

            if (description.length > 500) {
                return res.status(400).json({
                    success: false,
                    message: "Description must not exceed 500 characters."
                });
            }

            const [categories] = await db.execute(
                `
                SELECT id
                FROM categories
                WHERE id = ?
                LIMIT 1
                `,
                [categoryId]
            );

            if (categories.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Category not found."
                });
            }

            const [duplicates] = await db.execute(
                `
                SELECT id
                FROM categories
                WHERE LOWER(category_name) = LOWER(?)
                AND id != ?
                LIMIT 1
                `,
                [categoryName, categoryId]
            );

            if (duplicates.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "Another category already uses this name."
                });
            }

            await db.execute(
                `
                UPDATE categories
                SET
                    category_name = ?,
                    description = ?
                WHERE id = ?
                `,
                [
                    categoryName,
                    description || null,
                    categoryId
                ]
            );

            const [updatedCategory] = await db.execute(
                `
                SELECT
                    id,
                    category_name,
                    description,
                    created_at
                FROM categories
                WHERE id = ?
                LIMIT 1
                `,
                [categoryId]
            );

            io.emit("categoriesUpdated");

            return res.json({
                success: true,
                message: "Category updated successfully.",
                category: updatedCategory[0]
            });

        } catch (error) {
            console.error("Update category error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update category."
            });
        }
    }
);

// ==========================================
// ADMIN - DELETE CATEGORY
// ==========================================

app.delete(
    "/api/staff/categories/:id",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const categoryId = Number(req.params.id);

            if (!Number.isSafeInteger(categoryId) || categoryId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            const [categories] = await db.execute(
                `
                SELECT id, category_name
                FROM categories
                WHERE id = ?
                LIMIT 1
                `,
                [categoryId]
            );

            if (categories.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Category not found."
                });
            }

            const [products] = await db.execute(
                `
                SELECT COUNT(*) AS total
                FROM products
                WHERE category_id = ?
                `,
                [categoryId]
            );

            if (Number(products[0].total) > 0) {
                return res.status(409).json({
                    success: false,
                    message: "This category still has products. Move or remove its products before deleting it."
                });
            }

            await db.execute(
                "DELETE FROM categories WHERE id = ?",
                [categoryId]
            );

            io.emit("categoriesUpdated");

            return res.json({
                success: true,
                message: "Category deleted successfully."
            });

        } catch (error) {
            console.error("Delete category error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to delete category."
            });
        }
    }
);

// ==========================================
// PRODUCTS - GET ALL PRODUCTS WITH VARIANTS
// ==========================================

app.get("/api/products", async (req, res) => {
    try {
        const [products] = await db.execute(
            `
            SELECT
                p.id,
                p.category_id,
                c.category_name,
                p.product_name,
                p.description,
                p.price,
                p.image_url,
                p.availability,
                p.created_at,
                p.updated_at
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
            ORDER BY p.id DESC
            `
        );

        const [variants] = await db.execute(
            `
            SELECT
                id,
                product_id,
                option_name,
                price
            FROM product_variants
            ORDER BY product_id ASC, id ASC
            `
        );

        const variantsByProduct = {};

        for (const variant of variants) {
            const productId = Number(variant.product_id);

            if (!variantsByProduct[productId]) {
                variantsByProduct[productId] = [];
            }

            variantsByProduct[productId].push({
                id: Number(variant.id),
                option_name: variant.option_name,
                price: Number(variant.price)
            });
        }

        const formattedProducts = products.map((product) => ({
            id: Number(product.id),
            category_id: Number(product.category_id),
            category_name: product.category_name,
            product_name: product.product_name,
            description: product.description,
            price: Number(product.price),
            image_url: product.image_url,
            availability: product.availability,
            created_at: product.created_at,
            updated_at: product.updated_at,
            variants: variantsByProduct[Number(product.id)] || []
        }));

        return res.json({
            success: true,
            products: formattedProducts
        });

    } catch (error) {
        console.error("Get products with variants error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve products and their prices."
        });
    }
});

// ==========================================
// ADMIN - CREATE PRODUCT
// ==========================================

app.post(
    "/api/staff/products",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        let connection;

        try {
            const {
                category_id,
                categoryId,
                product_name,
                productName,
                description,
                price,
                image_url,
                imageUrl,
                availability,
                variants
            } = req.body;

            const finalCategoryId = Number(category_id || categoryId);

            const finalProductName = String(
                product_name || productName || ""
            ).trim();

            const finalDescription = String(
                description || ""
            ).trim();

            const finalImageUrl = String(
                image_url || imageUrl || ""
            ).trim();

            const finalPrice = Number(price);

            const finalAvailability = String(
                availability || "available"
            ).trim().toLowerCase();

            if (
                !Number.isSafeInteger(finalCategoryId) ||
                finalCategoryId < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a valid category."
                });
            }

            if (!finalProductName || finalProductName.length > 150) {
                return res.status(400).json({
                    success: false,
                    message: "Product name is required and must not exceed 150 characters."
                });
            }

            if (finalDescription.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Product description must not exceed 1000 characters."
                });
            }

            if (!Number.isFinite(finalPrice) || finalPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid product price."
                });
            }

            if (finalImageUrl.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Image URL is too long."
                });
            }

            if (!["available", "unavailable"].includes(finalAvailability)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product availability."
                });
            }

            if (variants !== undefined && !Array.isArray(variants)) {
                return res.status(400).json({
                    success: false,
                    message: "Product variants must be an array."
                });
            }

            const cleanVariants = (variants || []).map((variant) => ({
                option_name: String(
                    variant.option_name || variant.optionName || ""
                ).trim(),
                price: Number(variant.price)
            }));

            for (const variant of cleanVariants) {
                if (
                    !variant.option_name ||
                    variant.option_name.length > 100 ||
                    !Number.isFinite(variant.price) ||
                    variant.price < 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide valid product variant names and prices."
                    });
                }
            }

            const variantNames = cleanVariants.map((variant) =>
                variant.option_name.toLowerCase()
            );

            if (new Set(variantNames).size !== variantNames.length) {
                return res.status(400).json({
                    success: false,
                    message: "Product variant names must be unique."
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [categories] = await connection.execute(
                `
                SELECT id
                FROM categories
                WHERE id = ?
                LIMIT 1
                `,
                [finalCategoryId]
            );

            if (categories.length === 0) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Selected category does not exist."
                });
            }

            const [result] = await connection.execute(
                `
                INSERT INTO products (
                    category_id,
                    product_name,
                    description,
                    price,
                    image_url,
                    availability
                )
                VALUES (?, ?, ?, ?, ?, ?)
                `,
                [
                    finalCategoryId,
                    finalProductName,
                    finalDescription || null,
                    finalPrice,
                    finalImageUrl || null,
                    finalAvailability
                ]
            );

            const productId = result.insertId;

            for (const variant of cleanVariants) {
                await connection.execute(
                    `
                    INSERT INTO product_variants (
                        product_id,
                        option_name,
                        price
                    )
                    VALUES (?, ?, ?)
                    `,
                    [
                        productId,
                        variant.option_name,
                        variant.price
                    ]
                );
            }

            await connection.commit();

            const [newProducts] = await db.execute(
                `
                SELECT
                    p.id,
                    p.category_id,
                    c.category_name,
                    p.product_name,
                    p.description,
                    p.price,
                    p.image_url,
                    p.availability,
                    p.created_at,
                    p.updated_at
                FROM products p
                LEFT JOIN categories c
                    ON p.category_id = c.id
                WHERE p.id = ?
                LIMIT 1
                `,
                [productId]
            );

            io.emit("productsUpdated");

            return res.status(201).json({
                success: true,
                message: "Product created successfully.",
                product: {
                    ...newProducts[0],
                    price: Number(newProducts[0].price),
                    variants: cleanVariants
                }
            });

        } catch (error) {
            if (connection) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error("Create product rollback error:", rollbackError);
                }
            }

            console.error("Create product error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to create product."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

// ==========================================
// ADMIN - UPDATE PRODUCT
// ==========================================

app.put(
    "/api/staff/products/:id",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        let connection;

        try {
            const productId = Number(req.params.id);

            if (!Number.isSafeInteger(productId) || productId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product ID."
                });
            }

            const {
                category_id,
                categoryId,
                product_name,
                productName,
                description,
                price,
                image_url,
                imageUrl,
                availability,
                variants
            } = req.body;

            const finalCategoryId = Number(category_id || categoryId);

            const finalProductName = String(
                product_name || productName || ""
            ).trim();

            const finalDescription = String(
                description || ""
            ).trim();

            const finalImageUrl = String(
                image_url || imageUrl || ""
            ).trim();

            const finalPrice = Number(price);

            const finalAvailability = String(
                availability || "available"
            ).trim().toLowerCase();

            if (
                !Number.isSafeInteger(finalCategoryId) ||
                finalCategoryId < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a valid category."
                });
            }

            if (!finalProductName || finalProductName.length > 150) {
                return res.status(400).json({
                    success: false,
                    message: "Product name is required and must not exceed 150 characters."
                });
            }

            if (finalDescription.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Product description must not exceed 1000 characters."
                });
            }

            if (!Number.isFinite(finalPrice) || finalPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid product price."
                });
            }

            if (finalImageUrl.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Image URL is too long."
                });
            }

            if (!["available", "unavailable"].includes(finalAvailability)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product availability."
                });
            }

            if (variants !== undefined && !Array.isArray(variants)) {
                return res.status(400).json({
                    success: false,
                    message: "Product variants must be an array."
                });
            }

            const cleanVariants = (variants || []).map((variant) => ({
                option_name: String(
                    variant.option_name || variant.optionName || ""
                ).trim(),
                price: Number(variant.price)
            }));

            for (const variant of cleanVariants) {
                if (
                    !variant.option_name ||
                    variant.option_name.length > 100 ||
                    !Number.isFinite(variant.price) ||
                    variant.price < 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide valid product variant names and prices."
                    });
                }
            }

            const variantNames = cleanVariants.map((variant) =>
                variant.option_name.toLowerCase()
            );

            if (new Set(variantNames).size !== variantNames.length) {
                return res.status(400).json({
                    success: false,
                    message: "Product variant names must be unique."
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [products] = await connection.execute(
                `
                SELECT id
                FROM products
                WHERE id = ?
                LIMIT 1
                FOR UPDATE
                `,
                [productId]
            );

            if (products.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }

            const [categories] = await connection.execute(
                `
                SELECT id
                FROM categories
                WHERE id = ?
                LIMIT 1
                `,
                [finalCategoryId]
            );

            if (categories.length === 0) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Selected category does not exist."
                });
            }

            await connection.execute(
                `
                UPDATE products
                SET
                    category_id = ?,
                    product_name = ?,
                    description = ?,
                    price = ?,
                    image_url = ?,
                    availability = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                `,
                [
                    finalCategoryId,
                    finalProductName,
                    finalDescription || null,
                    finalPrice,
                    finalImageUrl || null,
                    finalAvailability,
                    productId
                ]
            );

            await connection.execute(
                `
                DELETE FROM product_variants
                WHERE product_id = ?
                `,
                [productId]
            );

            for (const variant of cleanVariants) {
                await connection.execute(
                    `
                    INSERT INTO product_variants (
                        product_id,
                        option_name,
                        price
                    )
                    VALUES (?, ?, ?)
                    `,
                    [
                        productId,
                        variant.option_name,
                        variant.price
                    ]
                );
            }

            await connection.commit();

            const [updatedProducts] = await db.execute(
                `
                SELECT
                    p.id,
                    p.category_id,
                    c.category_name,
                    p.product_name,
                    p.description,
                    p.price,
                    p.image_url,
                    p.availability,
                    p.created_at,
                    p.updated_at
                FROM products p
                LEFT JOIN categories c
                    ON p.category_id = c.id
                WHERE p.id = ?
                LIMIT 1
                `,
                [productId]
            );

            io.emit("productsUpdated");

            return res.json({
                success: true,
                message: "Product updated successfully.",
                product: {
                    ...updatedProducts[0],
                    price: Number(updatedProducts[0].price),
                    variants: cleanVariants
                }
            });

        } catch (error) {
            if (connection) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error("Update product rollback error:", rollbackError);
                }
            }

            console.error("Update product error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update product."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

// ==========================================
// ADMIN - UPDATE PRODUCT AVAILABILITY
// ==========================================

app.patch(
    "/api/staff/products/:id/availability",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const productId = Number(req.params.id);

            const availability = String(
                req.body.availability || ""
            ).trim().toLowerCase();

            if (!Number.isSafeInteger(productId) || productId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product ID."
                });
            }

            if (!["available", "unavailable"].includes(availability)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product availability."
                });
            }

            const [products] = await db.execute(
                `
                SELECT id
                FROM products
                WHERE id = ?
                LIMIT 1
                `,
                [productId]
            );

            if (products.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }

            await db.execute(
                `
                UPDATE products
                SET
                    availability = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                `,
                [availability, productId]
            );

            io.emit("productsUpdated");

            return res.json({
                success: true,
                message: "Product availability updated successfully.",
                productId,
                availability
            });

        } catch (error) {
            console.error("Update product availability error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update product availability."
            });
        }
    }
);

// ==========================================
// STAFF - GET ALL CUSTOMER ORDERS
// ==========================================

app.get(
    "/api/staff/orders",
    authenticateCustomer,
    authenticateStaff,
    async (req, res) => {
        try {
            const [orders] = await db.execute(
                `
                SELECT
                    o.id,
                    o.order_number,
                    o.user_id,
                    o.order_type,
                    o.delivery_address,
                    o.subtotal,
                    o.discount,
                    o.delivery_fee,
                    o.total_amount,
                    o.promo_code,
                    o.payment_method,
                    o.payment_status,
                    o.order_status,
                    o.customer_notes,
                    o.pickup_time,
                    o.accepted_by,
                    o.ready_by,
                    o.completed_by,
                    o.created_at,
                    o.updated_at,
                    u.full_name AS customer_name,
                    u.email AS customer_email,
                    u.phone AS customer_phone
                FROM orders o
                INNER JOIN users u
                    ON o.user_id = u.id
                ORDER BY
                    CASE
                        WHEN o.order_status IN (
                            'pending',
                            'confirmed',
                            'preparing',
                            'ready',
                            'out_for_delivery'
                        )
                        THEN 0
                        ELSE 1
                    END,
                    o.created_at DESC
                `
            );

            if (orders.length === 0) {
                return res.json({
                    success: true,
                    orders: []
                });
            }

            const orderIds = orders.map(order => order.id);
            const placeholders = orderIds.map(() => "?").join(",");

            const [items] = await db.execute(
                `
                SELECT
                    id,
                    order_id,
                    product_id,
                    product_name,
                    product_price,
                    quantity,
                    subtotal,
                    special_instructions
                FROM order_items
                WHERE order_id IN (${placeholders})
                ORDER BY id ASC
                `,
                orderIds
            );

            const itemsByOrder = {};

            for (const item of items) {
                if (!itemsByOrder[item.order_id]) {
                    itemsByOrder[item.order_id] = [];
                }

                itemsByOrder[item.order_id].push({
                    id: item.id,
                    productId: item.product_id,
                    name: item.product_name,
                    price: Number(item.product_price),
                    quantity: Number(item.quantity),
                    subtotal: Number(item.subtotal),
                    specialInstructions: item.special_instructions
                });
            }

            const formattedOrders = orders.map(order => ({
                id: order.id,
                orderNumber: order.order_number,
                queueNumber: order.order_number,
                userId: order.user_id,

                customerName: order.customer_name,
                customerEmail: order.customer_email,
                customerPhone: order.customer_phone,

                orderType: order.order_type,
                deliveryAddress: order.delivery_address,

                subtotal: Number(order.subtotal),
                discount: Number(order.discount),
                deliveryFee: Number(order.delivery_fee),
                total: Number(order.total_amount),

                promoCode: order.promo_code,

                paymentMethod: order.payment_method,
                paymentStatus: order.payment_status,
                status: order.order_status,

                customerNotes: order.customer_notes,
                pickupTime: order.pickup_time,

                acceptedBy: order.accepted_by,
                readyBy: order.ready_by,
                completedBy: order.completed_by,

                createdAt: order.created_at,
                updatedAt: order.updated_at,

                items: itemsByOrder[order.id] || []
            }));

            return res.json({
                success: true,
                orders: formattedOrders
            });

        } catch (error) {
            console.error("Get staff orders error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to retrieve customer orders."
            });
        }
    }
);

// ==========================================
// STAFF - UPDATE ORDER STATUS
// ==========================================

app.patch(
    "/api/staff/orders/:id/status",
    authenticateCustomer,
    authenticateStaff,
    async (req, res) => {
        let connection;

        try {
            const orderId = Number(req.params.id);

            const newStatus = String(
                req.body.status || ""
            ).trim().toLowerCase();

            if (!Number.isSafeInteger(orderId) || orderId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order ID."
                });
            }

            connection = await db.getConnection();

            await connection.beginTransaction();

            const allowedStatuses = await getAllowedOrderStatuses(connection);

            if (!allowedStatuses.includes(newStatus)) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Invalid order status.",
                    allowedStatuses
                });
            }

            const [orders] = await connection.execute(
                `
                SELECT
                    id,
                    user_id,
                    order_status
                FROM orders
                WHERE id = ?
                LIMIT 1
                FOR UPDATE
                `,
                [orderId]
            );

            if (orders.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Order not found."
                });
            }

            const currentStatus = orders[0].order_status;

            if (currentStatus === newStatus) {
                await connection.rollback();

                return res.json({
                    success: true,
                    message: "Order already has this status.",
                    orderId,
                    status: currentStatus
                });
            }

            const terminalStatuses = [
                "completed",
                "cancelled",
                "canceled"
            ];

            if (terminalStatuses.includes(currentStatus)) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "A completed or cancelled order cannot be changed."
                });
            }

            const nextStatuses = getNextOrderStatuses(
                currentStatus,
                allowedStatuses
            );

            if (!nextStatuses.includes(newStatus)) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: `Cannot change order from ${currentStatus} to ${newStatus}.`,
                    allowedNextStatuses: nextStatuses
                });
            }

            let staffColumn = null;

            if (newStatus === "confirmed") {
                staffColumn = "accepted_by";
            } else if (newStatus === "ready") {
                staffColumn = "ready_by";
            } else if (newStatus === "completed") {
                staffColumn = "completed_by";
            }

            if (staffColumn) {
                await connection.execute(
                    `
                    UPDATE orders
                    SET
                        order_status = ?,
                        ${staffColumn} = ?,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                    `,
                    [newStatus, req.staffId, orderId]
                );
            } else {
                await connection.execute(
                    `
                    UPDATE orders
                    SET
                        order_status = ?,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                    `,
                    [newStatus, orderId]
                );
            }

            await connection.commit();
            const statusNotifications = {
    confirmed: {
        title: "Order Confirmed",
        message: "Your order has been confirmed by M&T Cafe."
    },
    preparing: {
        title: "Order Being Prepared",
        message: "Your order is now being prepared."
    },
    ready: {
        title: "Order Ready",
        message: "Your order is ready for pickup."
    },
    out_for_delivery: {
        title: "Order On The Way",
        message: "Your order is on its way."
    },
    completed: {
    title: "Order Completed",
    message: "Your order has been completed."
},
cancelled: {
    title: "Order Cancelled",
    message: "Your order has been cancelled by M&T Cafe. Please contact us if you have questions."
}
};

const statusNotification = statusNotifications[newStatus];

if (statusNotification) {
    try {
        await createCustomerNotification({
            userId: orders[0].user_id,
            orderId,
            title: statusNotification.title,
            message: statusNotification.message,
            notificationType: "order"
        });
    } catch (notificationError) {
        console.error(
            "Order status notification error:",
            notificationError
        );
    }
}

            io.emit("orderUpdated", {
                orderId,
                orderStatus: newStatus
            });

            return res.json({
                success: true,
                message: "Order status updated successfully.",
                orderId,
                status: newStatus
            });

        } catch (error) {
            if (connection) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error("Order rollback error:", rollbackError);
                }
            }

            console.error("Update order status error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update order status."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

// ==========================================
// STAFF - UPDATE PAYMENT STATUS
// ==========================================

app.patch(
    "/api/staff/orders/:id/payment",
    authenticateCustomer,
    authenticateStaff,
    async (req, res) => {
        try {
            const orderId = Number(req.params.id);

            const paymentStatus = String(
                req.body.paymentStatus || ""
            ).trim().toLowerCase();

            const allowedPaymentStatuses = [
                "pending",
                "paid",
                "failed",
                "refunded"
            ];

            if (!Number.isSafeInteger(orderId) || orderId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order ID."
                });
            }

            if (!allowedPaymentStatuses.includes(paymentStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment status."
                });
            }

            const [orders] = await db.execute(
                `
                SELECT id, user_id, payment_status
                FROM orders
                WHERE id = ?
                LIMIT 1
                `,
                [orderId]
            );

            if (orders.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found."
                });
            }

            await db.execute(
    `
    UPDATE orders
    SET
        payment_status = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
    `,
    [paymentStatus, orderId]
);

const previousPaymentStatus = orders[0].payment_status;

if (
    previousPaymentStatus !== paymentStatus &&
    ["paid", "failed"].includes(paymentStatus)
) {
    try {
        await createCustomerNotification({
            userId: orders[0].user_id,
            orderId,
            title: paymentStatus === "paid"
                ? "Payment Confirmed"
                : "Payment Failed",
            message: paymentStatus === "paid"
                ? "Your payment has been successfully confirmed."
                : "Your payment could not be confirmed.",
            notificationType: "payment"
        });
    } catch (notificationError) {
        console.error(
            "Payment notification error:",
            notificationError
        );
    }
}

io.emit("orderUpdated", {
    orderId,
    paymentStatus
});

return res.json({
    success: true,
    message: "Payment status updated successfully.",
    orderId,
    paymentStatus
});
        } catch (error) {
            console.error("Update payment status error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update payment status."
            });
        }
    }
);


// ==========================================
// STAFF - GET ALL CUSTOMERS
// ADMIN ONLY
// ==========================================

app.get(
    "/api/staff/customers",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const [customers] = await db.execute(`
                SELECT
                    id,
                    full_name,
                    email,
                    phone,
                    role,
                    account_status,
                    auth_provider,
                    created_at
                FROM users
                WHERE role = 'customer'
                ORDER BY created_at DESC
            `);

            return res.json({
                success: true,
                customers
            });

        } catch (error) {
            console.error("Get customers error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to load customers."
            });
        }
    }
);

// ==========================================
// STAFF - ACTIVATE / DEACTIVATE CUSTOMER
// ADMIN ONLY
// ==========================================

app.patch(
    "/api/staff/customers/:id/status",
    authenticateCustomer,
    authenticateStaff,
    authenticateAdmin,
    async (req, res) => {
        try {
            const customerId = Number(req.params.id);
            const { accountStatus } = req.body;

            if (!Number.isInteger(customerId) || customerId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid customer ID."
                });
            }

            if (!["active", "inactive"].includes(accountStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid account status."
                });
            }

            const [result] = await db.execute(
                `UPDATE users
                 SET account_status = ?
                 WHERE id = ? AND role = 'customer'`,
                [accountStatus, customerId]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer not found."
                });
            }

            io.emit("customersUpdated", {
                customerId,
                accountStatus
            });

            return res.json({
                success: true,
                message: `Customer ${accountStatus === "active" ? "activated" : "deactivated"} successfully.`,
                accountStatus
            });

        } catch (error) {
            console.error("Update customer status error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to update customer status."
            });
        }
    }
);


// ==========================================
// SEED MENU
// ==========================================

app.post("/api/seed-menu", async (req, res) => {
    try {
        return res.status(501).json({
            success: false,
            message: "Use your existing menu seeding implementation for your current database schema."
        });

    } catch (error) {
        console.error("Seed menu error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to seed menu."
        });
    }
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
    console.error("Server error:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).json({
        success: false,
        message: "An unexpected server error occurred."
    });
});

// ==========================================
// START SERVER
// ==========================================

server.listen(PORT, () => {
    console.log("------------------------------------");
    console.log("M&T Cafe Backend Server");
    console.log(`Server running on port ${PORT}`);
    console.log(`API: http://localhost:${PORT}/api`);
    console.log("------------------------------------");
});