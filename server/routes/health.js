
import express from "express";

import { pool } from "../db/connection.js";

const router = express.Router();

// =========================================================
// BACKEND AND DATABASE HEALTH CHECK
// =========================================================
//
// GET /api/health
//
// =========================================================

router.get("/", async (req, res) => {

    res.set(
        "Cache-Control",
        "no-store"
    );

    const startedAt = Date.now();

    try {

        // Verify PostgreSQL connectivity.

        await pool.query({

            text: "SELECT 1 AS healthy",

            query_timeout: 5000,

        });

        const databaseResponseTime =
            Date.now() - startedAt;

        return res.status(200).json({

            success: true,

            status: "healthy",

            service: "MediStock API",

            database: "connected",

            databaseResponseTime,

            timestamp:
                new Date().toISOString(),

        });

    } catch (error) {

        console.error(
            "Health check failed:",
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

export default router;
