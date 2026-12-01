import express from "express";
import { pool } from "../connection.js";

const router = express.Router();


// =============================================================
// GET CURRENT USER NOTIFICATIONS
// =============================================================

router.get(
    "/",
    async (req, res) => {

        try {

            const userId =
                Number(
                    req.user?.user_id ??
                    req.user?.id ??
                    req.query.user_id
                );


            if (
                !Number.isInteger(userId) ||
                userId <= 0
            ) {

                return res.json([]);
            }


            const result =
                await pool.query(
                    `
                    SELECT
                        notification_id,
                        user_id,
                        title,
                        message,
                        notification_type,
                        priority,
                        related_table,
                        related_record_id,
                        is_read,
                        created_at
                    FROM public.notifications
                    WHERE user_id = $1
                    ORDER BY
                        created_at DESC,
                        notification_id DESC
                    LIMIT 50
                    `,
                    [
                        userId
                    ]
                );


            res.json(
                result.rows
            );

        } catch (error) {

            console.error(
                "Get notifications error:",
                error
            );


            res.status(500).json({
                message:
                    "Failed to fetch notifications."
            });
        }
    }
);


// =============================================================
// MARK NOTIFICATION AS READ
// =============================================================

router.patch(
    "/:id/read",
    async (req, res) => {

        const notificationId =
            Number(
                req.params.id
            );


        if (
            !Number.isInteger(
                notificationId
            ) ||
            notificationId <= 0
        ) {

            return res.status(400).json({
                message:
                    "Invalid notification ID."
            });
        }


        try {

            await pool.query(
                `
                UPDATE public.notifications
                SET is_read = TRUE
                WHERE notification_id = $1
                `,
                [
                    notificationId
                ]
            );


            res.json({
                message:
                    "Notification marked as read."
            });

        } catch (error) {

            console.error(
                "Mark notification read error:",
                error
            );


            res.status(500).json({
                message:
                    "Failed to update notification."
            });
        }
    }
);


export default router;