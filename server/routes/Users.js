
import express from "express";
import bcrypt from "bcrypt";
import { pool } from "../db/connection.js";
import {
    requireAccountOwner
} from "../middleware/accountAccess.js";

const router = express.Router();


// ============================================================
// GET USERS
// GET /api/users
// ============================================================

router.get("/", async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                u.user_id,
                u.role_id,
                u.first_name,
                u.last_name,
                u.email,
                u.phone,
                u.profile_image,
                u.department,
                u.status,
                u.last_login,
                u.created_at,
                u.updated_at,
                u.job_title,
                r.role_name
            FROM public.users u
            INNER JOIN public.roles r
                ON u.role_id = r.role_id
            ORDER BY u.user_id DESC
        `);

        return res.status(200).json(result.rows);

    } catch (error) {

        console.error("GET users error:", error);

        return res.status(500).json({
            success: false,
            error: "Failed to fetch users",
            details: error.message
        });
    }
});


// ============================================================
// GET ROLES
// GET /api/users/roles
// ============================================================

router.get("/roles", async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                role_id,
                role_name,
                description
            FROM public.roles
            ORDER BY role_name ASC
        `);

        return res.status(200).json(result.rows);

    } catch (error) {

        console.error("GET roles error:", error);

        return res.status(500).json({
            success: false,
            error: "Failed to fetch roles",
            details: error.message
        });
    }
});


// ============================================================
// CREATE USER
// POST /api/users
// ============================================================

router.post("/", async (req, res) => {

    const {
        role_id,
        first_name,
        last_name,
        email,
        password,
        phone,
        department,
        job_title,
        status,
        profile_image
    } = req.body;


    if (
        !role_id ||
        !first_name ||
        !last_name ||
        !email ||
        !password
    ) {

        return res.status(400).json({
            success: false,
            error:
                "Role, first name, last name, email and password are required"
        });
    }


    if (
        typeof password !== "string" ||
        password.length < 6
    ) {

        return res.status(400).json({
            success: false,
            error:
                "Password must contain at least 6 characters"
        });
    }


    try {

        const existingUser = await pool.query(`
            SELECT user_id
            FROM public.users
            WHERE LOWER(email) = LOWER($1)
            LIMIT 1
        `, [
            email.trim()
        ]);


        if (existingUser.rows.length > 0) {

            return res.status(409).json({
                success: false,
                error:
                    "A user with this email already exists"
            });
        }


        const passwordHash =
            await bcrypt.hash(
                password,
                10
            );


        const result = await pool.query(`
            INSERT INTO public.users
            (
                role_id,
                first_name,
                last_name,
                email,
                password_hash,
                phone,
                profile_image,
                department,
                status,
                job_title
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
                $9,
                $10
            )
            RETURNING
                user_id,
                role_id,
                first_name,
                last_name,
                email,
                phone,
                profile_image,
                department,
                status,
                job_title,
                created_at
        `, [

            Number(role_id),

            first_name.trim(),

            last_name.trim(),

            email.trim(),

            passwordHash,

            phone?.trim() || null,

            profile_image?.trim() || null,

            department?.trim() || null,

            status || "Active",

            job_title?.trim() || null

        ]);


        return res.status(201).json({

            success: true,

            message:
                "User created successfully",

            user:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            "POST user error:",
            error
        );

        return res.status(500).json({

            success: false,

            error:
                "Failed to create user",

            details:
                error.message

        });
    }
});


// ============================================================
// UPDATE USER
// PUT /api/users/:id
// ============================================================

router.put("/:id", async (req, res) => {

    const id =
        Number(req.params.id);


    if (
        !Number.isInteger(id) ||
        id <= 0
    ) {

        return res.status(400).json({
            success: false,
            error: "Invalid user ID"
        });
    }


    const {
        role_id,
        first_name,
        last_name,
        email,
        password,
        phone,
        department,
        job_title,
        status,
        profile_image
    } = req.body;


    if (
        !role_id ||
        !first_name ||
        !last_name ||
        !email
    ) {

        return res.status(400).json({
            success: false,
            error:
                "Role, first name, last name and email are required"
        });
    }


    try {

        // --------------------------------------------------------
        // Check duplicate email
        // --------------------------------------------------------

        const existingEmail =
            await pool.query(`
                SELECT user_id
                FROM public.users
                WHERE LOWER(email) = LOWER($1)
                AND user_id <> $2
                LIMIT 1
            `, [
                email.trim(),
                id
            ]);


        if (existingEmail.rows.length > 0) {

            return res.status(409).json({
                success: false,
                error:
                    "Another user already uses this email address"
            });
        }


        let result;


        // ========================================================
        // UPDATE WITH PASSWORD
        // ========================================================

        if (
            typeof password === "string" &&
            password.trim().length > 0
        ) {

            if (password.trim().length < 6) {

                return res.status(400).json({
                    success: false,
                    error:
                        "Password must contain at least 6 characters"
                });
            }


            const passwordHash =
                await bcrypt.hash(
                    password.trim(),
                    10
                );


            result = await pool.query(`
                UPDATE public.users
                SET
                    role_id = $1,
                    first_name = $2,
                    last_name = $3,
                    email = $4,
                    password_hash = $5,
                    phone = $6,
                    profile_image = $7,
                    department = $8,
                    status = $9,
                    job_title = $10,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = $11
                RETURNING
                    user_id,
                    role_id,
                    first_name,
                    last_name,
                    email,
                    phone,
                    profile_image,
                    department,
                    status,
                    job_title,
                    updated_at
            `, [

                Number(role_id),

                first_name.trim(),

                last_name.trim(),

                email.trim(),

                passwordHash,

                phone?.trim() || null,

                profile_image?.trim() || null,

                department?.trim() || null,

                status || "Active",

                job_title?.trim() || null,

                id

            ]);

        } else {

            // ====================================================
            // UPDATE WITHOUT PASSWORD
            // ====================================================

            result = await pool.query(`
                UPDATE public.users
                SET
                    role_id = $1,
                    first_name = $2,
                    last_name = $3,
                    email = $4,
                    phone = $5,
                    profile_image = $6,
                    department = $7,
                    status = $8,
                    job_title = $9,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = $10
                RETURNING
                    user_id,
                    role_id,
                    first_name,
                    last_name,
                    email,
                    phone,
                    profile_image,
                    department,
                    status,
                    job_title,
                    updated_at
            `, [

                Number(role_id),

                first_name.trim(),

                last_name.trim(),

                email.trim(),

                phone?.trim() || null,

                profile_image?.trim() || null,

                department?.trim() || null,

                status || "Active",

                job_title?.trim() || null,

                id

            ]);
        }


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                error: "User not found"
            });
        }


        return res.status(200).json({

            success: true,

            message:
                "User updated successfully",

            user:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            "PUT user error:",
            error
        );

        return res.status(500).json({

            success: false,

            error:
                "Failed to update user",

            details:
                error.message

        });
    }
});


// ============================================================
// CHANGE PASSWORD
// PUT /api/users/:id/password
// ============================================================

router.put(
    "/:id/password",
    requireAccountOwner("id"),
    async (req, res) => {

    const id =
        Number(req.params.id);


    // ----------------------------------------------------------
    // Validate user ID
    // ----------------------------------------------------------

    if (
        !Number.isInteger(id) ||
        id <= 0
    ) {

        return res.status(400).json({

            success: false,

            error:
                "Invalid user ID"

        });
    }


    // ----------------------------------------------------------
    // Accept the exact names used by Settings.jsx
    // ----------------------------------------------------------

    const currentPassword =
        req.body?.current_password;

    const newPassword =
        req.body?.new_password;


    // ----------------------------------------------------------
    // Validate request body
    // ----------------------------------------------------------

    if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string"
    ) {

        return res.status(400).json({

            success: false,

            error:
                "Current password and new password are required"

        });
    }


    if (
        currentPassword.length === 0
    ) {

        return res.status(400).json({

            success: false,

            error:
                "Current password is required"

        });
    }


    if (
        newPassword.length === 0
    ) {

        return res.status(400).json({

            success: false,

            error:
                "New password is required"

        });
    }


    if (
        newPassword.length < 6
    ) {

        return res.status(400).json({

            success: false,

            error:
                "The new password must contain at least 6 characters"

        });
    }


    if (
        currentPassword === newPassword
    ) {

        return res.status(400).json({

            success: false,

            error:
                "The new password must be different from the current password"

        });
    }


    try {

        // ======================================================
        // GET USER PASSWORD HASH
        // ======================================================

        const userResult =
            await pool.query(`
                SELECT
                    user_id,
                    password_hash
                FROM public.users
                WHERE user_id = $1
                LIMIT 1
            `, [
                id
            ]);


        if (
            userResult.rows.length === 0
        ) {

            return res.status(404).json({

                success: false,

                error:
                    "User not found"

            });
        }


        const user =
            userResult.rows[0];


        // ======================================================
        // CHECK PASSWORD HASH
        // ======================================================

        if (
            !user.password_hash ||
            typeof user.password_hash !== "string"
        ) {

            console.error(
                `User ${id} has no valid password_hash`
            );

            return res.status(500).json({

                success: false,

                error:
                    "The account does not have a valid password stored"

            });
        }


        // ======================================================
        // VERIFY CURRENT PASSWORD
        // ======================================================

        let passwordMatches = false;


        try {

            passwordMatches =
                await bcrypt.compare(
                    currentPassword,
                    user.password_hash
                );

        } catch (bcryptError) {

            console.error(
                "bcrypt comparison error:",
                bcryptError
            );

            return res.status(500).json({

                success: false,

                error:
                    "The stored password format is invalid",

                details:
                    bcryptError.message

            });
        }


        if (!passwordMatches) {

            return res.status(401).json({

                success: false,

                error:
                    "Current password is incorrect"

            });
        }


        // ======================================================
        // HASH NEW PASSWORD
        // ======================================================

        const newPasswordHash =
            await bcrypt.hash(
                newPassword,
                10
            );


        // ======================================================
        // UPDATE PASSWORD
        // ======================================================

        const updateResult =
            await pool.query(`
                UPDATE public.users
                SET
                    password_hash = $1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = $2
                RETURNING
                    user_id,
                    first_name,
                    last_name,
                    email,
                    updated_at
            `, [

                newPasswordHash,

                id

            ]);


        if (
            updateResult.rows.length === 0
        ) {

            return res.status(404).json({

                success: false,

                error:
                    "User could not be updated"

            });
        }


        // ======================================================
        // SUCCESS
        // ======================================================

        return res.status(200).json({

            success: true,

            message:
                "Password changed successfully",

            user:
                updateResult.rows[0]

        });


    } catch (error) {

        console.error(
            "CHANGE PASSWORD ERROR:",
            error
        );


        return res.status(500).json({

            success: false,

            error:
                "Failed to change password",

            details:
                error.message

        });
    }
});


// ============================================================
// DELETE USER
// DELETE /api/users/:id
// ============================================================

router.delete("/:id", async (req, res) => {

    const id =
        Number(req.params.id);


    if (
        !Number.isInteger(id) ||
        id <= 0
    ) {

        return res.status(400).json({

            success: false,

            error:
                "Invalid user ID"

        });
    }


    try {

        const result =
            await pool.query(`
                DELETE FROM public.users
                WHERE user_id = $1
                RETURNING user_id
            `, [
                id
            ]);


        if (
            result.rows.length === 0
        ) {

            return res.status(404).json({

                success: false,

                error:
                    "User not found"

            });
        }


        return res.status(200).json({

            success: true,

            message:
                "User deleted successfully"

        });


    } catch (error) {

        console.error(
            "DELETE user error:",
            error
        );


        return res.status(500).json({

            success: false,

            error:
                "Unable to delete user. The user may be referenced by existing records.",

            details:
                error.message

        });
    }
});


// ============================================================
// EXPORT
// ============================================================

export default router;

