import jwt from "jsonwebtoken";

import {
    pool
} from "../db/connection.js";

import {
    getPermission
} from "../Permissions.js";

// ==========================================
// STANDARD ERROR RESPONSE
// ==========================================

function deny(res, status, code, message) {
    return res.status(status).json({
        success: false,
        code,
        message
    });
}

// ==========================================
// VALIDATE USER ID
// ==========================================

function validateUserId(value) {
    const id = Number(value);

    return Number.isSafeInteger(id) &&
        id > 0
        ? id
        : null;
}

// ==========================================
// AUTHENTICATE USER
// ==========================================

export const authenticate = async (
    req,
    res,
    next
) => {
    const authorization =
        req.headers.authorization || "";

    const match =
        /^Bearer\s+(\S+)$/i.exec(
            authorization
        );

    if (!match) {
        return deny(
            res,
            401,
            "AUTH_REQUIRED",
            "Authentication required."
        );
    }

    const secret =
        process.env.JWT_SECRET;

    if (!secret) {
        console.error(
            "JWT_SECRET is not configured."
        );

        return deny(
            res,
            500,
            "AUTH_CONFIGURATION_ERROR",
            "Server authentication is unavailable."
        );
    }

    let decoded;

    // ======================================
    // VERIFY JWT
    // ======================================

    try {
        decoded = jwt.verify(
            match[1],
            secret,
            {
                algorithms: ["HS256"]
            }
        );

    } catch (error) {
        const expired =
            error.name === "TokenExpiredError";

        return deny(
            res,
            401,
            expired
                ? "TOKEN_EXPIRED"
                : "INVALID_TOKEN",
            expired
                ? "Your session has expired."
                : "Invalid authentication token."
        );
    }

    // ======================================
    // VALIDATE TOKEN PAYLOAD
    // ======================================

    if (
        !decoded ||
        typeof decoded !== "object"
    ) {
        return deny(
            res,
            401,
            "INVALID_TOKEN",
            "Invalid authentication token."
        );
    }

    const userId =
        validateUserId(decoded.userId);

    if (!userId) {
        return deny(
            res,
            401,
            "INVALID_USER_ID",
            "Invalid authenticated user."
        );
    }

    // ======================================
    // LOAD CURRENT DATABASE USER
    // ======================================

    try {
        const result = await pool.query(
            `
            SELECT
                u.user_id,
                u.role_id,
                u.status,
                r.role_name

            FROM public.users u

            INNER JOIN public.roles r
                ON r.role_id = u.role_id

            WHERE u.user_id = $1

            LIMIT 1
            `,
            [userId]
        );

        if (!result.rows.length) {
            return deny(
                res,
                401,
                "ACCOUNT_NOT_FOUND",
                "User account no longer exists."
            );
        }

        const currentUser =
            result.rows[0];

        const status = String(
            currentUser.status ?? ""
        )
            .trim()
            .toLowerCase();

        if (status !== "active") {
            return deny(
                res,
                403,
                "ACCOUNT_INACTIVE",
                "Your account is not active."
            );
        }

        // ==================================
        // TRUSTED AUTHENTICATED IDENTITY
        // ==================================

        req.auth = Object.freeze({
            userId: currentUser.user_id,
            roleId: currentUser.role_id,
            role: currentUser.role_name
        });

        return next();

    } catch (error) {
        console.error(
            "Authentication database error:",
            error.message
        );

        return deny(
            res,
            503,
            "AUTH_SERVICE_UNAVAILABLE",
            "Authentication service is unavailable."
        );
    }
};

// ==========================================
// REQUIRE SPECIFIC ACCESS LEVEL
// ==========================================

export const requirePermission = (
    module,
    requiredAccess = "view"
) => {
    return (req, res, next) => {
        if (!req.auth) {
            return deny(
                res,
                401,
                "AUTH_REQUIRED",
                "Authentication required."
            );
        }

        if (
            !["view", "full"].includes(
                requiredAccess
            )
        ) {
            return deny(
                res,
                500,
                "PERMISSION_CONFIGURATION_ERROR",
                "Invalid permission configuration."
            );
        }

        const permission = getPermission(
            req.auth.role,
            module
        );

        const allowed =
            requiredAccess === "full"
                ? permission === "full"
                : (
                    permission === "view" ||
                    permission === "full"
                );

        if (!allowed) {
            return deny(
                res,
                403,
                "ACCESS_DENIED",
                "You do not have permission to perform this operation."
            );
        }

        return next();
    };
};

// ==========================================
// REQUIRE MODULE PERMISSION
// ==========================================

export const requireModulePermission = (
    module
) => {
    return (req, res, next) => {
        const readOnly = [
            "GET",
            "HEAD",
            "OPTIONS"
        ].includes(req.method);

        const requiredAccess =
            readOnly ? "view" : "full";

        return requirePermission(
            module,
            requiredAccess
        )(req, res, next);
    };
};

// ==========================================
// REQUIRE ACCOUNT OWNERSHIP
// ==========================================

export const requireAccountOwner = (
    parameterName = "userId"
) => {
    return (req, res, next) => {
        if (!req.auth) {
            return deny(
                res,
                401,
                "AUTH_REQUIRED",
                "Authentication required."
            );
        }

        const requestedUserId =
            validateUserId(
                req.params[parameterName]
            );

        if (!requestedUserId) {
            return deny(
                res,
                400,
                "INVALID_USER_ID",
                "Invalid user ID."
            );
        }

        if (
            requestedUserId !==
            Number(req.auth.userId)
        ) {
            return deny(
                res,
                403,
                "ACCOUNT_ACCESS_DENIED",
                "You cannot access another user's account."
            );
        }

        return next();
    };
};

// ==========================================
// REQUIRE SPECIFIC ROLE
// ==========================================

export const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.auth) {
            return deny(
                res,
                401,
                "AUTH_REQUIRED",
                "Authentication required."
            );
        }

        if (!roles.includes(req.auth.role)) {
            return deny(
                res,
                403,
                "ROLE_ACCESS_DENIED",
                "Your role cannot perform this operation."
            );
        }

        return next();
    };
};