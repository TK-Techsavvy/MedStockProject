
import express from "express";
import cors from "cors";

import { pool } from "./db/connection.js";

// =========================================================
// ROUTE IMPORTS
// =========================================================

import authRoutes from "./routes/auth.js";
import medicineRoutes from "./routes/medicine.js";
import supplierRoutes from "./routes/Suppliers.js";
import orderRoutes from "./routes/Orders.js";
import transactionRoutes from "./routes/Transactions.js";
import reportRoutes from "./routes/Reports.js";
import userRoutes from "./routes/Users.js";
import settingsRoutes from "./routes/Settings.js";
import customerRoutes from "./routes/Customers.js";

// =========================================================
// APPLICATION CONFIGURATION
// =========================================================

const app = express();

const PORT = Number(process.env.PORT || 5000);

const HOST = process.env.HOST || "0.0.0.0";

const IS_PRODUCTION =
    process.env.NODE_ENV === "production";

const SERVER_STARTED_AT =
    new Date().toISOString();

app.disable("x-powered-by");

// =========================================================
// MIDDLEWARE
// =========================================================

app.use(
    cors({
        origin: true,
        credentials: true,
    })
);

app.use(
    express.json({
        limit: "10mb",
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "10mb",
    })
);

// =========================================================
// REQUEST LOGGER
// =========================================================

app.use((req, res, next) => {

    const startedAt = Date.now();

    console.log("");
    console.log("========================================");
    console.log("API REQUEST");
    console.log("========================================");

    console.log("Method:", req.method);

    // Log the path without potentially sensitive
    // query parameters.

    console.log("Path:", req.path);

    console.log(
        "Time:",
        new Date().toISOString()
    );

    // Do not log request bodies.
    // They may contain passwords, tokens,
    // personal information or payment details.

    res.on("finish", () => {

        console.log(
            "Response status:",
            res.statusCode
        );

        console.log(
            "Duration:",
            `${Date.now() - startedAt}ms`
        );

        console.log(
            "========================================"
        );

    });

    next();

});

// =========================================================
// ROOT SERVER STATUS
// =========================================================

app.get("/", (req, res) => {

    res.set("Cache-Control", "no-store");

    return res.status(200).json({

        success: true,

        message:
            "MediStock API is running.",

        port: PORT,

        startedAt:
            SERVER_STARTED_AT,

        timestamp:
            new Date().toISOString(),

        uptime:
            Math.floor(process.uptime()),

        healthEndpoint:
            "/api/health",

        apiEndpoint:
            "/api",

    });

});

// =========================================================
// HEALTH CHECK ROUTE
// =========================================================
//
// Used by IMS Mobile for:
//
// 1. Backend availability monitoring
// 2. PostgreSQL availability monitoring
// 3. Connection diagnostics
// 4. Offline inventory access
// 5. Automatic reconnection
// 6. Future data synchronisation
//
// GET /api/health
//
// =========================================================

/* =========================================================
   BACKEND AND DATABASE HEALTH CHECK
========================================================= */

app.get("/api/health", async (req, res) => {

    res.set("Cache-Control", "no-store");

    const startedAt = Date.now();

    try {

        await pool.query("SELECT 1");

        return res.status(200).json({

            success: true,

            status: "healthy",

            service: "MediStock API",

            database: "connected",

            databaseResponseTime:
                Date.now() - startedAt,

            timestamp:
                new Date().toISOString(),

        });

    } catch (error) {

        console.error(
            "Database health check failed:",
            error.message
        );

        return res.status(503).json({

            success: false,

            status: "unavailable",

            service: "MediStock API",

            database: "unavailable",

            timestamp:
                new Date().toISOString(),

        });

    }

});

// =========================================================
// AUTHENTICATION ROUTES
// =========================================================

app.use(
    "/api/auth",
    authRoutes
);

// =========================================================
// MEDICINE ROUTES
// =========================================================

app.use(
    "/api/medicine",
    medicineRoutes
);

// =========================================================
// SUPPLIER ROUTES
// =========================================================

app.use(
    "/api/suppliers",
    supplierRoutes
);

// =========================================================
// PURCHASE ORDER ROUTES
// =========================================================

app.use(
    "/api/orders",
    orderRoutes
);

// =========================================================
// TRANSACTION ROUTES
// =========================================================

app.use(
    "/api/transactions",
    transactionRoutes
);

// =========================================================
// REPORT ROUTES
// =========================================================

app.use(
    "/api/reports",
    reportRoutes
);

// =========================================================
// USER ROUTES
// =========================================================

app.use(
    "/api/users",
    userRoutes
);

// =========================================================
// SETTINGS ROUTES
// =========================================================

app.use(
    "/api/settings",
    settingsRoutes
);

// =========================================================
// CUSTOMER ROUTES
// =========================================================
//
// Customer purchase/payment process:
//
// POST /api/customer/purchase
//
// Supported payment methods:
//
// 1. Cash
// 2. Card
//
// Card testing details:
//
// Card Number:
// 4111 1111 1111 1111
//
// Expiry:
// 12/30
//
// CVV:
// 123
//
// Cardholder:
// MediStock Test Customer
//
// IMPORTANT:
// These are TEST card details only.
//
// Other customer endpoints:
//
// POST /api/customer/register
//
// GET /api/customer/medicines
//
// GET /api/customer
//
// GET /api/customer/:customerId
//
// GET /api/customer/purchases/:customerId
//
// POST /api/customer/purchase
//
// POST /api/customer/purchases/:transactionId/return
//
// =========================================================

app.use(
    "/api/customer",
    customerRoutes
);

// =========================================================
// API STATUS AND ROUTE DIRECTORY
// =========================================================

app.get("/api", (req, res) => {

    res.set("Cache-Control", "no-store");

    return res.status(200).json({

        success: true,

        message:
            "MediStock API",

        version:
            "1.0.0",

        status:
            "running",

        timestamp:
            new Date().toISOString(),

        routes: {

            health:
                "/api/health",

            auth:
                "/api/auth",

            medicine:
                "/api/medicine",

            suppliers:
                "/api/suppliers",

            orders:
                "/api/orders",

            transactions:
                "/api/transactions",

            reports:
                "/api/reports",

            users:
                "/api/users",

            settings:
                "/api/settings",

            customer:
                "/api/customer",

            customerPurchase:
                "/api/customer/purchase",

            customerPurchases:
                "/api/customer/purchases/:customerId",

            customerReturn:
                "/api/customer/purchases/:transactionId/return",

        },

    });

});

// =========================================================
// 404 ROUTE NOT FOUND HANDLER
// =========================================================
//
// IMPORTANT:
//
// All API routes must be registered above this handler.
//
// =========================================================

app.use((req, res) => {

    console.error("");
    console.error("========================================");
    console.error("ROUTE NOT FOUND");
    console.error("========================================");

    console.error(
        "Method:",
        req.method
    );

    console.error(
        "Path:",
        req.path
    );

    console.error(
        "========================================"
    );

    return res.status(404).json({

        success: false,

        message:
            `Route not found: ${req.method} ${req.path}`,

    });

});

// =========================================================
// GLOBAL ERROR HANDLER
// =========================================================

app.use((error, req, res, next) => {

    console.error("");
    console.error("========================================");
    console.error("GLOBAL SERVER ERROR");
    console.error("========================================");

    console.error(
        "Method:",
        req.method
    );

    console.error(
        "Path:",
        req.path
    );

    console.error(
        "Message:",
        error?.message
    );

    console.error(
        "Code:",
        error?.code
    );

    // Detailed debugging information is restricted
    // to development environments.

    if (!IS_PRODUCTION) {

        console.error(
            "Detail:",
            error?.detail
        );

        console.error(
            "Hint:",
            error?.hint
        );

        console.error(
            "Position:",
            error?.position
        );

        console.error(
            "Where:",
            error?.where
        );

        console.error(
            "Schema:",
            error?.schema
        );

        console.error(
            "Table:",
            error?.table
        );

        console.error(
            "Column:",
            error?.column
        );

        console.error(
            "Constraint:",
            error?.constraint
        );

        console.error(
            "Routine:",
            error?.routine
        );

        console.error(
            "Stack:",
            error?.stack
        );

    }

    console.error(
        "========================================"
    );

    // Prevent sending a second response if headers
    // have already been sent.

    if (res.headersSent) {

        return next(error);

    }

    const requestedStatus = Number(
        error?.status ||
        error?.statusCode ||
        500
    );

    const statusCode =
        Number.isInteger(requestedStatus) &&
        requestedStatus >= 400 &&
        requestedStatus <= 599
            ? requestedStatus
            : 500;

    return res.status(statusCode).json({

        success: false,

        message:
            IS_PRODUCTION && statusCode >= 500
                ? "Internal server error."
                : error?.message ||
                  "Internal server error.",

        code:
            IS_PRODUCTION
                ? null
                : error?.code || null,

        detail:
            IS_PRODUCTION
                ? null
                : error?.detail || null,

        hint:
            IS_PRODUCTION
                ? null
                : error?.hint || null,

    });

});

// =========================================================
// START SERVER
// =========================================================

const server = app.listen(

    PORT,

    HOST,

    () => {

        console.log("");
        console.log("========================================");
        console.log("       MEDISTOCK BACKEND SERVER");
        console.log("========================================");

        console.log(
            "Server status: RUNNING"
        );

        console.log(
            `Environment: ${process.env.NODE_ENV || "development"}`
        );

        console.log(
            `Host: ${HOST}`
        );

        console.log(
            `Port: ${PORT}`
        );

        console.log(
            `Local URL: http://localhost:${PORT}`
        );

        console.log(
            `API URL: http://localhost:${PORT}/api`
        );

        console.log(
            `Health URL: http://localhost:${PORT}/api/health`
        );

        console.log(
            "----------------------------------------"
        );

        console.log(
            "IMS Mobile connection monitoring: ENABLED"
        );

        console.log(
            "Health endpoint registered: /api/health"
        );

        console.log(
            "Customer payment methods: CASH / CARD"
        );

        if (!IS_PRODUCTION) {

            console.log(
                "Test card: 4111 1111 1111 1111"
            );

        }

        console.log(
            "Started at:",
            SERVER_STARTED_AT
        );

        console.log(
            "========================================"
        );

        console.log("");

    }

);

// =========================================================
// SERVER STARTUP ERROR HANDLER
// =========================================================

server.on("error", error => {

    console.error("");
    console.error("========================================");
    console.error("SERVER STARTUP ERROR");
    console.error("========================================");

    if (error.code === "EADDRINUSE") {

        console.error(
            `Port ${PORT} is already in use.`
        );

        console.error(
            "Stop the existing backend before restarting."
        );

    } else if (error.code === "EACCES") {

        console.error(
            `Permission denied for port ${PORT}.`
        );

    } else {

        console.error(
            error.message
        );

    }

    console.error(
        "========================================"
    );

    process.exit(1);

});

// =========================================================
// GRACEFUL SHUTDOWN
// =========================================================

let shuttingDown = false;

const shutdown = signal => {

    if (shuttingDown) {

        return;

    }

    shuttingDown = true;

    console.log("");
    console.log("========================================");

    console.log(
        `${signal} received.`
    );

    console.log(
        "Shutting down MediStock server..."
    );

    console.log(
        "========================================"
    );

    const forceShutdown = setTimeout(() => {

        console.error(
            "Shutdown timed out."
        );

        process.exit(1);

    }, 10000);

    forceShutdown.unref();

    server.close(error => {

        clearTimeout(forceShutdown);

        if (error) {

            console.error(
                "Shutdown error:",
                error.message
            );

            process.exit(1);

            return;

        }

        console.log(
            "MediStock server closed successfully."
        );

        process.exit(0);

    });

};

// =========================================================
// PROCESS SIGNALS
// =========================================================

process.on(
    "SIGINT",
    () => shutdown("SIGINT")
);

process.on(
    "SIGTERM",
    () => shutdown("SIGTERM")
);
