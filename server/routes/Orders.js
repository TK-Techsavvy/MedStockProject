// ========================================================
// MEDISTOCK - PURCHASE ORDERS ROUTES
// ========================================================

import express from "express";
import { pool } from "../db/connection.js";
import {
    authenticate
} from "../middleware/permissions.js";

import {
    requireProcurementAccess,
    assignProcurementIdentity
} from "../middleware/procurementAccess.js";

const router = express.Router();


// ========================================================
// HELPER FUNCTIONS
// ========================================================

const isPositiveInteger = (value) =>
    Number.isInteger(Number(value)) &&
    Number(value) > 0;


const formatDate = (value) => {
    if (!value) return null;

    if (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return value;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


const getOrderStatus = (order) =>
    String(
        order?.order_status ||
        order?.status ||
        ""
    ).trim();


const getToday = () => {
    const now = new Date();

    const year = now.getFullYear();

    const month = String(
        now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        now.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


// ========================================================
// CHECK EXPECTED DELIVERY
//
// TODAY       = ALLOWED
// FUTURE      = ALLOWED
// BEFORE TODAY = BLOCKED
// ========================================================

const isOrderOverdue = async (
    client,
    expectedDelivery
) => {
    if (!expectedDelivery) {
        return false;
    }

    const deliveryDate =
        formatDate(expectedDelivery);

    if (!deliveryDate) {
        return false;
    }

    const result = await client.query(
        `
        SELECT
            $1::date < CURRENT_DATE AS is_overdue
        `,
        [deliveryDate]
    );

    return result.rows[0]?.is_overdue === true;
};


// ========================================================
// GET ALL PURCHASE ORDERS
// ========================================================

router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT
                po.purchase_order_id,
                po.order_number,
                po.supplier_id,
                s.supplier_name,
                po.order_date,
                po.expected_delivery,
                po.order_status,
                po.total_amount,
                po.ordered_by,

                CONCAT(
                    COALESCE(u.first_name, ''),
                    ' ',
                    COALESCE(u.last_name, '')
                ) AS ordered_by_name,

                COALESCE(
                    (
                        SELECT SUM(poi.quantity)
                        FROM purchaseorderitems poi
                        WHERE poi.purchase_order_id =
                              po.purchase_order_id
                    ),
                    0
                ) AS total_quantity,

                COALESCE(
                    (
                        SELECT SUM(
                            COALESCE(
                                poi.quantity_received,
                                0
                            )
                        )
                        FROM purchaseorderitems poi
                        WHERE poi.purchase_order_id =
                              po.purchase_order_id
                    ),
                    0
                ) AS total_quantity_received

            FROM purchaseorders po

            LEFT JOIN suppliers s
                ON s.supplier_id = po.supplier_id

            LEFT JOIN users u
                ON u.user_id = po.ordered_by

            ORDER BY
                po.order_date DESC,
                po.purchase_order_id DESC
            `
        );

        return res.json(result.rows);

    } catch (error) {
        console.error(
            "Get purchase orders error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to load purchase orders.",
            error: error?.message || "Unknown server error."
        });
    }
});


// ========================================================
// GET SINGLE PURCHASE ORDER
// ========================================================

router.get("/:id", async (req, res) => {
    try {
        const orderId = Number(req.params.id);

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase order ID."
            });
        }

        const orderResult = await pool.query(
            `
            SELECT
                po.purchase_order_id,
                po.order_number,
                po.supplier_id,
                s.supplier_name,
                po.order_date,
                po.expected_delivery,
                po.order_status,
                po.total_amount,
                po.ordered_by,

                CONCAT(
                    COALESCE(u.first_name, ''),
                    ' ',
                    COALESCE(u.last_name, '')
                ) AS ordered_by_name

            FROM purchaseorders po

            LEFT JOIN suppliers s
                ON s.supplier_id = po.supplier_id

            LEFT JOIN users u
                ON u.user_id = po.ordered_by

            WHERE
                po.purchase_order_id = $1
            `,
            [orderId]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Purchase order not found."
            });
        }

        const order = orderResult.rows[0];

        const itemsResult = await pool.query(
            `
            SELECT
                poi.purchase_order_item_id,
                poi.purchase_order_id,
                poi.medicine_id,

                m.medicine_name,
                m.generic_name,
                m.brand_name,
                m.dosage,
                m.dosage_form,
                m.strength,
                m.location_id,
                m.reorder_level,

                poi.quantity,

                COALESCE(
                    poi.quantity_received,
                    0
                ) AS quantity_received,

                poi.unit_price,
                poi.total_price

            FROM purchaseorderitems poi

            INNER JOIN medicines m
                ON m.medicine_id = poi.medicine_id

            WHERE
                poi.purchase_order_id = $1

            ORDER BY
                poi.purchase_order_item_id
            `,
            [orderId]
        );

        const financialResult = await pool.query(
            `
            SELECT
                COALESCE(
                    SUM(
                        poi.quantity *
                        poi.unit_price
                    ),
                    0
                ) AS ordered_value,

                COALESCE(
                    SUM(
                        COALESCE(
                            poi.quantity_received,
                            0
                        ) *
                        poi.unit_price
                    ),
                    0
                ) AS received_value

            FROM purchaseorderitems poi

            WHERE
                poi.purchase_order_id = $1
            `,
            [orderId]
        );

        return res.json({
            success: true,
            order,
            items: itemsResult.rows,
            financial:
                financialResult.rows[0] || {
                    ordered_value: 0,
                    received_value: 0
                }
        });

    } catch (error) {
        console.error(
            "Get purchase order error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to load purchase order.",
            error: error?.message || "Unknown server error."
        });
    }
});


// ========================================================
// CREATE PURCHASE ORDER
// ========================================================

router.post("/", async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            supplier_id,
            expected_delivery,
            ordered_by,
            items
        } = req.body || {};

        if (!isPositiveInteger(supplier_id)) {
            return res.status(400).json({
                success: false,
                message: "A valid supplier is required."
            });
        }

        if (
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "At least one medicine is required."
            });
        }

        const formattedExpectedDelivery =
            formatDate(expected_delivery);

        if (
            expected_delivery &&
            !formattedExpectedDelivery
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Expected Delivery must be a valid date."
            });
        }

        await client.query("BEGIN");

        const today = new Date()
            .toISOString()
            .slice(0, 10)
            .replace(/-/g, "");

        const randomNumber = Math.floor(
            1000 + Math.random() * 9000
        );

        const orderNumber =
            `PO-${today}-${randomNumber}`;

        let totalAmount = 0;

        for (const item of items) {
            const quantity =
                Number(item.quantity);

            const unitPrice =
                Number(
                    item.unit_price ??
                    item.unitPrice ??
                    0
                );

            if (
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {
                throw new Error(
                    "Each order quantity must be a positive whole number."
                );
            }

            if (
                !Number.isFinite(unitPrice) ||
                unitPrice < 0
            ) {
                throw new Error(
                    "Each medicine must have a valid unit price."
                );
            }

            totalAmount +=
                quantity * unitPrice;
        }

        const orderResult = await client.query(
            `
            INSERT INTO purchaseorders (
                order_number,
                supplier_id,
                order_date,
                expected_delivery,
                order_status,
                total_amount,
                ordered_by
            )
            VALUES (
                $1,
                $2,
                CURRENT_TIMESTAMP,
                $3,
                'Pending',
                $4,
                $5
            )
            RETURNING
                purchase_order_id,
                order_number,
                order_date,
                expected_delivery,
                order_status,
                total_amount
            `,
            [
                orderNumber,
                supplier_id,
                formattedExpectedDelivery,
                totalAmount,
                ordered_by || null
            ]
        );

        const order = orderResult.rows[0];

        // IMPORTANT:
        // total_price is GENERATED ALWAYS in PostgreSQL.
        // DO NOT insert total_price here.
        for (const item of items) {
            const medicineId =
                Number(
                    item.medicine_id ??
                    item.medicineId
                );

            const quantity =
                Number(item.quantity);

            const unitPrice =
                Number(
                    item.unit_price ??
                    item.unitPrice ??
                    0
                );

            if (!isPositiveInteger(medicineId)) {
                throw new Error(
                    "One or more medicines are invalid."
                );
            }

            await client.query(
                `
                INSERT INTO purchaseorderitems (
                    purchase_order_id,
                    medicine_id,
                    quantity,
                    quantity_received,
                    unit_price
                )
                VALUES (
                    $1,
                    $2,
                    $3,
                    0,
                    $4
                )
                `,
                [
                    order.purchase_order_id,
                    medicineId,
                    quantity,
                    unitPrice
                ]
            );
        }

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message:
                "Purchase order created successfully.",
            order
        });

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch {}

        console.error(
            "Create purchase order error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error?.message ||
                "Failed to create purchase order.",
            error:
                error?.message ||
                "Unknown server error."
        });

    } finally {
        client.release();
    }
});


// ========================================================
// RECEIVE PURCHASE ORDER
// ========================================================

router.post("/:id/receive", async (req, res) => {
    const client = await pool.connect();

    let transactionStarted = false;

    try {
        const orderId =
            Number(req.params.id);

        const {
            items,
            performed_by
        } = req.body || {};

        console.log(
            "=============================================="
        );

        console.log("RECEIVE ORDER REQUEST");

        console.log("Order ID:", orderId);

        console.log("Request body:", req.body);

        console.log(
            "=============================================="
        );

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid purchase order ID.",
                error:
                    "Invalid purchase order ID."
            });
        }

        if (
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "No items were supplied for receiving.",
                error:
                    "No items were supplied for receiving."
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        // ====================================================
        // LOCK PURCHASE ORDER
        // ====================================================

        const orderResult =
            await client.query(
                `
                SELECT
                    po.purchase_order_id,
                    po.order_number,
                    po.order_status,
                    po.expected_delivery,
                    po.ordered_by,
                    po.supplier_id,
                    po.order_date,
                    po.total_amount

                FROM purchaseorders po

                WHERE
                    po.purchase_order_id = $1

                FOR UPDATE
                `,
                [orderId]
            );

        if (orderResult.rows.length === 0) {
            throw new Error(
                "Purchase order not found."
            );
        }

        const order =
            orderResult.rows[0];

        const orderStatus =
            getOrderStatus(order)
                .toLowerCase();

        const expectedDelivery =
            formatDate(
                order.expected_delivery
            );

        console.log(
            "RECEIVE ORDER DETAILS:",
            {
                order_id:
                    order.purchase_order_id,

                order_number:
                    order.order_number,

                order_status:
                    order.order_status,

                expected_delivery:
                    expectedDelivery
            }
        );

        // ====================================================
        // STATUS VALIDATION
        // ====================================================

        if (orderStatus === "returned") {
            throw new Error(
                "This order has been returned and cannot be received."
            );
        }

        if (
            orderStatus === "received" ||
            orderStatus === "completed"
        ) {
            throw new Error(
                "This order has already been fully received and cannot be processed again."
            );
        }

        if (
            orderStatus !== "pending" &&
            orderStatus !== "partially received"
        ) {
            throw new Error(
                `This order cannot be received because its current status is "${order.order_status}".`
            );
        }

        // ====================================================
        // EXPECTED DELIVERY VALIDATION
        // ====================================================

        if (expectedDelivery) {
            const overdue =
                await isOrderOverdue(
                    client,
                    order.expected_delivery
                );

            console.log(
                "DELIVERY CHECK:",
                {
                    expected_delivery:
                        expectedDelivery,

                    today:
                        getToday(),

                    is_overdue:
                        overdue
                }
            );

            if (overdue) {
                throw new Error(
                    `This order is overdue and cannot be received. Expected Delivery was ${expectedDelivery}.`
                );
            }
        }

        // ====================================================
        // DETERMINE PERFORMED BY
        // ====================================================

        let performedBy =
            performed_by ??
            req.user?.user_id ??
            order.ordered_by ??
            null;

        if (
            performedBy !== null &&
            performedBy !== undefined
        ) {
            performedBy =
                Number(performedBy);

            if (
                !Number.isInteger(performedBy) ||
                performedBy <= 0
            ) {
                performedBy = null;
            }
        }

        if (performedBy !== null) {
            const userResult =
                await client.query(
                    `
                    SELECT user_id
                    FROM users
                    WHERE user_id = $1
                    `,
                    [performedBy]
                );

            if (userResult.rows.length === 0) {
                throw new Error(
                    "The user responsible for receiving this order could not be found."
                );
            }
        }

        // ====================================================
        // GET AND LOCK ORDER ITEMS
        // ====================================================

        const orderItemsResult =
            await client.query(
                `
                SELECT
                    poi.purchase_order_item_id,
                    poi.purchase_order_id,
                    poi.medicine_id,
                    poi.quantity,

                    COALESCE(
                        poi.quantity_received,
                        0
                    ) AS quantity_received,

                    poi.unit_price,
                    poi.total_price,

                    m.medicine_name,
                    m.location_id,
                    m.reorder_level

                FROM purchaseorderitems poi

                INNER JOIN medicines m
                    ON m.medicine_id =
                       poi.medicine_id

                WHERE
                    poi.purchase_order_id = $1

                ORDER BY
                    poi.purchase_order_item_id

                FOR UPDATE OF poi
                `,
                [orderId]
            );

        const orderItems =
            orderItemsResult.rows;

        console.log(
            "ORDER ITEMS FOUND:",
            orderItems.length
        );

        if (orderItems.length === 0) {
            throw new Error(
                "No order items were found for this purchase order."
            );
        }

        const itemMap = new Map();

        for (const item of orderItems) {
            itemMap.set(
                Number(
                    item.purchase_order_item_id
                ),
                item
            );
        }

        // ====================================================
        // VALIDATE REQUESTED ITEMS
        // ====================================================

        const processedItems = [];

        const receivedItemIds = new Set();

        for (const requestedItem of items) {
            const itemId =
                Number(
                    requestedItem
                        ?.purchase_order_item_id
                );

            const receiveQuantity =
                Number(
                    requestedItem
                        ?.quantity_received
                );

            if (
                !Number.isInteger(itemId) ||
                itemId <= 0
            ) {
                throw new Error(
                    "One of the supplied purchase order item IDs is invalid."
                );
            }

            if (receivedItemIds.has(itemId)) {
                throw new Error(
                    "The same purchase order item was supplied more than once."
                );
            }

            receivedItemIds.add(itemId);

            const orderItem =
                itemMap.get(itemId);

            if (!orderItem) {
                throw new Error(
                    `Purchase order item ${itemId} does not belong to purchase order ${orderId}.`
                );
            }

            if (
                !Number.isInteger(
                    receiveQuantity
                ) ||
                receiveQuantity <= 0
            ) {
                throw new Error(
                    `Receiving quantity for ${orderItem.medicine_name} must be a positive whole number.`
                );
            }

            const orderedQuantity =
                Number(
                    orderItem.quantity || 0
                );

            const alreadyReceived =
                Number(
                    orderItem.quantity_received || 0
                );

            const remainingQuantity =
                orderedQuantity -
                alreadyReceived;

            if (remainingQuantity <= 0) {
                throw new Error(
                    `${orderItem.medicine_name} has already been fully received.`
                );
            }

            if (
                receiveQuantity >
                remainingQuantity
            ) {
                throw new Error(
                    `${orderItem.medicine_name}: you are trying to receive ${receiveQuantity}, but only ${remainingQuantity} remains to be received.`
                );
            }

            processedItems.push({
                orderItem,
                receiveQuantity,
                orderedQuantity,
                alreadyReceived
            });
        }

        // ====================================================
        // RECEIVE STOCK
        // ====================================================

        const receivedStockItems = [];

        for (const processed of processedItems) {
            const {
                orderItem,
                receiveQuantity,
                alreadyReceived
            } = processed;

            console.log(
                "PROCESSING MEDICINE:",
                {
                    medicine_id:
                        orderItem.medicine_id,

                    medicine_name:
                        orderItem.medicine_name,

                    receiving:
                        receiveQuantity,

                    previous_received:
                        alreadyReceived
                }
            );

            // ==================================================
            // UPDATE PURCHASE ORDER ITEM
            // ==================================================

            const purchaseItemResult =
                await client.query(
                    `
                    UPDATE purchaseorderitems

                    SET
                        quantity_received =
                            COALESCE(
                                quantity_received,
                                0
                            ) + $1

                    WHERE
                        purchase_order_item_id = $2

                    RETURNING
                        purchase_order_item_id,
                        quantity_received
                    `,
                    [
                        receiveQuantity,
                        orderItem
                            .purchase_order_item_id
                    ]
                );

            console.log(
                "PURCHASE ORDER ITEM UPDATED:",
                purchaseItemResult.rows[0]
            );

            // ==================================================
            // FIND EXISTING STOCK
            // ==================================================

            const stockResult =
                await client.query(
                    `
                    SELECT
                        stock_id,
                        medicine_id,
                        batch_id,
                        location_id,
                        current_quantity,
                        minimum_quantity

                    FROM medicinestock

                    WHERE
                        medicine_id = $1

                    AND (
                        location_id = $2

                        OR (
                            location_id IS NULL
                            AND $2 IS NULL
                        )
                    )

                    ORDER BY
                        stock_id ASC

                    LIMIT 1

                    FOR UPDATE
                    `,
                    [
                        orderItem.medicine_id,
                        orderItem.location_id
                    ]
                );

            let stockId = null;

            let batchId = null;

            if (stockResult.rows.length > 0) {
                batchId =
                    stockResult.rows[0].batch_id ||
                    null;
            }

            // ==================================================
            // FIND EARLIEST BATCH IF NECESSARY
            // ==================================================

            if (!batchId) {
                const batchResult =
                    await client.query(
                        `
                        SELECT
                            batch_id,
                            batch_number,
                            expiry_date,
                            quantity_remaining,
                            quantity_received,
                            purchase_price,
                            status

                        FROM medicinebatches

                        WHERE
                            medicine_id = $1

                        ORDER BY
                            CASE
                                WHEN expiry_date IS NULL
                                THEN 1
                                ELSE 0
                            END,

                            expiry_date ASC,
                            batch_id ASC

                        LIMIT 1

                        FOR UPDATE
                        `,
                        [orderItem.medicine_id]
                    );

                if (batchResult.rows.length > 0) {
                    batchId =
                        batchResult.rows[0].batch_id;
                }
            }

            // ==================================================
            // UPDATE EXISTING STOCK
            // ==================================================

            if (stockResult.rows.length > 0) {
                const stock =
                    stockResult.rows[0];

                stockId =
                    stock.stock_id;

                const stockUpdateResult =
                    await client.query(
                        `
                        UPDATE medicinestock

                        SET
                            current_quantity =
                                COALESCE(
                                    current_quantity,
                                    0
                                ) + $1,

                            minimum_quantity =
                                COALESCE(
                                    minimum_quantity,
                                    $2
                                ),

                            last_stock_update =
                                CURRENT_TIMESTAMP

                        WHERE
                            stock_id = $3

                        RETURNING
                            stock_id,
                            medicine_id,
                            current_quantity,
                            last_stock_update
                        `,
                        [
                            receiveQuantity,

                            Number(
                                orderItem.reorder_level ||
                                0
                            ),

                            stockId
                        ]
                    );

                if (
                    !stockUpdateResult.rows[0]
                ) {
                    throw new Error(
                        `${orderItem.medicine_name}: stock could not be updated.`
                    );
                }

                console.log(
                    "STOCK AFTER UPDATE:",
                    stockUpdateResult.rows[0]
                );

            } else {
                // ==================================================
                // CREATE STOCK RECORD
                // ==================================================

                const newStockResult =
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
                        RETURNING
                            stock_id,
                            medicine_id,
                            current_quantity
                        `,
                        [
                            orderItem.medicine_id,
                            batchId,
                            orderItem.location_id,
                            receiveQuantity,
                            Number(
                                orderItem.reorder_level ||
                                0
                            )
                        ]
                    );

                stockId =
                    newStockResult.rows[0]
                        ?.stock_id;

                console.log(
                    "NEW STOCK CREATED:",
                    newStockResult.rows[0]
                );
            }

            // ==================================================
            // UPDATE BATCH
            // ==================================================

            if (batchId) {
                const batchUpdateResult =
                    await client.query(
                        `
                        UPDATE medicinebatches

                        SET
                            quantity_remaining =
                                COALESCE(
                                    quantity_remaining,
                                    0
                                ) + $1,

                            quantity_received =
                                COALESCE(
                                    quantity_received,
                                    0
                                ) + $1,

                            status =
                                CASE
                                    WHEN
                                        expiry_date IS NOT NULL
                                        AND expiry_date < CURRENT_DATE
                                    THEN 'Expired'

                                    ELSE 'Available'
                                END

                        WHERE
                            batch_id = $2

                        RETURNING
                            batch_id,
                            quantity_remaining,
                            quantity_received,
                            status
                        `,
                        [
                            receiveQuantity,
                            batchId
                        ]
                    );

                console.log(
                    "BATCH AFTER UPDATE:",
                    batchUpdateResult.rows[0]
                );
            }

            receivedStockItems.push({
                medicine_id:
                    orderItem.medicine_id,

                batch_id:
                    batchId,

                quantity:
                    receiveQuantity,

                unit_cost:
                    Number(
                        orderItem.unit_price || 0
                    )
            });
        }

        // ====================================================
        // DETERMINE NEW ORDER STATUS
        // ====================================================

        const refreshedItemsResult =
            await client.query(
                `
                SELECT
                    quantity,

                    COALESCE(
                        quantity_received,
                        0
                    ) AS quantity_received

                FROM purchaseorderitems

                WHERE
                    purchase_order_id = $1
                `,
                [orderId]
            );

        let allReceived = true;

        for (
            const item
            of refreshedItemsResult.rows
        ) {
            const ordered =
                Number(
                    item.quantity || 0
                );

            const received =
                Number(
                    item.quantity_received || 0
                );

            if (received < ordered) {
                allReceived = false;
                break;
            }
        }

        const newOrderStatus =
            allReceived
                ? "Received"
                : "Partially Received";

        // ====================================================
        // UPDATE ORDER STATUS
        //
        // IMPORTANT:
        // Explicit varchar cast prevents:
        // 42P08 inconsistent types deduced for parameter $1
        // ====================================================

        await client.query(
            `
            UPDATE purchaseorders

            SET
                order_status = $1::varchar,

                actual_delivery_date =
                    CASE
                        WHEN $1::varchar = 'Received'
                        THEN CURRENT_DATE
                        ELSE actual_delivery_date
                    END

            WHERE
                purchase_order_id = $2
            `,
            [
                newOrderStatus,
                orderId
            ]
        );

        // ====================================================
        // CREATE STOCK-IN TRANSACTION
        // ====================================================

        const transactionNumber =
            `STOCK-IN-${new Date()
                .toISOString()
                .replace(/\D/g, "")
                .slice(0, 14)}-${Math.floor(
                    1000 +
                    Math.random() * 9000
                )}`;

        const transactionResult =
            await client.query(
                `
                INSERT INTO transactions (
                    transaction_number,
                    transaction_type,
                    transaction_date,
                    performed_by,
                    remarks,
                    status
                )
                VALUES (
                    $1,
                    'Stock In',
                    CURRENT_TIMESTAMP,
                    $2,
                    $3,
                    'Completed'
                )
                RETURNING
                    transaction_id
                `,
                [
                    transactionNumber,

                    performedBy,

                    `Stock received for purchase order ${order.order_number}`
                ]
            );

        const transactionId =
            transactionResult.rows[0]
                ?.transaction_id;

        // ====================================================
        // CREATE TRANSACTION ITEMS
        // ====================================================

        if (transactionId) {
            for (
                const item
                of receivedStockItems
            ) {
                await client.query(
                    `
                    INSERT INTO transactionitems (
                        transaction_id,
                        medicine_id,
                        batch_id,
                        quantity,
                        unit_cost,
                        expiry_date,
                        notes
                    )
                    SELECT
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        mb.expiry_date,
                        $6

                    FROM (
                        SELECT 1
                    ) AS dummy

                    LEFT JOIN medicinebatches mb
                        ON mb.batch_id = $3
                    `,
                    [
                        transactionId,
                        item.medicine_id,
                        item.batch_id,
                        item.quantity,
                        item.unit_cost,
                        `Received from purchase order ${order.order_number}`
                    ]
                );
            }
        }

        // ====================================================
        // VERIFY STOCK
        // ====================================================

        for (
            const item
            of receivedStockItems
        ) {
            const verifyResult =
                await client.query(
                    `
                    SELECT
                        COALESCE(
                            SUM(current_quantity),
                            0
                        ) AS current_quantity

                    FROM medicinestock

                    WHERE
                        medicine_id = $1
                    `,
                    [item.medicine_id]
                );

            console.log(
                "FINAL STOCK CHECK:",
                {
                    medicine_id:
                        item.medicine_id,

                    current_quantity:
                        verifyResult.rows[0]
                            ?.current_quantity
                }
            );
        }

        // ====================================================
        // COMMIT
        // ====================================================

        await client.query("COMMIT");
        transactionStarted = false;

        console.log(
            "=============================================="
        );

        console.log(
            "ORDER RECEIVED SUCCESSFULLY"
        );

        console.log({
            orderId,
            orderNumber:
                order.order_number,

            expectedDelivery,

            newOrderStatus,

            performedBy,

            receivedStockItems
        });

        console.log(
            "=============================================="
        );

        return res.status(200).json({
            success: true,

            message:
                newOrderStatus === "Received"
                    ? "Purchase order received successfully."
                    : "Purchase order partially received successfully.",

            purchase_order_id:
                orderId,

            order_number:
                order.order_number,

            expected_delivery:
                expectedDelivery,

            order_status:
                newOrderStatus,

            transaction_id:
                transactionId || null
        });

    } catch (error) {
        if (transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error(
                    "Rollback error:",
                    rollbackError
                );
            }
        }

        console.error(
            "=============================================="
        );

        console.error(
            "RECEIVE ORDER FAILED"
        );

        console.error(
            "Order ID:",
            req.params.id
        );

        console.error(
            "Error:",
            error
        );

        console.error(
            "Message:",
            error?.message
        );

        console.error(
            "=============================================="
        );

        return res.status(400).json({
            success: false,

            message:
                error?.message ||
                "Failed to receive purchase order.",

            error:
                error?.message ||
                "Failed to receive purchase order."
        });

    } finally {
        client.release();
    }
});


// ========================================================
// RETURN PURCHASE ORDER
// ========================================================

router.post("/:id/return", async (req, res) => {
    const client = await pool.connect();

    try {
        const orderId =
            Number(req.params.id);

        const {
            return_type,
            reason,
            performed_by,
            items
        } = req.body || {};

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid purchase order ID."
            });
        }

        if (
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "At least one item must be selected for return."
            });
        }

        await client.query("BEGIN");

        const orderResult =
            await client.query(
                `
                SELECT
                    purchase_order_id,
                    order_number,
                    order_status,
                    ordered_by,
                    expected_delivery

                FROM purchaseorders

                WHERE
                    purchase_order_id = $1

                FOR UPDATE
                `,
                [orderId]
            );

        if (orderResult.rows.length === 0) {
            throw new Error(
                "Purchase order not found."
            );
        }

        const order =
            orderResult.rows[0];

        const status =
            getOrderStatus(order)
                .toLowerCase();

        if (status === "returned") {
            throw new Error(
                "This order has already been returned."
            );
        }

        if (
            status !== "received" &&
            status !== "partially received"
        ) {
            throw new Error(
                "Only received or partially received orders can be returned."
            );
        }

        let performedBy =
            performed_by ??
            req.user?.user_id ??
            order.ordered_by ??
            null;

        if (performedBy !== null) {
            performedBy =
                Number(performedBy);

            if (
                !Number.isInteger(performedBy) ||
                performedBy <= 0
            ) {
                performedBy = null;
            }
        }

        for (const returnItem of items) {
            const itemId =
                Number(
                    returnItem
                        ?.purchase_order_item_id
                );

            const returnQuantity =
                Number(
                    returnItem?.quantity
                );

            if (
                !Number.isInteger(itemId) ||
                itemId <= 0
            ) {
                throw new Error(
                    "Invalid purchase order item ID."
                );
            }

            if (
                !Number.isInteger(returnQuantity) ||
                returnQuantity <= 0
            ) {
                throw new Error(
                    "Return quantity must be a positive whole number."
                );
            }

            const itemResult =
                await client.query(
                    `
                    SELECT
                        poi.purchase_order_item_id,
                        poi.medicine_id,
                        poi.quantity,

                        COALESCE(
                            poi.quantity_received,
                            0
                        ) AS quantity_received,

                        m.medicine_name,
                        m.location_id

                    FROM purchaseorderitems poi

                    INNER JOIN medicines m
                        ON m.medicine_id =
                           poi.medicine_id

                    WHERE
                        poi.purchase_order_item_id = $1

                    AND
                        poi.purchase_order_id = $2

                    FOR UPDATE OF poi
                    `,
                    [
                        itemId,
                        orderId
                    ]
                );

            if (itemResult.rows.length === 0) {
                throw new Error(
                    `Purchase order item ${itemId} was not found.`
                );
            }

            const item =
                itemResult.rows[0];

            const receivedQuantity =
                Number(
                    item.quantity_received || 0
                );

            if (
                returnQuantity >
                receivedQuantity
            ) {
                throw new Error(
                    `${item.medicine_name}: return quantity cannot exceed the quantity received.`
                );
            }

            // ==================================================
            // FIND STOCK
            // ==================================================

            const stockResult =
                await client.query(
                    `
                    SELECT
                        stock_id,
                        current_quantity,
                        batch_id

                    FROM medicinestock

                    WHERE
                        medicine_id = $1

                    AND (
                        location_id = $2

                        OR (
                            location_id IS NULL
                            AND $2 IS NULL
                        )
                    )

                    ORDER BY
                        stock_id ASC

                    LIMIT 1

                    FOR UPDATE
                    `,
                    [
                        item.medicine_id,
                        item.location_id
                    ]
                );

            if (stockResult.rows.length === 0) {
                throw new Error(
                    `${item.medicine_name}: no stock record was found.`
                );
            }

            const stock =
                stockResult.rows[0];

            const currentStock =
                Number(
                    stock.current_quantity || 0
                );

            if (
                returnQuantity >
                currentStock
            ) {
                throw new Error(
                    `${item.medicine_name}: return quantity exceeds the current stock.`
                );
            }

            // ==================================================
            // UPDATE STOCK
            // ==================================================

            const stockReturnResult =
                await client.query(
                    `
                    UPDATE medicinestock

                    SET
                        current_quantity =
                            GREATEST(
                                0,
                                COALESCE(
                                    current_quantity,
                                    0
                                ) - $1
                            ),

                        last_stock_update =
                            CURRENT_TIMESTAMP

                    WHERE
                        stock_id = $2

                    RETURNING
                        stock_id,
                        current_quantity
                    `,
                    [
                        returnQuantity,
                        stock.stock_id
                    ]
                );

            const newStock =
                Number(
                    stockReturnResult.rows[0]
                        ?.current_quantity || 0
                );

            // ==================================================
            // UPDATE BATCH
            // ==================================================

            if (stock.batch_id) {
                await client.query(
                    `
                    UPDATE medicinebatches

                    SET
                        quantity_remaining =
                            GREATEST(
                                0,
                                COALESCE(
                                    quantity_remaining,
                                    0
                                ) - $1
                            )

                    WHERE
                        batch_id = $2
                    `,
                    [
                        returnQuantity,
                        stock.batch_id
                    ]
                );
            }

            // ==================================================
            // UPDATE PURCHASE ORDER ITEM
            // ==================================================

            const newReceived =
                Math.max(
                    0,
                    receivedQuantity -
                    returnQuantity
                );

            await client.query(
                `
                UPDATE purchaseorderitems

                SET
                    quantity_received = $1

                WHERE
                    purchase_order_item_id = $2
                `,
                [
                    newReceived,
                    itemId
                ]
            );

            // ==================================================
            // INVENTORY ADJUSTMENT
            // ==================================================

            await client.query(
                `
                INSERT INTO inventoryadjustments (
                    stock_id,
                    adjusted_by,
                    adjustment_type,
                    quantity_before,
                    quantity_adjusted,
                    quantity_after,
                    adjustment_reason
                )
                VALUES (
                    $1,
                    $2,
                    'Return',
                    $3,
                    $4,
                    $5,
                    $6
                )
                `,
                [
                    stock.stock_id,
                    performedBy,
                    currentStock,
                    -returnQuantity,
                    newStock,
                    reason ||
                    return_type ||
                    "Purchase order return"
                ]
            );
        }

        // ====================================================
        // DETERMINE NEW ORDER STATUS
        // ====================================================

        const remainingResult =
            await client.query(
                `
                SELECT
                    quantity,

                    COALESCE(
                        quantity_received,
                        0
                    ) AS quantity_received

                FROM purchaseorderitems

                WHERE
                    purchase_order_id = $1
                `,
                [orderId]
            );

        let totalOrdered = 0;
        let totalReceived = 0;

        for (
            const item
            of remainingResult.rows
        ) {
            totalOrdered +=
                Number(item.quantity || 0);

            totalReceived +=
                Number(
                    item.quantity_received || 0
                );
        }

        let newStatus = "Returned";

        if (
            String(return_type || "")
                .trim()
                .toLowerCase() === "return"
        ) {
            newStatus = "Returned";

        } else if (
            totalReceived === 0
        ) {
            newStatus = "Returned";

        } else if (
            totalReceived < totalOrdered
        ) {
            newStatus =
                "Partially Received";

        } else {
            newStatus = "Received";
        }

        // Explicit cast prevents parameter
        // type ambiguity.

        await client.query(
            `
            UPDATE purchaseorders

            SET
                order_status = $1::varchar

            WHERE
                purchase_order_id = $2
            `,
            [
                newStatus,
                orderId
            ]
        );

        await client.query("COMMIT");

        return res.status(200).json({
            success: true,

            message:
                "Purchase order return processed successfully.",

            purchase_order_id:
                orderId,

            order_number:
                order.order_number,

            expected_delivery:
                formatDate(
                    order.expected_delivery
                ),

            order_status:
                newStatus
        });

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error(
                "Rollback error:",
                rollbackError
            );
        }

        console.error(
            "Return order error:",
            error
        );

        return res.status(400).json({
            success: false,

            message:
                error?.message ||
                "Failed to process purchase order return.",

            error:
                error?.message ||
                "Failed to process purchase order return."
        });

    } finally {
        client.release();
    }
});


// ========================================================
// UPDATE PURCHASE ORDER
// ========================================================

router.put("/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        const orderId =
            Number(req.params.id);

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid purchase order ID."
            });
        }

        const {
            supplier_id,
            expected_delivery,
            order_status,
            items
        } = req.body || {};

        const formattedExpectedDelivery =
            expected_delivery === undefined
                ? undefined
                : formatDate(expected_delivery);

        if (
            expected_delivery !== undefined &&
            expected_delivery !== null &&
            !formattedExpectedDelivery
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Expected Delivery must be a valid date."
            });
        }

        await client.query("BEGIN");

        const existingResult =
            await client.query(
                `
                SELECT
                    purchase_order_id,
                    order_status,
                    expected_delivery

                FROM purchaseorders

                WHERE
                    purchase_order_id = $1

                FOR UPDATE
                `,
                [orderId]
            );

        if (existingResult.rows.length === 0) {
            throw new Error(
                "Purchase order not found."
            );
        }

        const existingOrder =
            existingResult.rows[0];

        const currentStatus =
            String(
                existingOrder.order_status ||
                ""
            )
                .trim()
                .toLowerCase();

        if (
            currentStatus === "received" ||
            currentStatus === "completed" ||
            currentStatus === "returned"
        ) {
            throw new Error(
                "This purchase order can no longer be edited."
            );
        }

        // ====================================================
        // UPDATE SUPPLIER / EXPECTED DELIVERY
        // ====================================================

        if (
            supplier_id !== undefined ||
            expected_delivery !== undefined
        ) {
            await client.query(
                `
                UPDATE purchaseorders

                SET
                    supplier_id =
                        COALESCE(
                            $1,
                            supplier_id
                        ),

                    expected_delivery =
                        CASE
                            WHEN $2::date IS NOT NULL
                            THEN $2::date
                            ELSE expected_delivery
                        END

                WHERE
                    purchase_order_id = $3
                `,
                [
                    supplier_id ?? null,

                    expected_delivery === undefined
                        ? null
                        : formattedExpectedDelivery,

                    orderId
                ]
            );
        }

        // ====================================================
        // UPDATE STATUS
        // ====================================================

        if (order_status) {
            const allowedStatuses = [
                "Pending",
                "Partially Received",
                "Received",
                "Returned",
                "Completed"
            ];

            if (
                !allowedStatuses.includes(
                    order_status
                )
            ) {
                throw new Error(
                    "Invalid purchase order status."
                );
            }

            if (
                order_status === "Received"
            ) {
                throw new Error(
                    "An order must be received through the receiving process."
                );
            }

            await client.query(
                `
                UPDATE purchaseorders

                SET
                    order_status =
                        $1::varchar

                WHERE
                    purchase_order_id = $2
                `,
                [
                    order_status,
                    orderId
                ]
            );
        }

        // ====================================================
        // UPDATE ITEMS
        // ====================================================

        if (Array.isArray(items)) {
            for (const item of items) {
                const itemId =
                    Number(
                        item.purchase_order_item_id ??
                        item.item_id
                    );

                const quantity =
                    Number(item.quantity);

                const unitPrice =
                    Number(
                        item.unit_price ??
                        item.unitPrice ??
                        0
                    );

                if (!isPositiveInteger(itemId)) {
                    throw new Error(
                        "Invalid purchase order item ID."
                    );
                }

                if (
                    !Number.isInteger(quantity) ||
                    quantity <= 0
                ) {
                    throw new Error(
                        "Order quantity must be a positive whole number."
                    );
                }

                if (
                    !Number.isFinite(unitPrice) ||
                    unitPrice < 0
                ) {
                    throw new Error(
                        "Unit price must be a valid number."
                    );
                }

                const itemResult =
                    await client.query(
                        `
                        SELECT
                            quantity_received

                        FROM purchaseorderitems

                        WHERE
                            purchase_order_item_id = $1

                        AND
                            purchase_order_id = $2

                        FOR UPDATE
                        `,
                        [
                            itemId,
                            orderId
                        ]
                    );

                if (itemResult.rows.length === 0) {
                    throw new Error(
                        `Purchase order item ${itemId} was not found.`
                    );
                }

                const received =
                    Number(
                        itemResult.rows[0]
                            .quantity_received || 0
                    );

                if (quantity < received) {
                    throw new Error(
                        "Order quantity cannot be reduced below the quantity already received."
                    );
                }

                // IMPORTANT:
                // total_price is GENERATED ALWAYS.
                // Do NOT update it.
                await client.query(
                    `
                    UPDATE purchaseorderitems

                    SET
                        quantity = $1,
                        unit_price = $2

                    WHERE
                        purchase_order_item_id = $3

                    AND
                        purchase_order_id = $4
                    `,
                    [
                        quantity,
                        unitPrice,
                        itemId,
                        orderId
                    ]
                );
            }

            // ==================================================
            // RECALCULATE PURCHASE ORDER TOTAL
            // ==================================================

            const totalResult =
                await client.query(
                    `
                    SELECT
                        COALESCE(
                            SUM(
                                quantity *
                                unit_price
                            ),
                            0
                        ) AS total_amount

                    FROM purchaseorderitems

                    WHERE
                        purchase_order_id = $1
                    `,
                    [orderId]
                );

            await client.query(
                `
                UPDATE purchaseorders

                SET
                    total_amount = $1

                WHERE
                    purchase_order_id = $2
                `,
                [
                    totalResult.rows[0]
                        .total_amount,

                    orderId
                ]
            );
        }

        await client.query("COMMIT");

        return res.json({
            success: true,
            message:
                "Purchase order updated successfully."
        });

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error(
                "Rollback error:",
                rollbackError
            );
        }

        console.error(
            "Update purchase order error:",
            error
        );

        return res.status(400).json({
            success: false,

            message:
                error?.message ||
                "Failed to update purchase order.",

            error:
                error?.message ||
                "Failed to update purchase order."
        });

    } finally {
        client.release();
    }
});


// ========================================================
// DELETE PURCHASE ORDER
// ========================================================

router.delete("/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        const orderId =
            Number(req.params.id);

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid purchase order ID."
            });
        }

        await client.query("BEGIN");

        const orderResult =
            await client.query(
                `
                SELECT
                    purchase_order_id,
                    order_status

                FROM purchaseorders

                WHERE
                    purchase_order_id = $1

                FOR UPDATE
                `,
                [orderId]
            );

        if (orderResult.rows.length === 0) {
            throw new Error(
                "Purchase order not found."
            );
        }

        const order =
            orderResult.rows[0];

        const status =
            String(
                order.order_status || ""
            )
                .trim()
                .toLowerCase();

        if (status !== "pending") {
            throw new Error(
                "Only Pending purchase orders can be deleted."
            );
        }

        await client.query(
            `
            DELETE FROM purchaseorderitems

            WHERE
                purchase_order_id = $1
            `,
            [orderId]
        );

        await client.query(
            `
            DELETE FROM purchaseorders

            WHERE
                purchase_order_id = $1
            `,
            [orderId]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message:
                "Purchase order deleted successfully."
        });

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error(
                "Rollback error:",
                rollbackError
            );
        }

        console.error(
            "Delete purchase order error:",
            error
        );

        return res.status(400).json({
            success: false,

            message:
                error?.message ||
                "Failed to delete purchase order.",

            error:
                error?.message ||
                "Failed to delete purchase order."
        });

    } finally {
        client.release();
    }
});


// ========================================================
// EXPORT ROUTER
// ========================================================

export default router;