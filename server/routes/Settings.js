
import express from "express";
import { pool } from "../db/connection.js";
import {
    requireAccountOwner
} from "../middleware/accountAccess.js";

const router = express.Router();


// ============================================================
// DEFAULT SETTINGS
// ============================================================

const DEFAULT_SETTINGS = {
    theme: "Light",
    language: "English",
    timezone: "Africa/Johannesburg",
    date_format: "DD/MM/YYYY",
    email_notifications: true,
    push_notifications: true,
    session_timeout: 30
};


// ============================================================
// VALIDATE USER ID
// ============================================================

const getUserId = (req, res) => {

    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {

        res.status(400).json({
            success: false,
            error: "Invalid user ID"
        });

        return null;
    }

    return userId;
};


// ============================================================
// GET USER SETTINGS
// GET /api/settings/:userId
// ============================================================

router.get(
    "/:userId",
    requireAccountOwner("userId"),
    async (req, res) => {

    const userId = getUserId(req, res);

    if (!userId) {
        return;
    }


    try {

        // --------------------------------------------------------
        // Make sure the user exists
        // --------------------------------------------------------

        const userResult = await pool.query(
            `
            SELECT user_id
            FROM public.users
            WHERE user_id = $1
            LIMIT 1
            `,
            [userId]
        );


        if (userResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }


        // --------------------------------------------------------
        // Get settings
        // --------------------------------------------------------

        const result = await pool.query(
            `
            SELECT
                setting_id,
                user_id,
                theme,
                language,
                timezone,
                date_format,
                email_notifications,
                push_notifications,
                session_timeout,
                created_at,
                updated_at

            FROM public.usersettings

            WHERE user_id = $1

            LIMIT 1
            `,
            [userId]
        );


        // --------------------------------------------------------
        // Create default settings if none exist
        // --------------------------------------------------------

        if (result.rows.length === 0) {

            const newSettings = await pool.query(
                `
                INSERT INTO public.usersettings
                (
                    user_id,
                    theme,
                    language,
                    timezone,
                    date_format,
                    email_notifications,
                    push_notifications,
                    session_timeout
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
                    $8
                )

                RETURNING *
                `,
                [
                    userId,
                    DEFAULT_SETTINGS.theme,
                    DEFAULT_SETTINGS.language,
                    DEFAULT_SETTINGS.timezone,
                    DEFAULT_SETTINGS.date_format,
                    DEFAULT_SETTINGS.email_notifications,
                    DEFAULT_SETTINGS.push_notifications,
                    DEFAULT_SETTINGS.session_timeout
                ]
            );


            return res.status(200).json({
                success: true,
                settings: newSettings.rows[0]
            });
        }


        // --------------------------------------------------------
        // Existing settings
        // --------------------------------------------------------

        return res.status(200).json({
            success: true,
            settings: result.rows[0]
        });


    } catch (error) {

        console.error(
            "GET USER SETTINGS ERROR:",
            error
        );


        return res.status(500).json({
            success: false,
            error: "Failed to fetch settings",
            details: error.message
        });
    }
});


// ============================================================
// SAVE USER SETTINGS
// PUT /api/settings/:userId
// ============================================================

router.put(
    "/:userId",
    requireAccountOwner("userId"),
    async (req, res) => {

    const userId = getUserId(req, res);

    if (!userId) {
        return;
    }


    const {
        theme,
        language,
        timezone,
        date_format,
        email_notifications,
        push_notifications,
        session_timeout
    } = req.body;


    // --------------------------------------------------------
    // Clean values
    // --------------------------------------------------------

    const finalTheme =
        theme === "Dark" ||
        theme === "System" ||
        theme === "Light"
            ? theme
            : DEFAULT_SETTINGS.theme;


    const finalLanguage =
        typeof language === "string" &&
        language.trim()
            ? language.trim()
            : DEFAULT_SETTINGS.language;


    const finalTimezone =
        typeof timezone === "string" &&
        timezone.trim()
            ? timezone.trim()
            : DEFAULT_SETTINGS.timezone;


    const finalDateFormat =
        typeof date_format === "string" &&
        date_format.trim()
            ? date_format.trim()
            : DEFAULT_SETTINGS.date_format;


    const finalEmailNotifications =
        typeof email_notifications === "boolean"
            ? email_notifications
            : DEFAULT_SETTINGS.email_notifications;


    const finalPushNotifications =
        typeof push_notifications === "boolean"
            ? push_notifications
            : DEFAULT_SETTINGS.push_notifications;


    let finalSessionTimeout =
        Number(session_timeout);


    if (
        !Number.isFinite(finalSessionTimeout) ||
        finalSessionTimeout <= 0
    ) {

        finalSessionTimeout =
            DEFAULT_SETTINGS.session_timeout;
    }


    try {

        // --------------------------------------------------------
        // Make sure user exists
        // --------------------------------------------------------

        const userResult = await pool.query(
            `
            SELECT user_id
            FROM public.users
            WHERE user_id = $1
            LIMIT 1
            `,
            [userId]
        );


        if (userResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }


        // --------------------------------------------------------
        // Check if settings exist
        // --------------------------------------------------------

        const existingResult = await pool.query(
            `
            SELECT setting_id
            FROM public.usersettings
            WHERE user_id = $1
            LIMIT 1
            `,
            [userId]
        );


        // ========================================================
        // UPDATE EXISTING SETTINGS
        // ========================================================

        if (existingResult.rows.length > 0) {

            const result = await pool.query(
                `
                UPDATE public.usersettings

                SET
                    theme = $1,
                    language = $2,
                    timezone = $3,
                    date_format = $4,
                    email_notifications = $5,
                    push_notifications = $6,
                    session_timeout = $7,
                    updated_at = CURRENT_TIMESTAMP

                WHERE user_id = $8

                RETURNING *
                `,
                [
                    finalTheme,
                    finalLanguage,
                    finalTimezone,
                    finalDateFormat,
                    finalEmailNotifications,
                    finalPushNotifications,
                    finalSessionTimeout,
                    userId
                ]
            );


            return res.status(200).json({

                success: true,

                message:
                    "Settings updated successfully",

                settings:
                    result.rows[0]
            });
        }


        // ========================================================
        // CREATE SETTINGS
        // ========================================================

        const result = await pool.query(
            `
            INSERT INTO public.usersettings
            (
                user_id,
                theme,
                language,
                timezone,
                date_format,
                email_notifications,
                push_notifications,
                session_timeout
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
                $8
            )

            RETURNING *
            `,
            [
                userId,
                finalTheme,
                finalLanguage,
                finalTimezone,
                finalDateFormat,
                finalEmailNotifications,
                finalPushNotifications,
                finalSessionTimeout
            ]
        );


        return res.status(201).json({

            success: true,

            message:
                "Settings created successfully",

            settings:
                result.rows[0]
        });


    } catch (error) {

        console.error(
            "SAVE USER SETTINGS ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            error:
                "Failed to save settings",

            details:
                error.message
        });
    }
});


export default router;

