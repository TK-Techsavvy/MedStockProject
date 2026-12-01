
import jwt from "jsonwebtoken";
import { pool } from "../db/connection.js";

export const requireAccountOwner = (parameterName) => {
    return async (req, res, next) => {
        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                error: "Authentication required."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                error: "Authentication configuration missing."
            });
        }

        let decoded;

        try {
            decoded = jwt.verify(
                authorization.substring(7),
                process.env.JWT_SECRET
            );
        } catch {
            return res.status(401).json({
                success: false,
                error: "Invalid or expired session."
            });
        }

        const authenticatedId = Number(decoded.userId);
        const requestedId = Number(req.params[parameterName]);

        if (
            !Number.isSafeInteger(authenticatedId) ||
            authenticatedId <= 0
        ) {
            return res.status(401).json({
                success: false,
                error: "Invalid authenticated account."
            });
        }

        if (
            !Number.isSafeInteger(requestedId) ||
            requestedId <= 0
        ) {
            return res.status(400).json({
                success: false,
                error: "Invalid user ID."
            });
        }

        if (authenticatedId !== requestedId) {
            return res.status(403).json({
                success: false,
                error: "You cannot access another user's account."
            });
        }

        try {
            const result = await pool.query(
                `SELECT user_id, status
                 FROM public.users
                 WHERE user_id = $1
                 LIMIT 1`,
                [authenticatedId]
            );

            const user = result.rows[0];

            if (
                !user ||
                String(user.status).toLowerCase() !== "active"
            ) {
                return res.status(403).json({
                    success: false,
                    error: "Account is unavailable or inactive."
                });
            }

            req.accountUser = user;

            return next();

        } catch (error) {
            console.error("Account access error:", error);

            return res.status(500).json({
                success: false,
                error: "Unable to verify account access."
            });
        }
    };
};
