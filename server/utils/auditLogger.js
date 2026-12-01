import { pool } from "../db/connection.js";

/* =========================================================
   RECORD LOGIN AUDIT ATTEMPT
========================================================= */

export const recordLoginAttempt = async ({
    userId = null,
    email = null,
    action,
    reason = null,
    req = null
}) => {

    try {

        // =====================================================
        // DETERMINE LOGIN RESULT
        // =====================================================

        let result = "FAILED";

        if (action === "LOGIN_SUCCESS") {

            result = "SUCCESS";

        } else if (action === "LOGIN_BLOCKED") {

            result = "BLOCKED";

        }


        // =====================================================
        // VALUES STORED IN JSONB
        // =====================================================

        const newValues = {

            email,

            device: "Desktop",

            result

        };


        if (reason) {

            newValues.reason =
                reason;

        }


        // =====================================================
        // GET IP ADDRESS
        // =====================================================

        let ipAddress =
            req?.headers?.["x-forwarded-for"] ||
            req?.socket?.remoteAddress ||
            null;


        if (ipAddress) {

            ipAddress =
                String(ipAddress)
                    .split(",")[0]
                    .trim();

        }


        // =====================================================
        // GET USER AGENT
        // =====================================================

        const userAgent =
            req?.headers?.["user-agent"] ||
            "No user-agent recorded";


        // =====================================================
        // INSERT AUDIT LOG
        // =====================================================

        await pool.query(
            `
            INSERT INTO public.auditlogs
            (
                user_id,
                action,
                table_name,
                record_id,
                old_values,
                new_values,
                ip_address,
                user_agent,
                action_time
            )
            VALUES
            (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                $7,
                $8,
                CURRENT_TIMESTAMP
            )
            `,
            [
                userId,
                action,
                "users",
                userId,
                null,
                JSON.stringify(newValues),
                ipAddress,
                userAgent
            ]
        );

    } catch (error) {

        // Audit logging must never prevent
        // the actual login request from completing.

        console.error(
            "Failed to record audit log:",
            error.message
        );

    }

};