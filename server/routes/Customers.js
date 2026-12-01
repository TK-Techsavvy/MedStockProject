import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { pool } from "../db/connection.js";

const router = express.Router();


// ============================================================
// CUSTOMER AUTHENTICATION
//
// Customer role:
// role_id = 6
// role_name = Customer
// ============================================================

const authenticateCustomer = async (req, res, next) => {

    try {

        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {

            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });

        }

        const token =
            authorization.substring(7);

        if (!process.env.JWT_SECRET) {

            return res.status(500).json({
                success: false,
                message: "Server authentication configuration is missing."
            });

        }

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );

        const userId =
            Number(
                decoded.userId ??
                decoded.user_id ??
                decoded.id
            );

        if (
            !Number.isInteger(userId) ||
            userId <= 0
        ) {

            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });

        }

        const result =
            await pool.query(
                `
                SELECT
                    u.user_id,
                    u.first_name,
                    u.last_name,
                    u.email,
                    u.status,
                    u.phone,
                    u.department,
                    u.role_id,
                    r.role_name

                FROM public.users u

                INNER JOIN public.roles r
                    ON r.role_id = u.role_id

                WHERE
                    u.user_id = $1

                    AND

                    u.role_id = 6

                LIMIT 1
                `,
                [userId]
            );

        if (result.rows.length === 0) {

            return res.status(403).json({
                success: false,
                message: "Customer access denied."
            });

        }

        const customer =
            result.rows[0];

        if (
            String(customer.status || "").toLowerCase() !==
            "active"
        ) {

            return res.status(403).json({
                success: false,
                message: "Your account is not active."
            });

        }

        req.customer = customer;

        next();

    } catch (error) {

        console.error(
            "CUSTOMER AUTHENTICATION ERROR:",
            error
        );

        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });

    }

};


// ============================================================
// ADMINISTRATOR AUTHENTICATION
// ============================================================

const authenticateAdministrator = async (req, res, next) => {

    try {

        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {

            return res.status(401).json({
                success: false,
                message:
                    "Administrator authentication token is required."
            });

        }

        const token =
            authorization.substring(7);

        if (!process.env.JWT_SECRET) {

            return res.status(500).json({
                success: false,
                message:
                    "Server authentication configuration is missing."
            });

        }

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );

        const userId =
            Number(
                decoded.userId ??
                decoded.user_id ??
                decoded.id
            );

        if (
            !Number.isInteger(userId) ||
            userId <= 0
        ) {

            return res.status(401).json({
                success: false,
                message:
                    "Invalid administrator authentication token."
            });

        }

        const result =
            await pool.query(
                `
                SELECT
                    u.user_id,
                    u.first_name,
                    u.last_name,
                    u.email,
                    u.status,
                    u.phone,
                    u.department,
                    u.role_id,
                    r.role_name

                FROM public.users u

                INNER JOIN public.roles r
                    ON r.role_id = u.role_id

                WHERE
                    u.user_id = $1

                LIMIT 1
                `,
                [userId]
            );

        if (result.rows.length === 0) {

            return res.status(401).json({
                success: false,
                message:
                    "Administrator account was not found."
            });

        }

        const administrator =
            result.rows[0];

        if (
            String(
                administrator.status || ""
            ).toLowerCase() !==
            "active"
        ) {

            return res.status(403).json({
                success: false,
                message:
                    "Administrator account is not active."
            });

        }

        const role =
            String(
                administrator.role_name || ""
            )
                .trim()
                .toLowerCase();

        if (role !== "administrator") {

            return res.status(403).json({
                success: false,
                message:
                    "Administrator access is required."
            });

        }

        req.administrator =
            administrator;

        next();

    } catch (error) {

        console.error(
            "ADMINISTRATOR AUTHENTICATION ERROR:",
            error
        );

        return res.status(401).json({
            success: false,
            message:
                "Invalid or expired administrator authentication token."
        });

    }

};


// ============================================================
// HELPERS
// ============================================================

const isPositiveInteger = (value) => {

    const number =
        Number(value);

    return (
        Number.isInteger(number) &&
        number > 0
    );

};


const money = (value) => {

    return Number(
        Number(value || 0).toFixed(2)
    );

};


const createSaleNumber = () => {

    const random =
        crypto.randomInt(
            100000,
            999999
        );

    const date =
        new Date()
            .toISOString()
            .slice(0, 10)
            .replace(/-/g, "");

    return `SALE-${date}-${random}`;

};


const parsePaymentMethod = (remarks) => {

    const match =
        String(
            remarks || ""
        ).match(
            /Payment method:\s*([^\.]+)/i
        );

    return (
        match?.[1]?.trim() ||
        "Unknown"
    );

};


const parseMoneyFromRemarks = (
    remarks,
    label,
    fallback = 0
) => {

    const pattern =
        new RegExp(
            `${label}\\s*:\\s*R?([0-9]+(?:\\.[0-9]{1,2})?)`,
            "i"
        );

    const match =
        String(
            remarks || ""
        ).match(pattern);

    return match
        ? money(match[1])
        : money(fallback);

};


// ============================================================
// CUSTOMER WALLET TABLES
// ============================================================

const ensureWalletTables = async () => {

    await pool.query(
        `
        CREATE TABLE IF NOT EXISTS
            public.customer_wallets
        (
            wallet_id
                INTEGER
                GENERATED BY DEFAULT AS IDENTITY
                PRIMARY KEY,

            user_id
                INTEGER NOT NULL UNIQUE,

            balance
                NUMERIC(12,2)
                NOT NULL DEFAULT 0,

            currency
                VARCHAR(10)
                NOT NULL DEFAULT 'ZAR',

            created_at
                TIMESTAMP
                DEFAULT CURRENT_TIMESTAMP,

            updated_at
                TIMESTAMP
                DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT
                fk_customer_wallet_user
            FOREIGN KEY
                (user_id)
            REFERENCES
                public.users(user_id)
            ON DELETE CASCADE,

            CONSTRAINT
                chk_customer_wallet_balance
            CHECK
                (balance >= 0)
        )
        `
    );


    await pool.query(
        `
        CREATE TABLE IF NOT EXISTS
            public.customer_wallet_transactions
        (
            wallet_transaction_id
                INTEGER
                GENERATED BY DEFAULT AS IDENTITY
                PRIMARY KEY,

            wallet_id
                INTEGER NOT NULL,

            transaction_type
                VARCHAR(20)
                NOT NULL,

            amount
                NUMERIC(12,2)
                NOT NULL,

            balance_after
                NUMERIC(12,2)
                NOT NULL,

            reference_transaction_id
                INTEGER,

            description
                TEXT,

            created_at
                TIMESTAMP
                DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT
                fk_wallet_transaction_wallet
            FOREIGN KEY
                (wallet_id)
            REFERENCES
                public.customer_wallets(wallet_id)
            ON DELETE CASCADE,

            CONSTRAINT
                fk_wallet_transaction_reference
            FOREIGN KEY
                (reference_transaction_id)
            REFERENCES
                public.transactions(transaction_id)
            ON DELETE SET NULL
        )
        `
    );

};


// ============================================================
// ADMIN CUSTOMER LIST
//
// GET /api/customer
//
// ONLY role_id = 6
// ============================================================

router.get(
    "/",
    authenticateAdministrator,
    async (req, res) => {

        try {

            const search =
                String(
                    req.query.search || ""
                ).trim();

            let status =
                String(
                    req.query.status || ""
                ).trim();

            if (
                status.toLowerCase() ===
                "all"
            ) {

                status = "";

            }


            const result =
                await pool.query(
                    `
                    SELECT

                        u.user_id,

                        u.first_name,

                        u.last_name,

                        CONCAT_WS(
                            ' ',
                            u.first_name,
                            u.last_name
                        )
                        AS customer_name,

                        u.email,

                        u.phone,

                        u.status,

                        u.created_at,

                        u.last_login,

                        COUNT(
                            DISTINCT t.transaction_id
                        )::INTEGER
                        AS purchase_count,

                        COALESCE(
                            SUM(
                                ti.quantity *
                                ti.unit_cost
                            ),
                            0
                        )::NUMERIC(12,2)
                        AS total_spent,

                        MAX(
                            t.transaction_date
                        )
                        AS last_purchase_date,

                        COALESCE(
                            SUM(
                                ti.quantity
                            ),
                            0
                        )::INTEGER
                        AS total_items_purchased

                    FROM public.users u

                    LEFT JOIN public.transactions t
                        ON t.performed_by =
                           u.user_id

                        AND

                           t.transaction_type IN
                           (
                               'Stock Out - Sales',
                               'Dispensed'
                           )

                        AND

                           LOWER(
                               COALESCE(
                                   t.department,
                                   ''
                               )
                           ) =
                           'customer'

                    LEFT JOIN public.transactionitems ti
                        ON ti.transaction_id =
                           t.transaction_id

                    WHERE

                        u.role_id = 6

                        AND

                        (
                            $1 = ''

                            OR

                            CONCAT_WS(
                                ' ',
                                u.first_name,
                                u.last_name
                            )
                            ILIKE
                            '%' || $1 || '%'

                            OR

                            u.email
                            ILIKE
                            '%' || $1 || '%'

                            OR

                            COALESCE(
                                u.phone,
                                ''
                            )
                            ILIKE
                            '%' || $1 || '%'
                        )

                        AND

                        (
                            $2 = ''

                            OR

                            LOWER(
                                COALESCE(
                                    u.status,
                                    ''
                                )
                            )
                            =
                            LOWER($2)
                        )

                    GROUP BY

                        u.user_id,

                        u.first_name,

                        u.last_name,

                        u.email,

                        u.phone,

                        u.status,

                        u.created_at,

                        u.last_login

                    ORDER BY

                        u.created_at DESC,

                        u.user_id DESC
                    `,
                    [
                        search,
                        status
                    ]
                );


            const customers =
                result.rows.map(
                    (customer) => ({

                        user_id:
                            Number(
                                customer.user_id
                            ),

                        first_name:
                            customer.first_name,

                        last_name:
                            customer.last_name,

                        customer_name:
                            customer.customer_name,

                        email:
                            customer.email,

                        phone:
                            customer.phone,

                        status:
                            customer.status,

                        created_at:
                            customer.created_at,

                        last_login:
                            customer.last_login,

                        purchase_count:
                            Number(
                                customer.purchase_count ||
                                0
                            ),

                        total_spent:
                            money(
                                customer.total_spent
                            ),

                        total_items_purchased:
                            Number(
                                customer.total_items_purchased ||
                                0
                            ),

                        last_purchase_date:
                            customer.last_purchase_date

                    })
                );


            return res.json({

                success: true,

                data:
                    customers,

                customers:
                    customers

            });

        } catch (error) {

            console.error(
                "ADMIN CUSTOMER LIST ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Failed to load customers.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// CUSTOMER REGISTRATION
//
// POST /api/customer/register
//
// Customer role_id = 6
// ============================================================

router.post(
    "/register",
    async (req, res) => {

        try {

            const {
                first_name,
                last_name,
                email,
                password,
                phone
            } = req.body;


            if (
                !first_name ||
                !last_name ||
                !email ||
                !password
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "First name, last name, email and password are required."

                });

            }


            const existing =
                await pool.query(
                    `
                    SELECT
                        user_id

                    FROM public.users

                    WHERE
                        LOWER(email) =
                        LOWER($1)

                    LIMIT 1
                    `,
                    [
                        String(email).trim()
                    ]
                );


            if (
                existing.rows.length > 0
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "An account with this email already exists."

                });

            }


            const passwordHash =
                await bcrypt.hash(
                    password,
                    10
                );


            const result =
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
                        status,
                        department
                    )

                    VALUES
                    (
                        6,
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        'Active',
                        'Customer'
                    )

                    RETURNING
                        user_id,
                        first_name,
                        last_name,
                        email,
                        phone,
                        status,
                        department,
                        role_id
                    `,
                    [

                        String(
                            first_name
                        ).trim(),

                        String(
                            last_name
                        ).trim(),

                        String(
                            email
                        ).trim(),

                        passwordHash,

                        phone
                            ? String(phone).trim()
                            : null

                    ]
                );


            return res.status(201).json({

                success: true,

                message:
                    "Customer account created successfully.",

                user:
                    result.rows[0]

            });

        } catch (error) {

            console.error(
                "CUSTOMER REGISTRATION ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Customer registration failed.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// CUSTOMER MEDICINES
//
// GET /api/customer/medicines
// ============================================================

router.get(
    "/medicines",
    authenticateCustomer,
    async (req, res) => {

        try {

            const result =
                await pool.query(
                    `
                    WITH available_stock AS
                    (
                        SELECT

                            ms.medicine_id,

                            COALESCE(
                                SUM(
                                    LEAST(
                                        GREATEST(
                                            COALESCE(
                                                ms.current_quantity,
                                                0
                                            ),
                                            0
                                        ),
                                        GREATEST(
                                            COALESCE(
                                                mb.quantity_remaining,
                                                0
                                            ),
                                            0
                                        )
                                    )
                                ),
                                0
                            )::INTEGER
                            AS stock_quantity

                        FROM public.medicinestock ms

                        INNER JOIN public.medicinebatches mb
                            ON mb.batch_id =
                               ms.batch_id

                        WHERE

                            COALESCE(
                                ms.current_quantity,
                                0
                            ) > 0

                            AND

                            COALESCE(
                                mb.quantity_remaining,
                                0
                            ) > 0

                            AND

                            mb.expiry_date >=
                                CURRENT_DATE

                            AND

                            LOWER(
                                COALESCE(
                                    mb.status,
                                    'available'
                                )
                            )
                            NOT IN
                            (
                                'expired',
                                'damaged',
                                'inactive'
                            )

                        GROUP BY
                            ms.medicine_id
                    ),

                    next_expiry AS
                    (
                        SELECT DISTINCT ON
                        (
                            medicine_id
                        )

                            medicine_id,

                            expiry_date

                        FROM public.medicinebatches

                        WHERE

                            expiry_date >=
                                CURRENT_DATE

                            AND

                            COALESCE(
                                quantity_remaining,
                                0
                            ) > 0

                            AND

                            LOWER(
                                COALESCE(
                                    status,
                                    'available'
                                )
                            )
                            NOT IN
                            (
                                'expired',
                                'damaged',
                                'inactive'
                            )

                        ORDER BY

                            medicine_id,

                            expiry_date ASC
                    )

                    SELECT

                        m.medicine_id,

                        m.medicine_name,

                        m.generic_name,

                        m.brand_name,

                        m.dosage,

                        m.dosage_form,

                        m.strength,

                        m.barcode,

                        m.unit_price,

                        m.description,

                        m.requires_prescription,

                        m.status,

                        m.sku,

                        m.manufacturer,

                        m.medicine_image,

                        m.storage_condition,

                        m.category_id,

                        c.category_name,

                        COALESCE(
                            a.stock_quantity,
                            0
                        )
                        AS stock_quantity,

                        n.expiry_date
                        AS nearest_expiry

                    FROM public.medicines m

                    LEFT JOIN public.categories c
                        ON c.category_id =
                           m.category_id

                    LEFT JOIN available_stock a
                        ON a.medicine_id =
                           m.medicine_id

                    LEFT JOIN next_expiry n
                        ON n.medicine_id =
                           m.medicine_id

                    WHERE

                        LOWER(
                            COALESCE(
                                m.status,
                                'active'
                            )
                        ) =
                        'active'

                    ORDER BY
                        m.medicine_name ASC
                    `
                );


            return res.json(
                result.rows
            );

        } catch (error) {

            console.error(
                "CUSTOMER MEDICINES ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Failed to load medicines.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// GET CUSTOMER PURCHASE RECEIPT
// ============================================================

const getReceipt =
    async (
        client,
        transactionId,
        customerId
    ) => {

        const transactionResult =
            await client.query(
                `
                SELECT

                    t.transaction_id,

                    t.transaction_number,

                    t.transaction_date,

                    t.transaction_type,

                    t.status,

                    t.remarks,

                    u.first_name,

                    u.last_name,

                    u.email

                FROM public.transactions t

                INNER JOIN public.users u
                    ON u.user_id =
                       t.performed_by

                WHERE

                    t.transaction_id = $1

                    AND

                    t.performed_by = $2

                    AND

                    t.transaction_type IN
                    (
                        'Stock Out - Sales',
                        'Dispensed'
                    )

                    AND

                    LOWER(
                        COALESCE(
                            t.department,
                            ''
                        )
                    ) =
                    'customer'

                LIMIT 1
                `,
                [
                    transactionId,
                    customerId
                ]
            );


        if (
            transactionResult.rows.length === 0
        ) {

            return null;

        }


        const transaction =
            transactionResult.rows[0];


        const itemsResult =
            await client.query(
                `
                SELECT

                    ti.transaction_item_id,

                    ti.medicine_id,

                    ti.batch_id,

                    ti.quantity,

                    ti.unit_cost,

                    ti.expiry_date,

                    ti.notes,

                    m.medicine_name,

                    mb.batch_number

                FROM public.transactionitems ti

                INNER JOIN public.medicines m
                    ON m.medicine_id =
                       ti.medicine_id

                LEFT JOIN public.medicinebatches mb
                    ON mb.batch_id =
                       ti.batch_id

                WHERE

                    ti.transaction_id = $1

                ORDER BY

                    ti.transaction_item_id ASC
                `,
                [transactionId]
            );


        let totalAmount =
            0;

        let totalQuantity =
            0;


        const items = [];


        for (
            const item
            of itemsResult.rows
        ) {

            const quantity =
                Number(
                    item.quantity || 0
                );


            const unitPrice =
                money(
                    item.unit_cost
                );


            const total =
                money(
                    quantity *
                    unitPrice
                );


            totalAmount +=
                total;


            totalQuantity +=
                quantity;


            const returnedResult =
                await client.query(
                    `
                    SELECT

                        COALESCE(
                            SUM(ti2.quantity),
                            0
                        )
                        AS returned_quantity

                    FROM public.transactionitems ti2

                    INNER JOIN public.transactions t2
                        ON t2.transaction_id =
                           ti2.transaction_id

                    WHERE

                        t2.performed_by = $1

                        AND

                        t2.transaction_type IN
                        (
                            'Return',
                            'Damaged',
                            'Expired'
                        )

                        AND

                        ti2.notes ILIKE
                            '%' || $2 || '%'

                        AND

                        ti2.medicine_id = $3

                        AND

                        (
                            $4::integer IS NULL

                            OR

                            ti2.batch_id = $4
                        )
                    `,
                    [
                        customerId,
                        transaction.transaction_number,
                        item.medicine_id,
                        item.batch_id || null
                    ]
                );


            const returnedQuantity =
                Number(
                    returnedResult.rows[0]
                        ?.returned_quantity ||
                    0
                );


            items.push({

                transaction_item_id:
                    item.transaction_item_id,

                medicine_id:
                    item.medicine_id,

                medicine_name:
                    item.medicine_name,

                batch_id:
                    item.batch_id,

                batch_number:
                    item.batch_number,

                quantity,

                unit_price:
                    unitPrice,

                total,

                expiry_date:
                    item.expiry_date,

                returned_quantity:
                    returnedQuantity,

                returnable_quantity:
                    Math.max(
                        0,
                        quantity -
                        returnedQuantity
                    )

            });

        }


        const walletUsed =
            parseMoneyFromRemarks(
                transaction.remarks,
                "Wallet used",
                0
            );


        const externalPayment =
            parseMoneyFromRemarks(
                transaction.remarks,
                "External payment",
                0
            );


        return {

            transaction_id:
                transaction.transaction_id,

            transaction_number:
                transaction.transaction_number,

            transaction_date:
                transaction.transaction_date,

            transaction_type:
                transaction.transaction_type,

            status:
                transaction.status,

            payment_method:
                parsePaymentMethod(
                    transaction.remarks
                ),

            amount_paid:
                parseMoneyFromRemarks(
                    transaction.remarks,
                    "Amount paid",
                    totalAmount
                ),

            external_payment:
                externalPayment,

            wallet_used:
                walletUsed,

            change:
                parseMoneyFromRemarks(
                    transaction.remarks,
                    "Change",
                    0
                ),

            total_amount:
                money(totalAmount),

            total_quantity:
                totalQuantity,

            customer: {

                user_id:
                    customerId,

                first_name:
                    transaction.first_name,

                last_name:
                    transaction.last_name,

                email:
                    transaction.email

            },

            items

        };

    };


// ============================================================
// CUSTOMER PURCHASE HISTORY
//
// GET /api/customer/purchases/:customerId
// ============================================================

router.get(
    "/purchases/:customerId",
    authenticateCustomer,
    async (req, res) => {

        try {

            const requestedCustomerId =
                Number(
                    req.params.customerId
                );


            const customerId =
                Number(
                    req.customer.user_id
                );


            if (
                !isPositiveInteger(
                    requestedCustomerId
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid customer ID."

                });

            }


            if (
                requestedCustomerId !==
                customerId
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You can only view your own purchases."

                });

            }


            const transactionResult =
                await pool.query(
                    `
                    SELECT

                        transaction_id

                    FROM public.transactions

                    WHERE

                        performed_by = $1

                        AND

                        transaction_type IN
                        (
                            'Stock Out - Sales',
                            'Dispensed'
                        )

                        AND

                        LOWER(
                            COALESCE(
                                department,
                                ''
                            )
                        ) =
                        'customer'

                    ORDER BY

                        transaction_date DESC,

                        transaction_id DESC
                    `,
                    [customerId]
                );


            const purchases = [];


            for (
                const row
                of transactionResult.rows
            ) {

                const receipt =
                    await getReceipt(
                        pool,
                        row.transaction_id,
                        customerId
                    );


                if (receipt) {

                    purchases.push(
                        receipt
                    );

                }

            }


            return res.json({

                success: true,

                purchases

            });

        } catch (error) {

            console.error(
                "CUSTOMER PURCHASES ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Failed to load your purchases.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// CUSTOMER WALLET
//
// GET /api/customer/wallet
// ============================================================

router.get(
    "/wallet",
    authenticateCustomer,
    async (req, res) => {

        try {

            await ensureWalletTables();


            await pool.query(
                `
                INSERT INTO
                    public.customer_wallets
                (
                    user_id,
                    balance,
                    currency
                )

                VALUES
                (
                    $1,
                    0,
                    'ZAR'
                )

                ON CONFLICT
                    (user_id)

                DO NOTHING
                `,
                [
                    req.customer.user_id
                ]
            );


            const walletResult =
                await pool.query(
                    `
                    SELECT

                        wallet_id,

                        balance,

                        currency,

                        created_at,

                        updated_at

                    FROM
                        public.customer_wallets

                    WHERE
                        user_id = $1

                    LIMIT 1
                    `,
                    [
                        req.customer.user_id
                    ]
                );


            const historyResult =
                await pool.query(
                    `
                    SELECT

                        wtx.wallet_transaction_id,

                        wtx.transaction_type,

                        wtx.amount,

                        wtx.balance_after,

                        wtx.description,

                        wtx.created_at,

                        t.transaction_number

                    FROM
                        public.customer_wallet_transactions wtx

                    LEFT JOIN public.transactions t
                        ON t.transaction_id =
                           wtx.reference_transaction_id

                    INNER JOIN public.customer_wallets w
                        ON w.wallet_id =
                           wtx.wallet_id

                    WHERE
                        w.user_id = $1

                    ORDER BY
                        wtx.created_at DESC

                    LIMIT 20
                    `,
                    [
                        req.customer.user_id
                    ]
                );


            return res.json({

                success: true,

                wallet:
                    walletResult.rows[0] || {

                        balance: 0,

                        currency: "ZAR"

                    },

                history:
                    historyResult.rows

            });

        } catch (error) {

            console.error(
                "CUSTOMER WALLET ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Failed to load customer wallet.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// ADMIN CUSTOMER DETAILS
//
// GET /api/customer/:customerId
//
// IMPORTANT:
// This route is placed AFTER /medicines and /wallet so that
// those routes are not captured by :customerId.
// ============================================================

router.get(
    "/:customerId",
    authenticateAdministrator,
    async (req, res) => {

        try {

            const customerId =
                Number(
                    req.params.customerId
                );


            if (
                !isPositiveInteger(
                    customerId
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid customer ID."

                });

            }


            // =================================================
            // CUSTOMER PROFILE
            // =================================================

            const customerResult =
                await pool.query(
                    `
                    SELECT

                        u.user_id,

                        u.first_name,

                        u.last_name,

                        CONCAT_WS(
                            ' ',
                            u.first_name,
                            u.last_name
                        )
                        AS customer_name,

                        u.email,

                        u.phone,

                        u.status,

                        u.department,

                        u.created_at,

                        u.last_login,

                        u.role_id,

                        r.role_name

                    FROM public.users u

                    INNER JOIN public.roles r
                        ON r.role_id =
                           u.role_id

                    WHERE

                        u.user_id = $1

                        AND

                        u.role_id = 6

                    LIMIT 1
                    `,
                    [
                        customerId
                    ]
                );


            if (
                customerResult.rows.length === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Customer not found."

                });

            }


            const customer =
                customerResult.rows[0];


            // =================================================
            // PURCHASE SUMMARY
            // =================================================

            const summaryResult =
                await pool.query(
                    `
                    SELECT

                        COUNT(
                            DISTINCT t.transaction_id
                        )::INTEGER
                        AS purchase_count,

                        COALESCE(
                            SUM(
                                ti.quantity
                            ),
                            0
                        )::INTEGER
                        AS total_items_purchased,

                        COALESCE(
                            SUM(
                                ti.quantity *
                                ti.unit_cost
                            ),
                            0
                        )::NUMERIC(12,2)
                        AS total_spent,

                        MAX(
                            t.transaction_date
                        )
                        AS last_purchase_date

                    FROM public.transactions t

                    LEFT JOIN public.transactionitems ti
                        ON ti.transaction_id =
                           t.transaction_id

                    WHERE

                        t.performed_by = $1

                        AND

                        t.transaction_type IN
                        (
                            'Stock Out - Sales',
                            'Dispensed'
                        )

                        AND

                        LOWER(
                            COALESCE(
                                t.department,
                                ''
                            )
                        ) =
                        'customer'
                    `,
                    [
                        customerId
                    ]
                );


            const summary =
                summaryResult.rows[0] || {};


            // =================================================
            // WALLET
            // =================================================

            await ensureWalletTables();


            await pool.query(
                `
                INSERT INTO
                    public.customer_wallets
                (
                    user_id,
                    balance,
                    currency
                )

                VALUES
                (
                    $1,
                    0,
                    'ZAR'
                )

                ON CONFLICT
                    (user_id)

                DO NOTHING
                `,
                [
                    customerId
                ]
            );


            const walletResult =
                await pool.query(
                    `
                    SELECT

                        wallet_id,

                        user_id,

                        balance,

                        currency,

                        created_at,

                        updated_at

                    FROM
                        public.customer_wallets

                    WHERE
                        user_id = $1

                    LIMIT 1
                    `,
                    [
                        customerId
                    ]
                );


            const wallet =
                walletResult.rows[0] || {

                    balance: 0,

                    currency: "ZAR"

                };


            // =================================================
            // PURCHASE HISTORY
            // =================================================

            const transactionResult =
                await pool.query(
                    `
                    SELECT

                        transaction_id

                    FROM public.transactions

                    WHERE

                        performed_by = $1

                        AND

                        transaction_type IN
                        (
                            'Stock Out - Sales',
                            'Dispensed'
                        )

                        AND

                        LOWER(
                            COALESCE(
                                department,
                                ''
                            )
                        ) =
                        'customer'

                    ORDER BY

                        transaction_date DESC,

                        transaction_id DESC
                    `,
                    [
                        customerId
                    ]
                );


            const purchases = [];


            for (
                const transaction
                of transactionResult.rows
            ) {

                const receipt =
                    await getReceipt(
                        pool,
                        transaction.transaction_id,
                        customerId
                    );


                if (receipt) {

                    purchases.push(
                        receipt
                    );

                }

            }


            return res.json({

                success: true,

                customer: {

                    ...customer,

                    user_id:
                        Number(
                            customer.user_id
                        ),

                    role_id:
                        Number(
                            customer.role_id
                        )

                },

                summary: {

                    purchase_count:
                        Number(
                            summary.purchase_count ||
                            0
                        ),

                    total_items_purchased:
                        Number(
                            summary.total_items_purchased ||
                            0
                        ),

                    total_spent:
                        money(
                            summary.total_spent
                        ),

                    last_purchase_date:
                        summary.last_purchase_date

                },

                wallet: {

                    ...wallet,

                    balance:
                        money(
                            wallet.balance
                        )

                },

                purchases

            });

        } catch (error) {

            console.error(
                "ADMIN CUSTOMER DETAILS ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Failed to load customer details.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// GET CUSTOMER PURCHASE RECEIPT
//
// GET /api/customer/purchases/:transactionId/receipt
//
// This is intentionally after /:customerId because the
// purchases route has already been defined above.
// ============================================================

router.get(
    "/purchases/:transactionId/receipt",
    authenticateCustomer,
    async (req, res) => {

        try {

            const transactionId =
                Number(
                    req.params.transactionId
                );


            const customerId =
                Number(
                    req.customer.user_id
                );


            if (
                !isPositiveInteger(
                    transactionId
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid transaction ID."

                });

            }


            const receipt =
                await getReceipt(
                    pool,
                    transactionId,
                    customerId
                );


            if (!receipt) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Receipt was not found."

                });

            }


            return res.json({

                success: true,

                receipt

            });

        } catch (error) {

            console.error(
                "CUSTOMER RECEIPT ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Failed to load receipt.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// CUSTOMER PURCHASE
//
// POST /api/customer/purchase
//
// Wallet automatically applies first.
//
// Customer sales are recorded as:
// "Stock Out - Sales"
// ============================================================

router.post(
    "/purchase",
    authenticateCustomer,
    async (req, res) => {

        let client;


        try {

            const customerId =
                Number(
                    req.customer.user_id
                );


            const {
                items,
                payment_method,
                paymentMethod,
                amount_paid,
                amountPaid,
                card_number,
                cardNumber,
                card_expiry,
                cardExpiry,
                card_cvv,
                cardCvv,
                card_name,
                cardName
            } = req.body;


            if (
                !Array.isArray(items) ||
                items.length === 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Your shopping cart is empty."

                });

            }


            const requestedPaymentMethod =
                String(
                    payment_method ??
                    paymentMethod ??
                    ""
                )
                    .trim()
                    .toLowerCase();


            const normalizedPaymentMethod =
                requestedPaymentMethod === "wallet"
                    ? "Wallet"
                    : requestedPaymentMethod === "cash"
                        ? "Cash"
                        : requestedPaymentMethod === "card"
                            ? "Card"
                            : "";


            if (
                ![
                    "Wallet",
                    "Cash",
                    "Card"
                ].includes(
                    normalizedPaymentMethod
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Please select Cash or Card as the payment method."

                });

            }


            const requestedItems =
                items
                    .map(
                        (item) => ({

                            medicine_id:
                                Number(
                                    item.medicine_id ??
                                    item.medicineId
                                ),

                            quantity:
                                Number(
                                    item.quantity
                                ),

                            prescription_code:
                                item.prescription_code ??
                                item.prescriptionCode ??
                                null

                        })
                    )
                    .filter(
                        (item) =>
                            isPositiveInteger(
                                item.medicine_id
                            ) &&
                            isPositiveInteger(
                                item.quantity
                            )
                    );


            if (
                requestedItems.length === 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "No valid medicines were selected."

                });

            }


            await ensureWalletTables();


            client =
                await pool.connect();


            await client.query(
                "BEGIN"
            );


            // =================================================
            // MEDICINES
            // =================================================

            const medicineIds =
                [
                    ...new Set(
                        requestedItems.map(
                            (item) =>
                                item.medicine_id
                        )
                    )
                ];


            const medicineResult =
                await client.query(
                    `
                    SELECT

                        m.medicine_id,

                        m.medicine_name,

                        m.unit_price,

                        m.requires_prescription,

                        m.status

                    FROM public.medicines m

                    WHERE
                        m.medicine_id =
                        ANY($1::integer[])

                    FOR SHARE
                    `,
                    [
                        medicineIds
                    ]
                );


            const medicineMap =
                new Map(
                    medicineResult.rows.map(
                        (medicine) => [
                            Number(
                                medicine.medicine_id
                            ),
                            medicine
                        ]
                    )
                );


            // =================================================
            // VALIDATE MEDICINES
            // =================================================

            for (
                const requested
                of requestedItems
            ) {

                const medicine =
                    medicineMap.get(
                        requested.medicine_id
                    );


                if (!medicine) {

                    throw new Error(
                        `Medicine ${requested.medicine_id} could not be found.`
                    );

                }


                if (
                    String(
                        medicine.status || ""
                    ).toLowerCase() !==
                    "active"
                ) {

                    throw new Error(
                        `${medicine.medicine_name} is currently unavailable.`
                    );

                }


                // =================================================
                // PRESCRIPTION VALIDATION
                // =================================================

                if (
                    medicine.requires_prescription
                ) {

                    if (
                        !requested.prescription_code
                    ) {

                        throw new Error(
                            `${medicine.medicine_name} requires a prescription code.`
                        );

                    }

                }

            }


            // =================================================
            // FIFO STOCK ALLOCATION
            // =================================================

            const allocations = [];

            let grandTotal =
                0;

            let totalQuantity =
                0;


            for (
                const requested
                of requestedItems
            ) {

                const medicine =
                    medicineMap.get(
                        requested.medicine_id
                    );


                let remaining =
                    requested.quantity;


                const batchResult =
                    await client.query(
                        `
                        SELECT

                            ms.stock_id,

                            ms.medicine_id,

                            ms.batch_id,

                            ms.location_id,

                            ms.current_quantity,

                            mb.batch_number,

                            mb.expiry_date,

                            mb.quantity_remaining,

                            mb.received_date,

                            mb.status AS batch_status

                        FROM
                            public.medicinestock ms

                        INNER JOIN
                            public.medicinebatches mb
                            ON mb.batch_id =
                               ms.batch_id

                        WHERE

                            ms.medicine_id =
                                $1

                            AND

                            COALESCE(
                                ms.current_quantity,
                                0
                            ) > 0

                            AND

                            COALESCE(
                                mb.quantity_remaining,
                                0
                            ) > 0

                            AND

                            mb.expiry_date >=
                                CURRENT_DATE

                            AND

                            LOWER(
                                COALESCE(
                                    mb.status,
                                    'available'
                                )
                            )
                            NOT IN
                            (
                                'expired',
                                'damaged',
                                'inactive'
                            )

                        ORDER BY

                            mb.expiry_date ASC,

                            mb.received_date
                                ASC NULLS LAST,

                            mb.batch_id ASC,

                            ms.stock_id ASC

                        FOR UPDATE
                            OF ms,
                            mb
                        `,
                        [
                            requested.medicine_id
                        ]
                    );


                for (
                    const batch
                    of batchResult.rows
                ) {

                    if (
                        remaining <= 0
                    ) {

                        break;

                    }


                    const stockAvailable =
                        Number(
                            batch.current_quantity ||
                            0
                        );


                    const batchAvailable =
                        Number(
                            batch.quantity_remaining ||
                            0
                        );


                    const available =
                        Math.min(
                            stockAvailable,
                            batchAvailable
                        );


                    if (
                        available <= 0
                    ) {

                        continue;

                    }


                    const quantity =
                        Math.min(
                            remaining,
                            available
                        );


                    const unitPrice =
                        money(
                            medicine.unit_price
                        );


                    const lineTotal =
                        money(
                            quantity *
                            unitPrice
                        );


                    allocations.push({

                        medicine_id:
                            medicine.medicine_id,

                        medicine_name:
                            medicine.medicine_name,

                        batch_id:
                            batch.batch_id,

                        stock_id:
                            batch.stock_id,

                        location_id:
                            batch.location_id,

                        batch_number:
                            batch.batch_number,

                        expiry_date:
                            batch.expiry_date,

                        quantity,

                        unit_price:
                            unitPrice,

                        total:
                            lineTotal,

                        prescription_code:
                            requested.prescription_code

                    });


                    grandTotal +=
                        lineTotal;


                    totalQuantity +=
                        quantity;


                    remaining -=
                        quantity;

                }


                if (
                    remaining > 0
                ) {

                    throw new Error(
                        `Not enough stock is available for ${medicine.medicine_name}.`
                    );

                }

            }


            grandTotal =
                money(
                    grandTotal
                );


            // =================================================
            // WALLET
            // =================================================

            await client.query(
                `
                INSERT INTO
                    public.customer_wallets
                (
                    user_id,
                    balance,
                    currency
                )

                VALUES
                (
                    $1,
                    0,
                    'ZAR'
                )

                ON CONFLICT
                    (user_id)
                DO NOTHING
                `,
                [
                    customerId
                ]
            );


            const walletResult =
                await client.query(
                    `
                    SELECT

                        wallet_id,

                        balance,

                        currency

                    FROM
                        public.customer_wallets

                    WHERE
                        user_id = $1

                    FOR UPDATE
                    `,
                    [
                        customerId
                    ]
                );


            if (
                walletResult.rows.length === 0
            ) {

                throw new Error(
                    "Customer wallet could not be loaded."
                );

            }


            const wallet =
                walletResult.rows[0];


            const walletBalance =
                money(
                    wallet.balance
                );


            const walletApplied =
                money(
                    Math.min(
                        walletBalance,
                        grandTotal
                    )
                );


            const amountDueAfterWallet =
                money(
                    Math.max(
                        grandTotal -
                        walletApplied,
                        0
                    )
                );


            // =================================================
            // PAYMENT
            // =================================================

            let externalPaymentAmount =
                0;

            let changeAmount =
                0;


            if (
                amountDueAfterWallet <= 0
            ) {

                externalPaymentAmount =
                    0;

                changeAmount =
                    0;

            }

            else if (
                normalizedPaymentMethod ===
                "Cash"
            ) {

                externalPaymentAmount =
                    money(
                        amount_paid ??
                        amountPaid
                    );


                if (
                    !Number.isFinite(
                        externalPaymentAmount
                    ) ||
                    externalPaymentAmount <= 0
                ) {

                    throw new Error(
                        `Please enter the cash amount received. Amount still due: R${amountDueAfterWallet.toFixed(2)}.`
                    );

                }


                if (
                    externalPaymentAmount <
                    amountDueAfterWallet
                ) {

                    throw new Error(
                        `Insufficient cash. The customer must pay at least R${amountDueAfterWallet.toFixed(2)} after the wallet balance is applied.`
                    );

                }


                changeAmount =
                    money(
                        externalPaymentAmount -
                        amountDueAfterWallet
                    );

            }

            else if (
                normalizedPaymentMethod ===
                "Card"
            ) {

                const cleanCardNumber =
                    String(
                        card_number ??
                        cardNumber ??
                        ""
                    )
                        .replace(
                            /\s/g,
                            ""
                        );


                const expiry =
                    String(
                        card_expiry ??
                        cardExpiry ??
                        ""
                    ).trim();


                const cvv =
                    String(
                        card_cvv ??
                        cardCvv ??
                        ""
                    ).trim();


                const cardholder =
                    String(
                        card_name ??
                        cardName ??
                        ""
                    ).trim();


                if (
                    !/^\d{16}$/.test(
                        cleanCardNumber
                    )
                ) {

                    throw new Error(
                        "Please enter a valid 16-digit card number."
                    );

                }


                if (
                    !/^(0[1-9]|1[0-2])\/\d{2}$/.test(
                        expiry
                    )
                ) {

                    throw new Error(
                        "Please enter the card expiry date in MM/YY format."
                    );

                }


                if (
                    !/^\d{3,4}$/.test(
                        cvv
                    )
                ) {

                    throw new Error(
                        "Please enter a valid CVV."
                    );

                }


                if (!cardholder) {

                    throw new Error(
                        "Please enter the cardholder name."
                    );

                }


                const TEST_CARD_NUMBER =
                    "4111111111111111";

                const TEST_CARD_EXPIRY =
                    "12/30";

                const TEST_CARD_CVV =
                    "123";


                if (
                    cleanCardNumber !==
                        TEST_CARD_NUMBER ||
                    expiry !==
                        TEST_CARD_EXPIRY ||
                    cvv !==
                        TEST_CARD_CVV
                ) {

                    throw new Error(
                        "Card payment declined. Use the MediStock test card: 4111 1111 1111 1111, expiry 12/30, CVV 123."
                    );

                }


                externalPaymentAmount =
                    amountDueAfterWallet;

                changeAmount =
                    0;

            }

            else {

                throw new Error(
                    `Your wallet contains R${walletBalance.toFixed(2)}, but R${amountDueAfterWallet.toFixed(2)} still needs to be paid. Select Cash or Card for the remaining amount.`
                );

            }


            // =================================================
            // PAYMENT METHOD
            // =================================================

            let recordedPaymentMethod;


            if (
                walletApplied >=
                grandTotal
            ) {

                recordedPaymentMethod =
                    "Wallet";

            } else {

                recordedPaymentMethod =
                    `Wallet + ${normalizedPaymentMethod}`;

            }


            const totalSettled =
                money(
                    walletApplied +
                    externalPaymentAmount
                );


            // =================================================
            // CREATE SALES TRANSACTION
            // =================================================

            const saleNumber =
                createSaleNumber();


            const remarks =
                `Customer purchase. ` +
                `Payment method: ${recordedPaymentMethod}. ` +
                `Purchase Total: R${grandTotal.toFixed(2)}. ` +
                `Amount paid: R${totalSettled.toFixed(2)}. ` +
                `Wallet used: R${walletApplied.toFixed(2)}. ` +
                `External payment: R${externalPaymentAmount.toFixed(2)}. ` +
                `Change: R${changeAmount.toFixed(2)}. ` +
                `Customer ID: ${customerId}.`;


            const transactionResult =
                await client.query(
                    `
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
                        'Stock Out - Sales',
                        CURRENT_TIMESTAMP,
                        $2,
                        $3,
                        'Customer',
                        $4,
                        'Completed'
                    )

                    RETURNING

                        transaction_id,

                        transaction_number,

                        transaction_date,

                        status
                    `,
                    [
                        saleNumber,

                        allocations[0]
                            ?.location_id ||
                            null,

                        customerId,

                        remarks
                    ]
                );


            const transaction =
                transactionResult.rows[0];


            // =================================================
            // DEDUCT WALLET
            // =================================================

            if (
                walletApplied > 0
            ) {

                const walletUpdate =
                    await client.query(
                        `
                        UPDATE
                            public.customer_wallets

                        SET

                            balance =
                                balance -
                                $1,

                            updated_at =
                                CURRENT_TIMESTAMP

                        WHERE

                            wallet_id = $2

                            AND

                            balance >= $1

                        RETURNING

                            wallet_id,

                            balance,

                            currency
                        `,
                        [
                            walletApplied,
                            wallet.wallet_id
                        ]
                    );


                if (
                    walletUpdate.rows.length ===
                    0
                ) {

                    throw new Error(
                        "The customer wallet balance changed while processing the payment. Please try again."
                    );

                }


                const walletAfter =
                    walletUpdate.rows[0];


                await client.query(
                    `
                    INSERT INTO
                        public.customer_wallet_transactions
                    (
                        wallet_id,
                        transaction_type,
                        amount,
                        balance_after,
                        reference_transaction_id,
                        description
                    )

                    VALUES
                    (
                        $1,
                        'Debit',
                        $2,
                        $3,
                        $4,
                        $5
                    )
                    `,
                    [

                        walletAfter.wallet_id,

                        walletApplied,

                        walletAfter.balance,

                        transaction.transaction_id,

                        `Payment for MediStock purchase ${transaction.transaction_number}`

                    ]
                );

            }


            // =================================================
            // DEDUCT STOCK + CREATE TRANSACTION ITEMS
            // =================================================

            for (
                const allocation
                of allocations
            ) {

                const stockUpdate =
                    await client.query(
                        `
                        UPDATE
                            public.medicinestock

                        SET

                            current_quantity =
                                current_quantity -
                                $1,

                            last_stock_update =
                                CURRENT_TIMESTAMP

                        WHERE

                            stock_id = $2

                            AND

                            current_quantity >= $1

                        RETURNING

                            stock_id,

                            current_quantity
                        `,
                        [
                            allocation.quantity,
                            allocation.stock_id
                        ]
                    );


                if (
                    stockUpdate.rows.length ===
                    0
                ) {

                    throw new Error(
                        `Stock changed while processing ${allocation.medicine_name}. Please try again.`
                    );

                }


                const batchUpdate =
                    await client.query(
                        `
                        UPDATE
                            public.medicinebatches

                        SET

                            quantity_remaining =
                                quantity_remaining -
                                $1

                        WHERE

                            batch_id = $2

                            AND

                            quantity_remaining >= $1

                        RETURNING

                            batch_id,

                            quantity_remaining
                        `,
                        [
                            allocation.quantity,
                            allocation.batch_id
                        ]
                    );


                if (
                    batchUpdate.rows.length ===
                    0
                ) {

                    throw new Error(
                        `Batch stock changed while processing ${allocation.medicine_name}. Please try again.`
                    );

                }


                await client.query(
                    `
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
                    `,
                    [

                        transaction.transaction_id,

                        allocation.medicine_id,

                        allocation.batch_id,

                        allocation.quantity,

                        allocation.unit_price,

                        allocation.expiry_date,

                        `Customer purchase ${transaction.transaction_number}`

                    ]
                );

            }


            // =================================================
            // COMMIT
            // =================================================

            await client.query(
                "COMMIT"
            );


            const receipt =
                await getReceipt(
                    pool,
                    transaction.transaction_id,
                    customerId
                );


            if (!receipt) {

                throw new Error(
                    "Purchase was completed, but the receipt could not be created."
                );

            }


            receipt.payment_method =
                recordedPaymentMethod;

            receipt.amount_paid =
                totalSettled;

            receipt.wallet_used =
                walletApplied;

            receipt.external_payment =
                externalPaymentAmount;

            receipt.change =
                changeAmount;


            const newWalletBalance =
                money(
                    walletBalance -
                    walletApplied
                );


            return res.status(201).json({

                success: true,

                message:
                    "Payment successful. Your purchase has been completed.",

                transaction:
                    receipt,

                wallet_used:
                    walletApplied,

                wallet_balance:
                    newWalletBalance,

                amount_remaining:
                    amountDueAfterWallet

            });

        } catch (error) {

            if (client) {

                try {

                    await client.query(
                        "ROLLBACK"
                    );

                } catch (rollbackError) {

                    console.error(
                        "CUSTOMER PURCHASE ROLLBACK ERROR:",
                        rollbackError
                    );

                }

            }


            console.error(
                "CUSTOMER PAYMENT ERROR:",
                error
            );


            return res.status(400).json({

                success: false,

                message:
                    error.message ||
                    "Payment could not be completed."

            });

        } finally {

            if (client) {

                client.release();

            }

        }

    }
);


// ============================================================
// DAMAGED / EXPIRED RETURN
//
// POST /api/customer/purchases/:transactionId/return
// ============================================================

router.post(
    "/purchases/:transactionId/return",
    authenticateCustomer,
    async (req, res) => {

        let client;


        try {

            const transactionId =
                Number(
                    req.params.transactionId
                );


            const customerId =
                Number(
                    req.customer.user_id
                );


            const {
                return_type,
                items,
                reason
            } = req.body;


            if (
                !isPositiveInteger(
                    transactionId
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid purchase transaction ID."

                });

            }


            if (
                ![
                    "Damaged",
                    "Expired"
                ].includes(
                    return_type
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Return type must be Damaged or Expired."

                });

            }


            if (
                !Array.isArray(items) ||
                items.length === 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Select at least one medicine to return."

                });

            }


            await ensureWalletTables();


            client =
                await pool.connect();


            await client.query(
                "BEGIN"
            );


            // =================================================
            // ORIGINAL PURCHASE
            // =================================================

            const originalResult =
                await client.query(
                    `
                    SELECT

                        t.transaction_id,

                        t.transaction_number,

                        t.transaction_date,

                        t.performed_by,

                        t.status

                    FROM public.transactions t

                    WHERE

                        t.transaction_id = $1

                        AND

                        t.performed_by = $2

                        AND

                        t.transaction_type IN
                        (
                            'Stock Out - Sales',
                            'Dispensed'
                        )

                        AND

                        LOWER(
                            COALESCE(
                                t.department,
                                ''
                            )
                        ) =
                        'customer'

                    FOR UPDATE
                    `,
                    [
                        transactionId,
                        customerId
                    ]
                );


            if (
                originalResult.rows.length === 0
            ) {

                throw new Error(
                    "Purchase was not found."
                );

            }


            const original =
                originalResult.rows[0];


            let refundTotal =
                0;


            const processed = [];


            // =================================================
            // PROCESS RETURN ITEMS
            // =================================================

            for (
                const input
                of items
            ) {

                const transactionItemId =
                    Number(
                        input.transaction_item_id
                    );


                const quantity =
                    Number(
                        input.quantity
                    );


                if (
                    !isPositiveInteger(
                        transactionItemId
                    )
                ) {

                    throw new Error(
                        "Invalid purchase item."
                    );

                }


                if (
                    !isPositiveInteger(
                        quantity
                    )
                ) {

                    throw new Error(
                        "Return quantity must be a whole number greater than zero."
                    );

                }


                const itemResult =
                    await client.query(
                        `
                        SELECT

                            ti.transaction_item_id,

                            ti.medicine_id,

                            ti.batch_id,

                            ti.quantity
                            AS purchased_quantity,

                            ti.unit_cost,

                            m.medicine_name,

                            mb.batch_number

                        FROM public.transactionitems ti

                        INNER JOIN public.medicines m
                            ON m.medicine_id =
                               ti.medicine_id

                        LEFT JOIN public.medicinebatches mb
                            ON mb.batch_id =
                               ti.batch_id

                        WHERE

                            ti.transaction_item_id =
                                $1

                            AND

                            ti.transaction_id =
                                $2

                        FOR UPDATE
                        `,
                        [
                            transactionItemId,
                            transactionId
                        ]
                    );


                if (
                    itemResult.rows.length === 0
                ) {

                    throw new Error(
                        "Purchase item was not found."
                    );

                }


                const item =
                    itemResult.rows[0];


                const returnedResult =
                    await client.query(
                        `
                        SELECT

                            COALESCE(
                                SUM(ti.quantity),
                                0
                            )
                            AS returned_quantity

                        FROM public.transactionitems ti

                        INNER JOIN public.transactions t
                            ON t.transaction_id =
                               ti.transaction_id

                        WHERE

                            t.performed_by = $1

                            AND

                            t.transaction_type IN
                            (
                                'Return',
                                'Damaged',
                                'Expired'
                            )

                            AND

                            ti.notes ILIKE
                                '%' || $2 || '%'

                            AND

                            ti.medicine_id = $3

                            AND

                            (
                                $4::integer IS NULL

                                OR

                                ti.batch_id = $4
                            )
                        `,
                        [
                            customerId,

                            original.transaction_number,

                            item.medicine_id,

                            item.batch_id || null
                        ]
                    );


                const alreadyReturned =
                    Number(
                        returnedResult.rows[0]
                            ?.returned_quantity ||
                        0
                    );


                const returnable =
                    Math.max(
                        0,
                        Number(
                            item.purchased_quantity
                        ) -
                        alreadyReturned
                    );


                if (
                    quantity >
                    returnable
                ) {

                    throw new Error(
                        `${item.medicine_name}: only ${returnable} unit(s) can still be returned.`
                    );

                }


                const itemRefund =
                    money(
                        quantity *
                        Number(
                            item.unit_cost || 0
                        )
                    );


                refundTotal +=
                    itemRefund;


                processed.push({

                    transaction_item_id:
                        item.transaction_item_id,

                    medicine_id:
                        item.medicine_id,

                    batch_id:
                        item.batch_id,

                    medicine_name:
                        item.medicine_name,

                    batch_number:
                        item.batch_number,

                    quantity,

                    unit_cost:
                        money(
                            item.unit_cost
                        ),

                    refund:
                        itemRefund

                });

            }


            refundTotal =
                money(
                    refundTotal
                );


            // =================================================
            // RETURN TRANSACTION NUMBER
            // =================================================

            const returnNumber =
                `${
                    return_type === "Damaged"
                        ? "DMG"
                        : "EXP"
                }-${
                    original
                        .transaction_number
                        .slice(-14)
                }-${
                    Date.now()
                        .toString()
                        .slice(-6)
                }`;


            const returnRemarks =
                `Customer ${return_type.toLowerCase()} for purchase ${original.transaction_number}. ` +
                `Refund credited to customer wallet.` +
                (
                    reason?.trim()
                        ? ` Reason: ${String(reason).trim()}.`
                        : ""
                );


            // =================================================
            // CREATE RETURN TRANSACTION
            // =================================================

            const returnTransactionResult =
                await client.query(
                    `
                    INSERT INTO public.transactions
                    (
                        transaction_number,
                        transaction_type,
                        transaction_date,
                        performed_by,
                        department,
                        remarks,
                        status
                    )

                    VALUES
                    (
                        $1,
                        $2,
                        CURRENT_TIMESTAMP,
                        $3,
                        'Customer',
                        $4,
                        'Completed'
                    )

                    RETURNING

                        transaction_id,

                        transaction_number,

                        transaction_date,

                        status
                    `,
                    [
                        returnNumber,

                        return_type,

                        customerId,

                        returnRemarks
                    ]
                );


            const returnTransaction =
                returnTransactionResult.rows[0];


            // =================================================
            // RETURN TRANSACTION ITEMS
            // =================================================

            for (
                const item
                of processed
            ) {

                await client.query(
                    `
                    INSERT INTO public.transactionitems
                    (
                        transaction_id,
                        medicine_id,
                        batch_id,
                        quantity,
                        unit_cost,
                        notes
                    )

                    VALUES
                    (
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        $6
                    )
                    `,
                    [

                        returnTransaction
                            .transaction_id,

                        item.medicine_id,

                        item.batch_id,

                        item.quantity,

                        item.unit_cost,

                        `Customer ${return_type.toLowerCase()} for purchase ${original.transaction_number}`

                    ]
                );

            }


            // =================================================
            // WALLET CREDIT
            // =================================================

            await client.query(
                `
                INSERT INTO
                    public.customer_wallets
                (
                    user_id,
                    balance,
                    currency
                )

                VALUES
                (
                    $1,
                    0,
                    'ZAR'
                )

                ON CONFLICT
                    (user_id)

                DO NOTHING
                `,
                [
                    customerId
                ]
            );


            const walletResult =
                await client.query(
                    `
                    UPDATE
                        public.customer_wallets

                    SET

                        balance =
                            balance +
                            $1,

                        updated_at =
                            CURRENT_TIMESTAMP

                    WHERE
                        user_id = $2

                    RETURNING

                        wallet_id,

                        balance,

                        currency
                    `,
                    [
                        refundTotal,
                        customerId
                    ]
                );


            const wallet =
                walletResult.rows[0];


            if (!wallet) {

                throw new Error(
                    "Customer wallet could not be updated."
                );

            }


            await client.query(
                `
                INSERT INTO
                    public.customer_wallet_transactions
                (
                    wallet_id,
                    transaction_type,
                    amount,
                    balance_after,
                    reference_transaction_id,
                    description
                )

                VALUES
                (
                    $1,
                    'Credit',
                    $2,
                    $3,
                    $4,
                    $5
                )
                `,
                [

                    wallet.wallet_id,

                    refundTotal,

                    wallet.balance,

                    returnTransaction.transaction_id,

                    `Refund for ${return_type.toLowerCase()} purchase ${original.transaction_number}`

                ]
            );


            // Damaged/expired medicine is NOT returned to
            // saleable stock.

            await client.query(
                "COMMIT"
            );


            return res.status(201).json({

                success: true,

                message:
                    `Return processed successfully. R${refundTotal.toFixed(2)} has been credited to your MediStock wallet.`,

                return_transaction:
                    returnTransaction,

                refund_amount:
                    refundTotal,

                wallet_balance:
                    money(
                        wallet.balance
                    ),

                returned_items:
                    processed

            });

        } catch (error) {

            if (client) {

                try {

                    await client.query(
                        "ROLLBACK"
                    );

                } catch (rollbackError) {

                    console.error(
                        "CUSTOMER RETURN ROLLBACK ERROR:",
                        rollbackError
                    );

                }

            }


            console.error(
                "CUSTOMER RETURN ERROR:",
                error
            );


            return res.status(400).json({

                success: false,

                message:
                    error.message ||
                    "Return could not be completed."

            });

        } finally {

            if (client) {

                client.release();

            }

        }

    }
);


// ============================================================
// EMAIL RECEIPT
//
// POST /api/customer/purchases/:transactionId/email-receipt
// ============================================================

router.post(
    "/purchases/:transactionId/email-receipt",
    authenticateCustomer,
    async (req, res) => {

        try {

            const transactionId =
                Number(
                    req.params.transactionId
                );


            if (
                !isPositiveInteger(
                    transactionId
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid receipt transaction ID."

                });

            }


            const receipt =
                await getReceipt(
                    pool,
                    transactionId,
                    Number(
                        req.customer.user_id
                    )
                );


            if (!receipt) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Receipt was not found."

                });

            }


            const itemLines =
                receipt.items.map(
                    (item) =>
                        `${item.medicine_name} x${item.quantity} @ R${item.unit_price.toFixed(2)} = R${item.total.toFixed(2)}`
                );


            const emailSubject =
                `MediStock Receipt ${receipt.transaction_number}`;


            const emailText =
                [

                    `Hello ${receipt.customer.first_name},`,

                    "",

                    "Thank you for your MediStock purchase.",

                    "",

                    `Receipt: ${receipt.transaction_number}`,

                    `Date: ${new Date(
                        receipt.transaction_date
                    ).toLocaleString("en-ZA")}`,

                    `Payment: ${receipt.payment_method}`,

                    receipt.wallet_used > 0
                        ? `Wallet Used: R${receipt.wallet_used.toFixed(2)}`
                        : "",

                    receipt.external_payment > 0
                        ? `External Payment: R${receipt.external_payment.toFixed(2)}`
                        : "",

                    "",

                    ...itemLines,

                    "",

                    `Total: R${receipt.total_amount.toFixed(2)}`,

                    `Amount Paid: R${receipt.amount_paid.toFixed(2)}`,

                    `Change: R${receipt.change.toFixed(2)}`,

                    "",

                    "MediStock Medical Inventory System"

                ]
                .filter(
                    (line) => line !== ""
                )
                .join("\n");


            let sent = false;

            let message =
                "Receipt prepared.";


            if (

                process.env.SMTP_HOST &&

                process.env.SMTP_PORT &&

                process.env.SMTP_USER &&

                process.env.SMTP_PASSWORD

            ) {

                try {

                    const module =
                        await import(
                            "nodemailer"
                        );


                    const nodemailer =
                        module.default ||
                        module;


                    const transporter =
                        nodemailer.createTransport({

                            host:
                                process.env.SMTP_HOST,

                            port:
                                Number(
                                    process.env.SMTP_PORT
                                ),

                            secure:
                                String(
                                    process.env.SMTP_SECURE ||
                                    "false"
                                ) === "true",

                            auth: {

                                user:
                                    process.env.SMTP_USER,

                                pass:
                                    process.env.SMTP_PASSWORD

                            }

                        });


                    await transporter.sendMail({

                        from:
                            process.env.SMTP_FROM ||
                            process.env.SMTP_USER,

                        to:
                            receipt.customer.email,

                        subject:
                            emailSubject,

                        text:
                            emailText

                    });


                    sent = true;

                    message =
                        "Receipt emailed successfully.";

                } catch (emailError) {

                    console.error(
                        "SMTP RECEIPT ERROR:",
                        emailError
                    );

                    message =
                        "Receipt was prepared, but the email could not be sent.";

                }

            }


            const mailto =
                `mailto:${encodeURIComponent(
                    receipt.customer.email
                )}` +

                `?subject=${encodeURIComponent(
                    emailSubject
                )}` +

                `&body=${encodeURIComponent(
                    emailText
                )}`;


            return res.json({

                success: true,

                sent,

                message,

                email:
                    receipt.customer.email,

                mailto,

                receipt

            });

        } catch (error) {

            console.error(
                "EMAIL RECEIPT ERROR:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    "Receipt email could not be prepared.",

                details:
                    error.message

            });

        }

    }
);


// ============================================================
// EXPORT
// ============================================================

export default router;