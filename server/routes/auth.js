import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { pool } from "../db/connection.js";

import {
    recordLoginAttempt
} from "../utils/auditLogger.js";


const router = express.Router();


// ============================================================
// JWT SECRET
// ============================================================

const JWT_SECRET =
    process.env.JWT_SECRET;


// ============================================================
// POST /api/auth/login
// ============================================================

router.post(
    "/login",
    async (req, res) => {

        try {

            const {
                email,
                password
            } = req.body;


            // =================================================
            // VALIDATION
            // =================================================

            if (
                !email ||
                !password
            ) {

                await recordLoginAttempt({

                    userId:
                        null,

                    email:
                        email
                            ? String(email)
                                .trim()
                                .toLowerCase()
                            : null,

                    action:
                        "LOGIN_FAILED",

                    reason:
                        "MISSING_CREDENTIALS",

                    req

                });


                return res.status(400).json({

                    success: false,

                    message:
                        "Email and password are required"

                });

            }


            const cleanEmail =
                String(email)
                    .trim()
                    .toLowerCase();


            // =================================================
            // FIND USER
            // =================================================

            const result =
                await pool.query(
                    `
                    SELECT
                        u.user_id,
                        u.role_id,
                        u.first_name,
                        u.last_name,
                        u.email,
                        u.password_hash,
                        u.phone,
                        u.department,
                        u.status,
                        u.last_login,
                        r.role_name

                    FROM public.users u

                    INNER JOIN public.roles r
                        ON u.role_id = r.role_id

                    WHERE LOWER(u.email) = LOWER($1)

                    LIMIT 1
                    `,
                    [
                        cleanEmail
                    ]
                );


            // =================================================
            // USER NOT FOUND
            // =================================================

            if (
                result.rows.length === 0
            ) {

                await recordLoginAttempt({

                    userId:
                        null,

                    email:
                        cleanEmail,

                    action:
                        "LOGIN_FAILED",

                    reason:
                        "USER_NOT_FOUND",

                    req

                });


                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid email or password"

                });

            }


            const user =
                result.rows[0];


            // =================================================
            // ACCOUNT STATUS
            // =================================================

            if (
                String(
                    user.status || ""
                )
                    .trim()
                    .toLowerCase() !==
                "active"
            ) {

                await recordLoginAttempt({

                    userId:
                        user.user_id,

                    email:
                        cleanEmail,

                    action:
                        "LOGIN_BLOCKED",

                    reason:
                        `ACCOUNT_${String(
                            user.status ||
                            "INACTIVE"
                        )
                            .trim()
                            .toUpperCase()}`,

                    req

                });


                return res.status(403).json({

                    success: false,

                    message:
                        "Your account is not active"

                });

            }


            // =================================================
            // PASSWORD
            // =================================================

            const isMatch =
                await bcrypt.compare(
                    password,
                    user.password_hash
                );


            // =================================================
            // INVALID PASSWORD
            // =================================================

            if (!isMatch) {

                await recordLoginAttempt({

                    userId:
                        user.user_id,

                    email:
                        cleanEmail,

                    action:
                        "LOGIN_FAILED",

                    reason:
                        "INVALID_PASSWORD",

                    req

                });


                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid email or password"

                });

            }


            // =================================================
            // JWT CONFIGURATION
            // =================================================

            if (!JWT_SECRET) {

                console.error(
                    "JWT_SECRET is missing."
                );


                return res.status(500).json({

                    success: false,

                    message:
                        "Server authentication configuration is missing"

                });

            }


            // =================================================
            // UPDATE LAST LOGIN
            // =================================================

            await pool.query(
                `
                UPDATE public.users

                SET
                    last_login =
                        CURRENT_TIMESTAMP,

                    updated_at =
                        CURRENT_TIMESTAMP

                WHERE user_id = $1
                `,
                [
                    user.user_id
                ]
            );


            // =================================================
            // CREATE JWT
            // =================================================

            const token =
                jwt.sign(
                    {

                        userId:
                            user.user_id,

                        roleId:
                            user.role_id,

                        role:
                            user.role_name

                    },

                    JWT_SECRET,

                    {

                        expiresIn:
                            "2d"

                    }
                );


            // =================================================
            // SUCCESS AUDIT LOG
            // =================================================

            await recordLoginAttempt({

                userId:
                    user.user_id,

                email:
                    cleanEmail,

                action:
                    "LOGIN_SUCCESS",

                req

            });


            // =================================================
            // RESPONSE
            // =================================================

            return res.status(200).json({

                success: true,

                message:
                    "Login successful",

                token,

                user: {

                    userId:
                        user.user_id,

                    firstName:
                        user.first_name,

                    lastName:
                        user.last_name,

                    email:
                        user.email,

                    roleId:
                        user.role_id,

                    role:
                        user.role_name,

                    phone:
                        user.phone,

                    department:
                        user.department,

                    status:
                        user.status

                }

            });

        } catch (error) {

            console.error(
                "Login error:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Internal server error"

            });

        }

    }
);


// ============================================================
// AUDIT ACCESS CHECK
// ============================================================

const requireAuditAccess = (
    req,
    res,
    next
) => {

    try {

        const authHeader =
            req.headers.authorization ||
            "";


        if (
            !authHeader.startsWith(
                "Bearer "
            )
        ) {

            return res.status(401).json({

                success: false,

                message:
                    "Authentication required."

            });

        }


        const token =
            authHeader.substring(7);


        if (!JWT_SECRET) {

            return res.status(500).json({

                success: false,

                message:
                    "Server authentication configuration is missing"

            });

        }


        const decoded =
            jwt.verify(
                token,
                JWT_SECRET
            );


        const role =
            String(
                decoded.role || ""
            )
                .trim()
                .toLowerCase();


        // =====================================================
        // ONLY ADMINISTRATORS AND AUDITORS
        // =====================================================

        if (
            role !== "administrator" &&
            role !== "auditor"
        ) {

            return res.status(403).json({

                success: false,

                message:
                    "You do not have permission to view audit logs."

            });

        }


        req.auth =
            decoded;


        next();

    } catch (error) {

        console.error(
            "Audit authentication error:",
            error.message
        );


        return res.status(401).json({

            success: false,

            message:
                "Invalid or expired authentication token."

        });

    }

};


// ============================================================
// GET /api/auth/audit-logs
// ============================================================

router.get(
    "/audit-logs",
    requireAuditAccess,
    async (req, res) => {

        try {

            const requestedLimit =
                parseInt(
                    req.query.limit,
                    10
                ) || 100;


            const limit =
                Math.min(
                    Math.max(
                        requestedLimit,
                        1
                    ),
                    500
                );


            // =================================================
            // GET AUDIT LOGS
            // =================================================

            const result =
                await pool.query(
                    `
                    SELECT

                        a.audit_log_id,

                        a.user_id,

                        a.action,

                        a.table_name,

                        a.record_id,

                        a.old_values,

                        a.new_values,

                        a.ip_address,

                        a.user_agent,

                        a.action_time,

                        u.first_name,

                        u.last_name,

                        u.email,

                        r.role_name

                    FROM public.auditlogs a

                    LEFT JOIN public.users u
                        ON u.user_id =
                           a.user_id

                    LEFT JOIN public.roles r
                        ON r.role_id =
                           u.role_id

                    ORDER BY
                        a.action_time DESC

                    LIMIT $1
                    `,
                    [
                        limit
                    ]
                );


            // =================================================
            // FORMAT LOGS FOR FRONTEND
            // =================================================

            const logs =
                result.rows.map(
                    (log) => {

                        let details = {};


                        // =====================================
                        // JSONB
                        // =====================================

                        if (
                            log.new_values
                        ) {

                            if (
                                typeof
                                    log.new_values ===
                                "object"
                            ) {

                                details =
                                    log.new_values;

                            } else {

                                try {

                                    details =
                                        JSON.parse(
                                            log.new_values
                                        );

                                } catch {

                                    details = {};

                                }

                            }

                        }


                        // =====================================
                        // ACTION
                        // =====================================

                        const action =
                            String(
                                log.action || ""
                            )
                                .trim()
                                .toUpperCase();


                        // =====================================
                        // STATUS
                        // =====================================

                        let attemptStatus =
                            "FAILED";


                        if (
                            action ===
                            "LOGIN_SUCCESS"
                        ) {

                            attemptStatus =
                                "SUCCESS";

                        } else if (
                            action ===
                            "LOGIN_BLOCKED"
                        ) {

                            attemptStatus =
                                "BLOCKED";

                        } else if (
                            action ===
                            "LOGIN_FAILED"
                        ) {

                            attemptStatus =
                                "FAILED";

                        } else if (
                            details.result
                        ) {

                            const storedResult =
                                String(
                                    details.result
                                )
                                    .trim()
                                    .toUpperCase();


                            if (
                                storedResult ===
                                "SUCCESS"
                            ) {

                                attemptStatus =
                                    "SUCCESS";

                            } else if (
                                storedResult ===
                                "BLOCKED"
                            ) {

                                attemptStatus =
                                    "BLOCKED";

                            } else {

                                attemptStatus =
                                    "FAILED";

                            }

                        }


                        // =====================================
                        // RETURN FRONTEND FORMAT
                        // =====================================

                        return {

                            audit_log_id:
                                log.audit_log_id,

                            audit_id:
                                log.audit_log_id,

                            user_id:
                                log.user_id,

                            action:
                                log.action,

                            table_name:
                                log.table_name,

                            record_id:
                                log.record_id,

                            old_values:
                                log.old_values,

                            new_values:
                                log.new_values,

                            attempt_status:
                                attemptStatus,

                            failure_reason:
                                details.reason ||
                                null,

                            device_info:
                                details.device ||
                                "Unknown",

                            ip_address:
                                log.ip_address ||
                                null,

                            user_agent:
                                log.user_agent ||
                                "No user-agent recorded",

                            action_time:
                                log.action_time,

                            created_at:
                                log.action_time,

                            first_name:
                                log.first_name ||
                                "Unknown user",

                            last_name:
                                log.last_name ||
                                "",

                            email:
                                log.email ||
                                details.email ||
                                "—",

                            role_name:
                                log.role_name ||
                                "Unknown role",

                            description:
                                details.reason ||
                                details.result ||
                                log.action,

                            result:
                                attemptStatus,

                            details

                        };

                    }
                );


            // =================================================
            // RESPONSE
            // =================================================

            return res.status(200).json({

                success: true,

                logs,

                data:
                    logs,

                count:
                    logs.length

            });

        } catch (error) {

            console.error(
                "Audit logs error:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Failed to retrieve audit logs.",

                error:
                    error.message

            });

        }

    }
);


export default router;