import express from "express";
import { pool } from "../db/connection.js";

const router = express.Router();


// ============================================================
// NORMALIZE TRANSACTION TYPE
// ============================================================
// Customer sales are recorded as:
//   Stock Out - Sales
//
// Normal stock leaving inventory remains:
//   Stock Out
//
// Old values such as:
//   Sales
//   Stock Out - Emergency
// are converted to:
//   Stock Out - Sales
// ============================================================

const normalizeTransactionType = (
    transactionType,
    department
) => {

    const type = String(transactionType || "")
        .trim()
        .toLowerCase();

    const dept = String(department || "")
        .trim()
        .toLowerCase();


    // ========================================================
    // CUSTOMER SALES
    // ========================================================

    if (
        type === "sales" ||
        type === "stock out - sales" ||
        type === "stock out - emergency" ||
        (
            type === "stock out" &&
            dept === "customer"
        )
    ) {
        return "Stock Out - Sales";
    }


    // ========================================================
    // NORMAL STOCK OUT
    // ========================================================

    if (type === "stock out") {
        return "Stock Out";
    }


    return String(transactionType || "").trim();
};


// ============================================================
// GET ALL TRANSACTIONS
// GET /api/transactions
// ============================================================

router.get("/", async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT

                t.transaction_id,
                t.transaction_number,
                t.transaction_type,
                t.transaction_date,
                t.department,
                t.remarks,
                t.status,
                t.created_at,

                l.location_name,

                CONCAT(
                    u.first_name,
                    ' ',
                    u.last_name
                ) AS performed_by_name,

                /* ====================================================
                   MEDICINE ITEM INFORMATION
                   ==================================================== */

                COALESCE(
                    STRING_AGG(
                        m.medicine_name,
                        ', '
                        ORDER BY ti.transaction_item_id
                    ),
                    ''
                ) AS item,

                COALESCE(
                    SUM(ti.quantity),
                    0
                ) AS quantity

            FROM public.transactions t

            LEFT JOIN public.medicinelocations l
                ON t.location_id = l.location_id

            LEFT JOIN public.users u
                ON t.performed_by = u.user_id

            LEFT JOIN public.transactionitems ti
                ON t.transaction_id = ti.transaction_id

            LEFT JOIN public.medicines m
                ON ti.medicine_id = m.medicine_id

            GROUP BY
                t.transaction_id,
                t.transaction_number,
                t.transaction_type,
                t.transaction_date,
                t.department,
                t.remarks,
                t.status,
                t.created_at,
                l.location_name,
                u.first_name,
                u.last_name

            ORDER BY t.transaction_id DESC
        `);


        res.status(200).json(result.rows);

    } catch (error) {

        console.error(
            "GET transactions error:",
            error
        );

        res.status(500).json({
            success: false,
            error: "Failed to fetch transactions"
        });
    }
});


// ============================================================
// GET TRANSACTION DETAILS
// GET /api/transactions/:id
// ============================================================

router.get("/:id", async (req, res) => {

    const { id } = req.params;

    try {

        const transaction = await pool.query(`
            SELECT
                t.*,
                l.location_name,

                CONCAT(
                    u.first_name,
                    ' ',
                    u.last_name
                ) AS performed_by_name

            FROM public.transactions t

            LEFT JOIN public.medicinelocations l
                ON t.location_id = l.location_id

            LEFT JOIN public.users u
                ON t.performed_by = u.user_id

            WHERE t.transaction_id = $1
        `, [Number(id)]);


        if (transaction.rows.length === 0) {

            return res.status(404).json({
                success: false,
                error: "Transaction not found"
            });
        }


        const items = await pool.query(`
            SELECT

                ti.transaction_item_id,

                ti.transaction_id,

                ti.medicine_id,

                ti.batch_id,

                /* ====================================================
                   ACTUAL MEDICINE NAME
                   ==================================================== */

                m.medicine_name AS item,

                /* ====================================================
                   ACTUAL QUANTITY
                   ==================================================== */

                ti.quantity,

                ti.unit_cost,

                ti.expiry_date,

                ti.notes,

                mb.batch_number

            FROM public.transactionitems ti

            LEFT JOIN public.medicines m
                ON ti.medicine_id = m.medicine_id

            LEFT JOIN public.medicinebatches mb
                ON ti.batch_id = mb.batch_id

            WHERE ti.transaction_id = $1

            ORDER BY ti.transaction_item_id ASC
        `, [Number(id)]);


        res.status(200).json({
            success: true,
            transaction: transaction.rows[0],
            items: items.rows
        });

    } catch (error) {

        console.error(
            "GET transaction error:",
            error
        );

        res.status(500).json({
            success: false,
            error: "Failed to fetch transaction"
        });
    }
});


// ============================================================
// CREATE TRANSACTION
// POST /api/transactions
// ============================================================

router.post("/", async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            transaction_number,
            transaction_type,
            transaction_date,
            location_id,
            performed_by,
            department,
            remarks,
            status,
            items = []
        } = req.body;


        if (!transaction_type) {

            return res.status(400).json({
                success: false,
                error: "Transaction type is required"
            });
        }


        if (!performed_by) {

            return res.status(400).json({
                success: false,
                error: "Performed by user is required"
            });
        }


        if (!items.length) {

            return res.status(400).json({
                success: false,
                error: "At least one transaction item is required"
            });
        }


        // ========================================================
        // NORMALIZE TRANSACTION TYPE
        // ========================================================

        const finalTransactionType =
            normalizeTransactionType(
                transaction_type,
                department
            );


        if (!finalTransactionType) {

            return res.status(400).json({
                success: false,
                error: "A valid transaction type is required"
            });
        }


        await client.query("BEGIN");


        // ========================================================
        // CREATE APPROPRIATE TRANSACTION NUMBER
        // ========================================================

        let finalTransactionNumber =
            transaction_number?.trim();


        if (!finalTransactionNumber) {

            const transactionNumberResult = await client.query(`
                SELECT
                    COUNT(*) + 1 AS next_number
                FROM public.transactions
            `);


            const nextNumber = Number(
                transactionNumberResult.rows[0].next_number
            );


            const datePart = new Date()
                .toISOString()
                .slice(0, 10)
                .replace(/-/g, "");


            finalTransactionNumber =
                `TXN-${datePart}-${String(nextNumber).padStart(4, "0")}`;
        }


        // ========================================================
        // CREATE TRANSACTION
        // ========================================================

        const transactionResult = await client.query(`
            INSERT INTO public.transactions
            (
                transaction_number,
                transaction_type,
                transaction_date,
                location_id,
                performed_by,
                department,
                remarks,
                status
            )
            VALUES
            (
                $1,
                $2,
                COALESCE($3, CURRENT_TIMESTAMP),
                $4,
                $5,
                $6,
                $7,
                COALESCE($8, 'Completed')
            )

            RETURNING *
        `, [

            finalTransactionNumber,

            finalTransactionType,

            transaction_date || null,

            location_id
                ? Number(location_id)
                : null,

            Number(performed_by),

            department?.trim() || null,

            remarks?.trim() || null,

            status || null
        ]);


        const transaction =
            transactionResult.rows[0];


        // ========================================================
        // CREATE TRANSACTION ITEMS
        // ========================================================

        for (const item of items) {

            if (!item.medicine_id) {

                throw new Error(
                    "Medicine ID is required for every transaction item"
                );
            }


            if (
                item.quantity === undefined ||
                Number(item.quantity) <= 0
            ) {

                throw new Error(
                    "A valid quantity is required for every transaction item"
                );
            }


            await client.query(`
                INSERT INTO public.transactionitems
                (
                    transaction_id,
                    medicine_id,
                    batch_id,
                    quantity,
                    unit_cost,
                    expiry_date,
                    notes
                )
                VALUES
                (
                    $1,
                    $2,
                    $3,
                    $4,
                    $5,
                    $6,
                    $7
                )
            `, [

                transaction.transaction_id,

                Number(item.medicine_id),

                item.batch_id
                    ? Number(item.batch_id)
                    : null,

                Number(item.quantity),

                item.unit_cost !== undefined
                    ? Number(item.unit_cost)
                    : null,

                item.expiry_date || null,

                item.notes?.trim() || null
            ]);
        }


        await client.query("COMMIT");


        // ========================================================
        // RETURN TRANSACTION WITH ACTUAL MEDICINE NAMES
        // ========================================================

        const createdTransaction = await pool.query(`
            SELECT
                t.*,

                l.location_name,

                CONCAT(
                    u.first_name,
                    ' ',
                    u.last_name
                ) AS performed_by_name

            FROM public.transactions t

            LEFT JOIN public.medicinelocations l
                ON t.location_id = l.location_id

            LEFT JOIN public.users u
                ON t.performed_by = u.user_id

            WHERE t.transaction_id = $1
        `, [
            transaction.transaction_id
        ]);


        const createdItems = await pool.query(`
            SELECT

                ti.transaction_item_id,

                ti.transaction_id,

                ti.medicine_id,

                ti.batch_id,

                m.medicine_name AS item,

                ti.quantity,

                ti.unit_cost,

                ti.expiry_date,

                ti.notes,

                mb.batch_number

            FROM public.transactionitems ti

            LEFT JOIN public.medicines m
                ON ti.medicine_id = m.medicine_id

            LEFT JOIN public.medicinebatches mb
                ON ti.batch_id = mb.batch_id

            WHERE ti.transaction_id = $1

            ORDER BY ti.transaction_item_id ASC
        `, [
            transaction.transaction_id
        ]);


        res.status(201).json({

            success: true,

            message: "Transaction created successfully",

            transaction:
                createdTransaction.rows[0],

            items:
                createdItems.rows
        });


    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "POST transaction error:",
            error
        );

        res.status(500).json({
            success: false,
            error: "Failed to create transaction",
            detail: error.message
        });

    } finally {

        client.release();
    }
});


export default router;