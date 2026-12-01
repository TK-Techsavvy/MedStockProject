import express from "express";
import { pool } from "../db/connection.js";

const router = express.Router();

/* ============================================================
   STOCK CALCULATION
   ============================================================

   IMPORTANT:
   Stock displayed by the Medicine page MUST come from
   medicinestock.current_quantity.

   Stock status rules:
   Critical = 0 - 50
   Low      = 51 - 100
   Normal   = 101+

   reorder_level DOES NOT determine stock status.
   ============================================================ */

const STOCK_SQL = `
    COALESCE(
        (
            SELECT SUM(
                COALESCE(ms.current_quantity, 0)
            )
            FROM medicinestock ms
            WHERE ms.medicine_id = m.medicine_id
        ),
        0
    )::integer
`;

/* ============================================================
   STOCK STATUS
   ============================================================ */

const getStockStatus = (quantity) => {
    const qty = Number(quantity || 0);

    if (qty <= 50) {
        return "Critical";
    }

    if (qty <= 100) {
        return "Low";
    }

    return "Normal";
};

const STOCK_STATUS_SQL = `
    CASE
        WHEN ${STOCK_SQL} <= 50 THEN 'Critical'
        WHEN ${STOCK_SQL} <= 100 THEN 'Low'
        ELSE 'Normal'
    END
`;

/* ============================================================
   LOOKUP ROUTES
   IMPORTANT:
   These MUST appear before /:id routes.
   ============================================================ */

/* ============================================================
   GET CATEGORIES
   ============================================================ */

router.get("/lookup/categories", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                category_id,
                category_name
            FROM categories
            ORDER BY category_name ASC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Get categories error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve categories",
            error: error.message
        });
    }
});

/* ============================================================
   GET SUPPLIERS
   ============================================================ */

router.get("/lookup/suppliers", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                supplier_id,
                supplier_name
            FROM suppliers
            ORDER BY supplier_name ASC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Get suppliers error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve suppliers",
            error: error.message
        });
    }
});

/* ============================================================
   GET STORAGE LOCATIONS
   ============================================================ */

router.get("/lookup/locations", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                location_id,
                location_name
            FROM medicinelocations
            ORDER BY location_name ASC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Get locations error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve storage locations",
            error: error.message
        });
    }
});

/* ============================================================
   GET ALL MEDICINES
   ============================================================ */

router.get("/", async (req, res) => {
    try {
        const {
            search = "",
            category = "",
            supplier = "",
            status = "",
            page,
            limit
        } = req.query;

        const values = [];
        const conditions = [];

        /* ----------------------------------------------------
           SEARCH
           ---------------------------------------------------- */

        if (search) {
            values.push(`%${search}%`);

            conditions.push(`
                (
                    LOWER(m.medicine_name) LIKE LOWER($${values.length})
                    OR LOWER(COALESCE(m.generic_name, '')) LIKE LOWER($${values.length})
                    OR LOWER(COALESCE(m.brand_name, '')) LIKE LOWER($${values.length})
                    OR LOWER(COALESCE(m.barcode, '')) LIKE LOWER($${values.length})
                    OR LOWER(COALESCE(m.sku, '')) LIKE LOWER($${values.length})
                )
            `);
        }

        /* ----------------------------------------------------
           CATEGORY
           ---------------------------------------------------- */

        if (category) {
            values.push(category);

            conditions.push(`
                m.category_id = $${values.length}
            `);
        }

        /* ----------------------------------------------------
           SUPPLIER
           ---------------------------------------------------- */

        if (supplier) {
            values.push(supplier);

            conditions.push(`
                m.supplier_id = $${values.length}
            `);
        }

        /* ----------------------------------------------------
           STOCK STATUS
           ---------------------------------------------------- */

        if (status) {
            values.push(status);

            conditions.push(`
                ${STOCK_STATUS_SQL} = $${values.length}
            `);
        }

        const whereClause =
            conditions.length > 0
                ? `WHERE ${conditions.join(" AND ")}`
                : "";

        /* ----------------------------------------------------
           PAGINATION
           ---------------------------------------------------- */

        let paginationClause = "";

        if (page && limit) {
            const pageNumber = Math.max(Number(page) || 1, 1);
            const limitNumber = Math.max(Number(limit) || 10, 1);
            const offset = (pageNumber - 1) * limitNumber;

            values.push(limitNumber);
            const limitIndex = values.length;

            values.push(offset);
            const offsetIndex = values.length;

            paginationClause = `
                LIMIT $${limitIndex}
                OFFSET $${offsetIndex}
            `;
        }

        /* ----------------------------------------------------
           MAIN QUERY
           ---------------------------------------------------- */

        const query = `
            SELECT
                m.*,

                c.category_name,

                s.supplier_name,

                l.location_name,

                mb.batch_id,
                mb.batch_number,
                mb.expiry_date,
                mb.quantity_received AS batch_quantity_received,
                mb.quantity_remaining AS batch_quantity_remaining,

                ${STOCK_SQL} AS quantity,

                ${STOCK_SQL} AS current_quantity,

                ${STOCK_SQL} AS current_stock,

                ${STOCK_SQL} AS stock_quantity,

                ${STOCK_SQL} AS stock_level,

                ${STOCK_STATUS_SQL} AS stock_status

            FROM medicines m

            LEFT JOIN categories c
                ON c.category_id = m.category_id

            LEFT JOIN suppliers s
                ON s.supplier_id = m.supplier_id

            LEFT JOIN medicinelocations l
                ON l.location_id = m.location_id

            LEFT JOIN LATERAL (
                SELECT
                    batch_id,
                    batch_number,
                    expiry_date,
                    quantity_received,
                    quantity_remaining
                FROM medicinebatches
                WHERE medicine_id = m.medicine_id
                ORDER BY
                    CASE
                        WHEN quantity_remaining > 0 THEN 0
                        ELSE 1
                    END,
                    expiry_date ASC NULLS LAST,
                    batch_id DESC
                LIMIT 1
            ) mb ON TRUE

            ${whereClause}

            ORDER BY
                m.medicine_id DESC

            ${paginationClause}
        `;

        const result = await pool.query(query, values);

        const medicines = result.rows.map((medicine) => {
            const quantity = Number(
                medicine.current_quantity ??
                medicine.stock_quantity ??
                medicine.current_stock ??
                medicine.stock_level ??
                medicine.quantity ??
                0
            );

            return {
                ...medicine,

                quantity,
                current_quantity: quantity,
                current_stock: quantity,
                stock_quantity: quantity,
                stock_level: quantity,

                stock_status: getStockStatus(quantity)
            };
        });

        res.json(medicines);
    } catch (error) {
        console.error("Get medicines error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medicines",
            error: error.message
        });
    }
});

/* ============================================================
   GET MEDICINES REQUIRING ACTION
   ============================================================ */

router.get("/requires-action", async (req, res) => {
    try {
        const query = `
            SELECT
                m.*,

                c.category_name,

                s.supplier_name,

                l.location_name,

                mb.batch_id,
                mb.batch_number,
                mb.expiry_date,
                mb.quantity_received AS batch_quantity_received,
                mb.quantity_remaining AS batch_quantity_remaining,

                ${STOCK_SQL} AS quantity,

                ${STOCK_SQL} AS current_quantity,

                ${STOCK_SQL} AS current_stock,

                ${STOCK_SQL} AS stock_quantity,

                ${STOCK_SQL} AS stock_level,

                ${STOCK_STATUS_SQL} AS stock_status

            FROM medicines m

            LEFT JOIN categories c
                ON c.category_id = m.category_id

            LEFT JOIN suppliers s
                ON s.supplier_id = m.supplier_id

            LEFT JOIN medicinelocations l
                ON l.location_id = m.location_id

            LEFT JOIN LATERAL (
                SELECT
                    batch_id,
                    batch_number,
                    expiry_date,
                    quantity_received,
                    quantity_remaining
                FROM medicinebatches
                WHERE medicine_id = m.medicine_id
                ORDER BY
                    CASE
                        WHEN quantity_remaining > 0 THEN 0
                        ELSE 1
                    END,
                    expiry_date ASC NULLS LAST,
                    batch_id DESC
                LIMIT 1
            ) mb ON TRUE

            WHERE
                ${STOCK_SQL} <= 100
                OR (
                    mb.expiry_date IS NOT NULL
                    AND mb.expiry_date <= CURRENT_DATE + INTERVAL '30 days'
                )

            ORDER BY
                ${STOCK_SQL} ASC,
                mb.expiry_date ASC NULLS LAST
        `;

        const result = await pool.query(query);

        const medicines = result.rows.map((medicine) => {
            const quantity = Number(
                medicine.current_quantity ??
                medicine.stock_quantity ??
                medicine.current_stock ??
                medicine.stock_level ??
                medicine.quantity ??
                0
            );

            return {
                ...medicine,

                quantity,
                current_quantity: quantity,
                current_stock: quantity,
                stock_quantity: quantity,
                stock_level: quantity,

                stock_status: getStockStatus(quantity)
            };
        });

        res.json(medicines);
    } catch (error) {
        console.error(
            "Get medicines requiring action error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medicines requiring action",
            error: error.message
        });
    }
});

/* ============================================================
   GET MEDICINE STOCK
   IMPORTANT:
   This route comes BEFORE /:id.
   ============================================================ */

router.get("/:id/stock", async (req, res) => {
    try {
        const medicineId = Number(req.params.id);

        if (!Number.isInteger(medicineId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid medicine ID"
            });
        }

        const query = `
            SELECT
                ms.stock_id,
                ms.medicine_id,
                ms.batch_id,
                ms.location_id,
                ms.current_quantity,
                ms.minimum_quantity,
                ms.maximum_quantity,
                ms.last_stock_update,

                mb.batch_number,
                mb.expiry_date,
                mb.quantity_received,
                mb.quantity_remaining,

                ml.location_name

            FROM medicinestock ms

            LEFT JOIN medicinebatches mb
                ON mb.batch_id = ms.batch_id

            LEFT JOIN medicinelocations ml
                ON ml.location_id = ms.location_id

            WHERE ms.medicine_id = $1

            ORDER BY
                mb.expiry_date ASC NULLS LAST,
                ms.stock_id ASC
        `;

        const result = await pool.query(query, [medicineId]);

        const totalQuery = `
            SELECT
                medicine_id,
                COALESCE(
                    SUM(COALESCE(current_quantity, 0)),
                    0
                )::integer AS current_quantity
            FROM medicinestock
            WHERE medicine_id = $1
            GROUP BY medicine_id
        `;

        const totalResult = await pool.query(
            totalQuery,
            [medicineId]
        );

        const totalQuantity =
            totalResult.rows.length > 0
                ? Number(
                      totalResult.rows[0].current_quantity || 0
                  )
                : 0;

        res.json({
            success: true,
            medicine_id: medicineId,
            current_quantity: totalQuantity,
            quantity: totalQuantity,
            current_stock: totalQuantity,
            stock_quantity: totalQuantity,
            stock_level: totalQuantity,
            stock_status: getStockStatus(totalQuantity),
            stocks: result.rows
        });
    } catch (error) {
        console.error("Get medicine stock error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medicine stock",
            error: error.message
        });
    }
});

/* ============================================================
   GET MEDICINE BY ID
   ============================================================ */

router.get("/:id", async (req, res) => {
    try {
        const medicineId = Number(req.params.id);

        if (!Number.isInteger(medicineId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid medicine ID"
            });
        }

        const query = `
            SELECT
                m.*,

                c.category_name,

                s.supplier_name,

                l.location_name,

                ${STOCK_SQL} AS quantity,

                ${STOCK_SQL} AS current_quantity,

                ${STOCK_SQL} AS current_stock,

                ${STOCK_SQL} AS stock_quantity,

                ${STOCK_SQL} AS stock_level,

                ${STOCK_STATUS_SQL} AS stock_status

            FROM medicines m

            LEFT JOIN categories c
                ON c.category_id = m.category_id

            LEFT JOIN suppliers s
                ON s.supplier_id = m.supplier_id

            LEFT JOIN medicinelocations l
                ON l.location_id = m.location_id

            WHERE m.medicine_id = $1
        `;

        const result = await pool.query(
            query,
            [medicineId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Medicine not found"
            });
        }

        const medicine = result.rows[0];

        const quantity = Number(
            medicine.current_quantity ??
            medicine.stock_quantity ??
            medicine.current_stock ??
            medicine.stock_level ??
            medicine.quantity ??
            0
        );

        res.json({
            ...medicine,

            quantity,
            current_quantity: quantity,
            current_stock: quantity,
            stock_quantity: quantity,
            stock_level: quantity,

            stock_status: getStockStatus(quantity)
        });
    } catch (error) {
        console.error("Get medicine error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medicine",
            error: error.message
        });
    }
});

/* ============================================================
   CREATE MEDICINE
   ============================================================ */

router.post("/", async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const {
            category_id,
            supplier_id,
            location_id,
            medicine_name,
            generic_name,
            brand_name,
            dosage,
            dosage_form,
            strength,
            barcode,
            unit_price,
            reorder_level,
            quantity,
            batch_number,
            expiry_date,
            requires_prescription,
            status,
            sku,
            manufacturer,
            storage_condition,
            description
        } = req.body;

        if (!medicine_name) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Medicine name is required"
            });
        }

        const initialQuantity =
            Number(quantity) >= 0
                ? Number(quantity)
                : 0;

        /* ----------------------------------------------------
           CREATE MEDICINE
           ---------------------------------------------------- */

        const medicineResult = await client.query(
            `
            INSERT INTO medicines (
                category_id,
                supplier_id,
                location_id,
                medicine_name,
                generic_name,
                brand_name,
                dosage,
                dosage_form,
                strength,
                barcode,
                unit_price,
                reorder_level,
                quantity,
                batch_number,
                expiry_date,
                requires_prescription,
                status,
                sku,
                manufacturer,
                storage_condition,
                description
            )
            VALUES (
                $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
                $11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
            )
            RETURNING *
            `,
            [
                category_id || null,
                supplier_id || null,
                location_id || null,
                medicine_name,
                generic_name || null,
                brand_name || null,
                dosage || null,
                dosage_form || null,
                strength || null,
                barcode || null,
                Number(unit_price) || 0,
                Number(reorder_level) || 0,
                initialQuantity,
                batch_number || null,
                expiry_date || null,
                requires_prescription || false,
                status || "Active",
                sku || null,
                manufacturer || null,
                storage_condition || null,
                description || null
            ]
        );

        const medicine = medicineResult.rows[0];

        /* ----------------------------------------------------
           CREATE BATCH
           ---------------------------------------------------- */

        let batchId = null;

        if (
            batch_number ||
            expiry_date ||
            initialQuantity > 0
        ) {
            const batchResult = await client.query(
                `
                INSERT INTO medicinebatches (
                    medicine_id,
                    batch_number,
                    expiry_date,
                    quantity_received,
                    quantity_remaining,
                    status
                )
                VALUES (
                    $1,
                    $2,
                    $3,
                    $4,
                    $4,
                    CASE
                        WHEN $3 IS NOT NULL
                             AND $3 < CURRENT_DATE
                        THEN 'Expired'
                        ELSE 'Available'
                    END
                )
                RETURNING batch_id
                `,
                [
                    medicine.medicine_id,
                    batch_number || null,
                    expiry_date || null,
                    initialQuantity
                ]
            );

            batchId = batchResult.rows[0].batch_id;
        }

        /* ----------------------------------------------------
           CREATE STOCK RECORD
           ---------------------------------------------------- */

        if (
            initialQuantity > 0 ||
            location_id
        ) {
            await client.query(
                `
                INSERT INTO medicinestock (
                    medicine_id,
                    batch_id,
                    location_id,
                    current_quantity,
                    minimum_quantity,
                    last_stock_update
                )
                VALUES (
                    $1,
                    $2,
                    $3,
                    $4,
                    $5,
                    CURRENT_TIMESTAMP
                )
                `,
                [
                    medicine.medicine_id,
                    batchId,
                    location_id || null,
                    initialQuantity,
                    Number(reorder_level) || 0
                ]
            );
        }

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Medicine created successfully",

            medicine: {
                ...medicine,

                quantity: initialQuantity,
                current_quantity: initialQuantity,
                current_stock: initialQuantity,
                stock_quantity: initialQuantity,
                stock_level: initialQuantity,

                stock_status:
                    getStockStatus(
                        initialQuantity
                    )
            }
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error(
            "Create medicine error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to create medicine",
            error: error.message
        });
    } finally {
        client.release();
    }
});

/* ============================================================
   UPDATE MEDICINE
   ============================================================ */

router.put("/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const medicineId =
            Number(req.params.id);

        if (!Number.isInteger(medicineId)) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Invalid medicine ID"
            });
        }

        const {
            category_id,
            supplier_id,
            location_id,
            medicine_name,
            generic_name,
            brand_name,
            dosage,
            dosage_form,
            strength,
            barcode,
            unit_price,
            reorder_level,
            quantity,
            batch_number,
            expiry_date,
            requires_prescription,
            status,
            sku,
            manufacturer,
            storage_condition,
            description
        } = req.body;

        const updateResult =
            await client.query(
                `
                UPDATE medicines
                SET
                    category_id = $1,
                    supplier_id = $2,
                    location_id = $3,
                    medicine_name = $4,
                    generic_name = $5,
                    brand_name = $6,
                    dosage = $7,
                    dosage_form = $8,
                    strength = $9,
                    barcode = $10,
                    unit_price = $11,
                    reorder_level = $12,
                    quantity = $13,
                    batch_number = $14,
                    expiry_date = $15,
                    requires_prescription = $16,
                    status = $17,
                    sku = $18,
                    manufacturer = $19,
                    storage_condition = $20,
                    description = $21
                WHERE medicine_id = $22
                RETURNING *
                `,
                [
                    category_id || null,
                    supplier_id || null,
                    location_id || null,
                    medicine_name,
                    generic_name || null,
                    brand_name || null,
                    dosage || null,
                    dosage_form || null,
                    strength || null,
                    barcode || null,
                    Number(unit_price) || 0,
                    Number(reorder_level) || 0,
                    Number(quantity) >= 0
                        ? Number(quantity)
                        : 0,
                    batch_number || null,
                    expiry_date || null,
                    requires_prescription || false,
                    status || "Active",
                    sku || null,
                    manufacturer || null,
                    storage_condition || null,
                    description || null,
                    medicineId
                ]
            );

        if (
            updateResult.rows.length === 0
        ) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Medicine not found"
            });
        }

        const medicine =
            updateResult.rows[0];

        /* ----------------------------------------------------
           UPDATE EXISTING STOCK
           ---------------------------------------------------- */

        if (quantity !== undefined) {
            const newQuantity =
                Number(quantity) >= 0
                    ? Number(quantity)
                    : 0;

            const stockResult =
                await client.query(
                    `
                    SELECT
                        stock_id,
                        batch_id,
                        location_id
                    FROM medicinestock
                    WHERE medicine_id = $1
                    ORDER BY stock_id ASC
                    LIMIT 1
                    `,
                    [medicineId]
                );

            if (
                stockResult.rows.length > 0
            ) {
                const stock =
                    stockResult.rows[0];

                await client.query(
                    `
                    UPDATE medicinestock
                    SET
                        current_quantity = $1,
                        minimum_quantity = $2,
                        location_id = COALESCE($3, location_id),
                        last_stock_update = CURRENT_TIMESTAMP
                    WHERE stock_id = $4
                    `,
                    [
                        newQuantity,
                        Number(
                            reorder_level
                        ) || 0,
                        location_id || null,
                        stock.stock_id
                    ]
                );

                if (stock.batch_id) {
                    await client.query(
                        `
                        UPDATE medicinebatches
                        SET
                            quantity_remaining = $1,
                            quantity_received = GREATEST(
                                COALESCE(
                                    quantity_received,
                                    0
                                ),
                                $1
                            ),
                            status = CASE
                                WHEN expiry_date IS NOT NULL
                                     AND expiry_date < CURRENT_DATE
                                THEN 'Expired'
                                ELSE 'Available'
                            END
                        WHERE batch_id = $2
                        `,
                        [
                            newQuantity,
                            stock.batch_id
                        ]
                    );
                }
            } else {
                let batchId = null;

                const batchResult =
                    await client.query(
                        `
                        SELECT batch_id
                        FROM medicinebatches
                        WHERE medicine_id = $1
                        ORDER BY batch_id ASC
                        LIMIT 1
                        `,
                        [medicineId]
                    );

                if (
                    batchResult.rows.length > 0
                ) {
                    batchId =
                        batchResult.rows[0]
                            .batch_id;
                }

                await client.query(
                    `
                    INSERT INTO medicinestock (
                        medicine_id,
                        batch_id,
                        location_id,
                        current_quantity,
                        minimum_quantity,
                        last_stock_update
                    )
                    VALUES (
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        CURRENT_TIMESTAMP
                    )
                    `,
                    [
                        medicineId,
                        batchId,
                        location_id || null,
                        newQuantity,
                        Number(
                            reorder_level
                        ) || 0
                    ]
                );
            }
        }

        /* ----------------------------------------------------
           FINAL STOCK
           ---------------------------------------------------- */

        const finalStockResult =
            await client.query(
                `
                SELECT
                    COALESCE(
                        SUM(
                            COALESCE(
                                current_quantity,
                                0
                            )
                        ),
                        0
                    )::integer AS current_quantity
                FROM medicinestock
                WHERE medicine_id = $1
                `,
                [medicineId]
            );

        const finalQuantity =
            Number(
                finalStockResult.rows[0]
                    ?.current_quantity || 0
            );

        await client.query("COMMIT");

        res.json({
            success: true,
            message:
                "Medicine updated successfully",

            medicine: {
                ...medicine,

                quantity: finalQuantity,
                current_quantity:
                    finalQuantity,
                current_stock:
                    finalQuantity,
                stock_quantity:
                    finalQuantity,
                stock_level:
                    finalQuantity,

                stock_status:
                    getStockStatus(
                        finalQuantity
                    )
            }
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error(
            "Update medicine error:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Failed to update medicine",
            error: error.message
        });
    } finally {
        client.release();
    }
});

/* ============================================================
   DELETE MEDICINE
   ============================================================ */

router.delete("/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const medicineId =
            Number(req.params.id);

        if (!Number.isInteger(medicineId)) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Invalid medicine ID"
            });
        }

        await client.query(
            `
            DELETE FROM medicinestock
            WHERE medicine_id = $1
            `,
            [medicineId]
        );

        await client.query(
            `
            DELETE FROM medicinebatches
            WHERE medicine_id = $1
            `,
            [medicineId]
        );

        const result =
            await client.query(
                `
                DELETE FROM medicines
                WHERE medicine_id = $1
                RETURNING medicine_id
                `,
                [medicineId]
            );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Medicine not found"
            });
        }

        await client.query("COMMIT");

        res.json({
            success: true,
            message:
                "Medicine deleted successfully",
            medicine_id: medicineId
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error(
            "Delete medicine error:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Failed to delete medicine",
            error: error.message
        });
    } finally {
        client.release();
    }
});

export default router;