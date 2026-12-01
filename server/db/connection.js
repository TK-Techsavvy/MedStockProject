import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

// =========================================================
// DATABASE CONFIGURATION
// =========================================================

const DATABASE_URL = process.env.DATABASE_URL;

const IS_CLOUD_DATABASE = Boolean(DATABASE_URL);

const databaseConfig = IS_CLOUD_DATABASE
    ? {
        connectionString: DATABASE_URL,

        max: 10,

        idleTimeoutMillis: 30000,

        connectionTimeoutMillis: 15000,

        keepAlive: true,
    }
    : {
        user:
            process.env.DB_USER ||
            process.env.PGUSER,

        host:
            process.env.DB_HOST ||
            process.env.PGHOST ||
            "localhost",

        database:
            process.env.DB_NAME ||
            process.env.PGDATABASE,

        password:
            process.env.DB_PASSWORD ||
            process.env.PGPASSWORD,

        port: Number(
            process.env.DB_PORT ||
            process.env.PGPORT ||
            5432
        ),

        max: 10,

        idleTimeoutMillis: 30000,

        connectionTimeoutMillis: 15000,

        keepAlive: true,
    };

// =========================================================
// POSTGRESQL CONNECTION POOL
// =========================================================

export const pool = new Pool(databaseConfig);

// =========================================================
// CONNECTION MONITORING
// =========================================================

pool.on("connect", () => {

    console.log(
        "Connected to PostgreSQL database."
    );

    console.log(
        `Database environment: ${
            IS_CLOUD_DATABASE
                ? "Render Cloud"
                : "Local PostgreSQL"
        }`
    );

});

// =========================================================
// DATABASE ERROR HANDLING
// =========================================================

pool.on("error", (error) => {

    console.error(
        "Unexpected PostgreSQL error:",
        error.message
    );

});

// =========================================================
// DATABASE CONNECTION TEST
// =========================================================

export const testDatabaseConnection = async () => {

    try {

        await pool.query("SELECT 1");

        console.log(
            "Database connection test successful."
        );

        return true;

    } catch (error) {

        console.error(
            "Database connection test failed:",
            error.message
        );

        return false;

    }

};