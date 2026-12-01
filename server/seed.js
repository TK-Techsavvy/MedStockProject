import bcrypt from "bcrypt";
import { pool } from "./db/connection.js";

const users = [
    {
        role_id: 1,
        first_name: "Admin",
        last_name: "User",
        email: "admin@medistock.com",
        phone: "0110000001",
        department: "Administration",
        job_title: "System Administrator"
    },
    {
        role_id: 2,
        first_name: "Sarah",
        last_name: "Pharmacist",
        email: "sarah.pharmacist@medistock.com",
        phone: "0110000002",
        department: "Pharmacy",
        job_title: "Pharmacist"
    },
    {
        role_id: 3,
        first_name: "Thabo",
        last_name: "Inventory",
        email: "thabo.inventory@medistock.com",
        phone: "0110000003",
        department: "Inventory",
        job_title: "Inventory Manager"
    },
    {
        role_id: 4,
        first_name: "Lerato",
        last_name: "Procurement",
        email: "lerato.procurement@medistock.com",
        phone: "0110000004",
        department: "Procurement",
        job_title: "Procurement Officer"
    },
    {
        role_id: 5,
        first_name: "Michael",
        last_name: "Auditor",
        email: "michael.auditor@medistock.com",
        phone: "0110000005",
        department: "Audit",
        job_title: "Auditor"
    }
];

const seedUsers = async () => {
    try {
        const passwordHash = await bcrypt.hash(
            "password123",
            10
        );

        for (const user of users) {

            const existing = await pool.query(
                `
                SELECT user_id
                FROM public.users
                WHERE LOWER(email) = LOWER($1)
                `,
                [user.email]
            );

            if (existing.rows.length > 0) {

                await pool.query(
                    `
                    UPDATE public.users
                    SET
                        role_id = $1,
                        first_name = $2,
                        last_name = $3,
                        password_hash = $4,
                        phone = $5,
                        department = $6,
                        job_title = $7,
                        status = 'Active',
                        updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = $8
                    `,
                    [
                        user.role_id,
                        user.first_name,
                        user.last_name,
                        passwordHash,
                        user.phone,
                        user.department,
                        user.job_title,
                        existing.rows[0].user_id
                    ]
                );

                console.log(
                    `✅ Updated user: ${user.email}`
                );

            } else {

                await pool.query(
                    `
                    INSERT INTO public.users
                    (
                        role_id,
                        first_name,
                        last_name,
                        email,
                        password_hash,
                        phone,
                        department,
                        status,
                        job_title,
                        created_at,
                        updated_at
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
                        'Active',
                        $8,
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP
                    )
                    `,
                    [
                        user.role_id,
                        user.first_name,
                        user.last_name,
                        user.email,
                        passwordHash,
                        user.phone,
                        user.department,
                        user.job_title
                    ]
                );

                console.log(
                    `✅ Created user: ${user.email}`
                );
            }
        }

        console.log(
            "\n===================================="
        );

        console.log(
            "All MediStock users are ready."
        );

        console.log(
            "Password for all users: password123"
        );

        console.log(
            "====================================\n"
        );

    } catch (error) {

        console.error(
            "❌ Error registering users:",
            error
        );

    } finally {

        await pool.end();

    }
};

seedUsers();