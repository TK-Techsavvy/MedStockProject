import express from "express";
import { pool } from "../db/connection.js";

const router = express.Router();

/* ============================================================
   MEDISTOCK REPORTS API
   ============================================================

   Reports:

   1.  Inventory Value
   2.  Low Stock
   3.  Expiry
   4.  Supplier Performance
   5.  Stock Turnover
   6.  Monthly Expenditure
   7.  Sales Analysis
   8.  Customer Analysis
   9.  Payment Analysis
   10. Medicine Sales Analysis
   11. Monthly Sales
   12. Returns Analysis
   13. Stock Loss Analysis
   14. Stock Movement Analysis
   15. Dashboard Summary

   DATABASE-SPECIFIC NOTES:

   purchaseorders.order_status is the actual PO status column.

   Stock status:

       Critical = quantity <= 50
       Low      = quantity 51 - 100
       Normal   = quantity >= 101

   reorder_level is NOT used for displayed stock status.

   Customer sales:

       transaction_type:
           Stock Out - Sales
           Dispensed

       AND department = Customer

   Sales value:

       transactionitems.quantity *
       transactionitems.unit_cost

   Inventory quantity:

       medicines.quantity

   ============================================================ */


/* ============================================================
   VALID REPORT TYPES
   ============================================================ */

const VALID_REPORT_TYPES = [
    "Inventory Value",
    "Low Stock",
    "Expiry",
    "Supplier Performance",
    "Stock Turnover",
    "Monthly Expenditure",
    "Sales Analysis",
    "Customer Analysis",
    "Payment Analysis",
    "Medicine Sales Analysis",
    "Monthly Sales",
    "Returns Analysis",
    "Stock Loss Analysis",
    "Stock Movement Analysis",
    "Dashboard Summary"
];


/* ============================================================
   HELPERS
   ============================================================ */

const number = (value) => {

    const parsed = Number(value);

    return Number.isFinite(parsed)
        ? parsed
        : 0;
};


const money = (value) => {

    return Math.round(
        (number(value) + Number.EPSILON) * 100
    ) / 100;
};


const dateOnly = (value) => {

    if (!value) {
        return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date.toISOString().slice(0, 10);
};


const monthName = (value) => {

    if (!value) {
        return "";
    }

    return new Date(value)
        .toLocaleString(
            "en-US",
            {
                month: "short"
            }
        )
        .toUpperCase();
};


/* ============================================================
   DATE RANGE HELPER
   ============================================================ */

function getDateRange(startDate, endDate) {

    let start = dateOnly(startDate);
    let end = dateOnly(endDate);

    /*
       If neither date is supplied, use the last 30 days.

       This keeps live reports useful while still allowing
       explicit dates to be supplied by the frontend.
    */

    if (!start && !end) {

        const today = new Date();

        const previous =
            new Date(today);

        previous.setDate(
            previous.getDate() - 29
        );

        start =
            previous
                .toISOString()
                .slice(0, 10);

        end =
            today
                .toISOString()
                .slice(0, 10);
    }

    /*
       If only start is supplied, use today as end.
    */

    if (start && !end) {

        end =
            new Date()
                .toISOString()
                .slice(0, 10);
    }

    /*
       If only end is supplied, use the 30 days before
       that date.
    */

    if (!start && end) {

        const endDateObject =
            new Date(`${end}T00:00:00`);

        endDateObject.setDate(
            endDateObject.getDate() - 29
        );

        start =
            endDateObject
                .toISOString()
                .slice(0, 10);
    }

    return {
        start,
        end
    };
}


/* ============================================================
   TRANSACTION DATE FILTER
   ============================================================ */

function transactionFilter(
    startDate,
    endDate,
    params,
    column = "t.transaction_date"
) {

    const conditions = [];

    if (startDate) {

        params.push(startDate);

        conditions.push(
            `${column} >= $${params.length}::date`
        );
    }

    if (endDate) {

        params.push(endDate);

        conditions.push(
            `${column} < ($${params.length}::date + INTERVAL '1 day')`
        );
    }

    return conditions.length
        ? `AND ${conditions.join(" AND ")}`
        : "";
}


/* ============================================================
   PURCHASE ORDER DATE FILTER
   ============================================================ */

function orderFilter(
    startDate,
    endDate,
    params,
    column = "po.order_date"
) {

    const conditions = [];

    if (startDate) {

        params.push(startDate);

        conditions.push(
            `${column} >= $${params.length}::date`
        );
    }

    if (endDate) {

        params.push(endDate);

        conditions.push(
            `${column} < ($${params.length}::date + INTERVAL '1 day')`
        );
    }

    return conditions.length
        ? `AND ${conditions.join(" AND ")}`
        : "";
}


/* ============================================================
   CUSTOMER SALES DEFINITION
   ============================================================ */

const CUSTOMER_SALES = `
    LOWER(
        COALESCE(
            t.transaction_type,
            ''
        )
    ) IN (
        'stock out - sales',
        'dispensed'
    )

    AND LOWER(
        COALESCE(
            t.department,
            ''
        )
    ) = 'customer'
`;


/* ============================================================
   PAYMENT MONEY EXTRACTION
   ============================================================ */

function extractMoney(text, keys) {

    const source =
        String(text || "");

    const possibleKeys =
        Array.isArray(keys)
            ? keys
            : [keys];

    for (
        const key
        of possibleKeys
    ) {

        const escaped =
            String(key).replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

        const regex =
            new RegExp(
                `${escaped}\\s*[:=\\-]?\\s*R?\\s*([0-9]+(?:\\.[0-9]+)?)`,
                "i"
            );

        const match =
            source.match(regex);

        if (match) {

            return number(
                match[1]
            );
        }
    }

    return null;
}


/* ============================================================
   PAYMENT DETAILS
   ============================================================ */

function paymentDetails(
    remarks,
    total
) {

    const text =
        String(remarks || "");

    const lower =
        text.toLowerCase();

    const saleTotal =
        money(total);


    /* --------------------------------------------------------
       PAYMENT METHOD
       -------------------------------------------------------- */

    let method = "Unknown";


    const hasCash =
        lower.includes("cash");

    const hasCard =
        lower.includes("card");

    const hasWallet =
        lower.includes("wallet");


    if (
        lower.includes("mixed") ||
        (hasCash && hasCard) ||
        (hasWallet && hasCash) ||
        (hasWallet && hasCard)
    ) {

        method = "Mixed";

    } else if (hasCard) {

        method = "Card";

    } else if (hasCash) {

        method = "Cash";

    } else if (hasWallet) {

        method = "Wallet";
    }


    /* --------------------------------------------------------
       WALLET
       -------------------------------------------------------- */

    const walletAmount =
        extractMoney(
            text,
            [
                "Wallet used",
                "Wallet Applied",
                "Wallet amount",
                "Wallet"
            ]
        );


    const wallet =
        money(
            Math.min(
                walletAmount ?? 0,
                saleTotal
            )
        );


    /* --------------------------------------------------------
       EXTERNAL PAYMENT
       -------------------------------------------------------- */

    const explicitExternal =
        extractMoney(
            text,
            [
                "External payment",
                "External Payment",
                "External",
                "Amount paid",
                "Paid",
                "Payment amount"
            ]
        );


    let external =
        explicitExternal;


    if (external === null) {

        external =
            Math.max(
                saleTotal - wallet,
                0
            );
    }


    /* --------------------------------------------------------
       CHANGE
       -------------------------------------------------------- */

    const change =
        extractMoney(
            text,
            [
                "Change",
                "Change given"
            ]
        ) ?? 0;


    /* --------------------------------------------------------
       OUTSTANDING
       -------------------------------------------------------- */

    const outstanding =
        extractMoney(
            text,
            [
                "Amount still due",
                "Outstanding",
                "Balance due"
            ]
        ) ?? 0;


    /* --------------------------------------------------------
       CASH / CARD
       -------------------------------------------------------- */

    let cash = 0;
    let card = 0;


    if (method === "Cash") {

        cash =
            money(
                external
            );

    } else if (method === "Card") {

        card =
            money(
                external
            );

    } else if (method === "Mixed") {

        const cashAmount =
            extractMoney(
                text,
                [
                    "Cash",
                    "Cash payment",
                    "Cash paid"
                ]
            );

        const cardAmount =
            extractMoney(
                text,
                [
                    "Card",
                    "Card payment",
                    "Card paid"
                ]
            );


        if (
            cashAmount !== null
        ) {

            cash =
                money(
                    cashAmount
                );
        }


        if (
            cardAmount !== null
        ) {

            card =
                money(
                    cardAmount
                );
        }


        /*
           If no individual mixed-payment values were stored,
           treat the external amount as the cash portion.
        */

        if (
            cashAmount === null &&
            cardAmount === null
        ) {

            cash =
                money(
                    external
                );
        }
    }


    /*
       Wallet is a refund wallet, not a normal payment method.

       However, if an old transaction explicitly says Wallet,
       preserve that information for reporting.
    */

    if (method === "Wallet") {

        return {

            method,

            wallet:
                money(
                    Math.min(
                        wallet || saleTotal,
                        saleTotal
                    )
                ),

            cash: 0,

            card: 0,

            external: 0,

            change:
                money(change),

            outstanding:
                money(outstanding)
        };
    }


    return {

        method,

        wallet:
            money(wallet),

        cash:
            money(cash),

        card:
            money(card),

        external:
            money(external),

        change:
            money(change),

        outstanding:
            money(outstanding)
    };
}


/* ============================================================
   SALES ROWS
   ============================================================ */

async function salesRows(
    startDate,
    endDate
) {

    const params = [];

    const filter =
        transactionFilter(
            startDate,
            endDate,
            params
        );


    const result =
        await pool.query(
            `
            SELECT

                t.transaction_id,

                t.transaction_number,

                t.transaction_date,

                t.transaction_type,

                t.department,

                t.remarks,

                t.performed_by,

                c.customer_id,

                CONCAT(
                    COALESCE(
                        c.first_name,
                        u.first_name,
                        ''
                    ),
                    ' ',
                    COALESCE(
                        c.last_name,
                        u.last_name,
                        ''
                    )
                ) AS customer_name,

                COALESCE(
                    SUM(ti.quantity),
                    0
                ) AS units,

                COALESCE(
                    SUM(
                        ti.quantity *
                        COALESCE(
                            ti.unit_cost,
                            0
                        )
                    ),
                    0
                ) AS total

            FROM public.transactions t

            JOIN public.transactionitems ti
                ON ti.transaction_id =
                   t.transaction_id

            LEFT JOIN public.customers c
                ON c.user_id =
                   t.performed_by

            LEFT JOIN public.users u
                ON u.user_id =
                   t.performed_by

            WHERE
                ${CUSTOMER_SALES}

                ${filter}

            GROUP BY

                t.transaction_id,

                t.transaction_number,

                t.transaction_date,

                t.transaction_type,

                t.department,

                t.remarks,

                t.performed_by,

                c.customer_id,

                c.first_name,

                c.last_name,

                u.first_name,

                u.last_name

            ORDER BY
                t.transaction_date DESC
            `,
            params
        );


    return result.rows.map(
        (row) => {

            const total =
                money(row.total);


            return {

                ...row,

                customer_id:
                    row.customer_id ??
                    row.performed_by,

                customer_name:
                    row.customer_name
                        ?.trim() ||
                    `Customer ${
                        row.customer_id ??
                        row.performed_by
                    }`,

                units:
                    number(row.units),

                total,

                payment:
                    paymentDetails(
                        row.remarks,
                        total
                    )
            };
        }
    );
}


/* ============================================================
   INVENTORY DATA
   ============================================================ */

async function inventoryRows() {

    const result =
        await pool.query(
            `
            SELECT

                m.medicine_id,

                m.medicine_name,

                m.generic_name,

                m.brand_name,

                m.unit_price,

                m.reorder_level,

                m.quantity,

                m.status,

                m.expiry_date,

                c.category_id,

                c.category_name,

                s.supplier_id,

                s.supplier_name,

                ml.location_id,

                ml.location_name

            FROM public.medicines m

            LEFT JOIN public.categories c
                ON c.category_id =
                   m.category_id

            LEFT JOIN public.suppliers s
                ON s.supplier_id =
                   m.supplier_id

            LEFT JOIN public.medicinelocations ml
                ON ml.location_id =
                   m.location_id

            ORDER BY
                m.quantity DESC,
                m.medicine_name ASC
            `
        );


    return result.rows.map(
        (row) => {

            const quantity =
                number(row.quantity);

            let status =
                "Normal";


            if (
                quantity <= 50
            ) {

                status =
                    "Critical";

            } else if (
                quantity <= 100
            ) {

                status =
                    "Low Stock";
            }


            const unitPrice =
                money(
                    row.unit_price
                );


            return {

                medicine_id:
                    row.medicine_id,

                medicine_name:
                    row.medicine_name,

                generic_name:
                    row.generic_name,

                brand_name:
                    row.brand_name,

                category_id:
                    row.category_id,

                category_name:
                    row.category_name,

                supplier_id:
                    row.supplier_id,

                supplier_name:
                    row.supplier_name,

                location_id:
                    row.location_id,

                location_name:
                    row.location_name,

                unit_price:
                    unitPrice,

                reorder_level:
                    number(
                        row.reorder_level
                    ),

                quantity,

                inventory_value:
                    money(
                        quantity *
                        unitPrice
                    ),

                status,

                expiry_date:
                    row.expiry_date,

                medicine_status:
                    row.status
            };
        }
    );
}


/* ============================================================
   GENERATE REPORT
   ============================================================ */

async function generate(
    reportType,
    startDate,
    endDate
) {


    /* ========================================================
       SALES ANALYSIS
       ======================================================== */

    if (
        reportType ===
        "Sales Analysis"
    ) {

        const rows =
            await salesRows(
                startDate,
                endDate
            );


        const totalSales =
            money(
                rows.reduce(
                    (sum, row) =>
                        sum +
                        row.total,
                    0
                )
            );


        const totalUnits =
            rows.reduce(
                (sum, row) =>
                    sum +
                    row.units,
                0
            );


        const payments = {

            cash: 0,

            card: 0,

            wallet: 0,

            external: 0,

            change: 0,

            outstanding: 0,

            mixedPayments: 0
        };


        rows.forEach(
            (row) => {

                payments.cash +=
                    row.payment.cash;

                payments.card +=
                    row.payment.card;

                payments.wallet +=
                    row.payment.wallet;

                payments.external +=
                    row.payment.external;

                payments.change +=
                    row.payment.change;

                payments.outstanding +=
                    row.payment.outstanding;


                if (
                    row.payment.method ===
                    "Mixed"
                ) {

                    payments.mixedPayments++;
                }
            }
        );


        /* ----------------------------------------------------
           MONTHLY SALES
           ---------------------------------------------------- */

        const monthlyParams = [];

        const monthlyFilter =
            transactionFilter(
                startDate,
                endDate,
                monthlyParams
            );


        const monthly =
            await pool.query(
                `
                SELECT

                    DATE_TRUNC(
                        'month',
                        t.transaction_date
                    ) AS month,

                    COALESCE(
                        SUM(ti.quantity),
                        0
                    ) AS units_sold,

                    COALESCE(
                        SUM(
                            ti.quantity *
                            COALESCE(
                                ti.unit_cost,
                                0
                            )
                        ),
                        0
                    ) AS sales_value,

                    COUNT(
                        DISTINCT
                        t.transaction_id
                    ) AS transactions

                FROM public.transactions t

                JOIN public.transactionitems ti
                    ON ti.transaction_id =
                       t.transaction_id

                WHERE
                    ${CUSTOMER_SALES}

                    ${monthlyFilter}

                GROUP BY 1

                ORDER BY 1
                `,
                monthlyParams
            );


        /* ----------------------------------------------------
           TOP MEDICINES
           ---------------------------------------------------- */

        const medicineParams = [];

        const medicineFilter =
            transactionFilter(
                startDate,
                endDate,
                medicineParams
            );


        const medicines =
            await pool.query(
                `
                SELECT

                    m.medicine_id,

                    m.medicine_name,

                    m.category_id,

                    c.category_name,

                    COALESCE(
                        SUM(ti.quantity),
                        0
                    ) AS units_sold,

                    COALESCE(
                        SUM(
                            ti.quantity *
                            COALESCE(
                                ti.unit_cost,
                                0
                            )
                        ),
                        0
                    ) AS sales_value

                FROM public.transactions t

                JOIN public.transactionitems ti
                    ON ti.transaction_id =
                       t.transaction_id

                JOIN public.medicines m
                    ON m.medicine_id =
                       ti.medicine_id

                LEFT JOIN public.categories c
                    ON c.category_id =
                       m.category_id

                WHERE
                    ${CUSTOMER_SALES}

                    ${medicineFilter}

                GROUP BY

                    m.medicine_id,

                    m.medicine_name,

                    m.category_id,

                    c.category_name

                ORDER BY
                    units_sold DESC,
                    sales_value DESC

                LIMIT 20
                `,
                medicineParams
            );


        /* ----------------------------------------------------
           CUSTOMER ANALYSIS
           ---------------------------------------------------- */

        const customerParams = [];

        const customerFilter =
            transactionFilter(
                startDate,
                endDate,
                customerParams
            );


        const customers =
            await pool.query(
                `
                SELECT

                    c.customer_id,

                    c.user_id,

                    CONCAT(
                        COALESCE(
                            c.first_name,
                            u.first_name,
                            ''
                        ),
                        ' ',
                        COALESCE(
                            c.last_name,
                            u.last_name,
                            ''
                        )
                    ) AS customer_name,

                    COALESCE(
                        c.email,
                        u.email,
                        ''
                    ) AS email,

                    COUNT(
                        DISTINCT
                        t.transaction_id
                    ) AS purchases,

                    COALESCE(
                        SUM(ti.quantity),
                        0
                    ) AS units_purchased,

                    COALESCE(
                        SUM(
                            ti.quantity *
                            COALESCE(
                                ti.unit_cost,
                                0
                            )
                        ),
                        0
                    ) AS total_spent

                FROM public.transactions t

                JOIN public.transactionitems ti
                    ON ti.transaction_id =
                       t.transaction_id

                JOIN public.customers c
                    ON c.user_id =
                       t.performed_by

                LEFT JOIN public.users u
                    ON u.user_id =
                       c.user_id

                WHERE
                    ${CUSTOMER_SALES}

                    ${customerFilter}

                GROUP BY

                    c.customer_id,

                    c.user_id,

                    c.first_name,

                    c.last_name,

                    c.email,

                    u.first_name,

                    u.last_name,

                    u.email

                ORDER BY
                    total_spent DESC

                LIMIT 20
                `,
                customerParams
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            summary: {

                totalTransactions:
                    rows.length,

                totalUnits,

                totalSales,

                averageSale:
                    rows.length
                        ? money(
                              totalSales /
                              rows.length
                          )
                        : 0,

                cashCollected:
                    money(
                        payments.cash
                    ),

                cardCollected:
                    money(
                        payments.card
                    ),

                walletCollected:
                    money(
                        payments.wallet
                    ),

                externalCollected:
                    money(
                        payments.external
                    ),

                changeGiven:
                    money(
                        payments.change
                    ),

                outstanding:
                    money(
                        payments.outstanding
                    ),

                mixedPayments:
                    payments.mixedPayments
            },

            payments: {

                cash:
                    money(
                        payments.cash
                    ),

                card:
                    money(
                        payments.card
                    ),

                wallet:
                    money(
                        payments.wallet
                    ),

                external:
                    money(
                        payments.external
                    ),

                change:
                    money(
                        payments.change
                    ),

                outstanding:
                    money(
                        payments.outstanding
                    )
            },

            monthly:
                monthly.rows.map(
                    (row) => ({

                        month:
                            monthName(
                                row.month
                            ),

                        date:
                            row.month,

                        units_sold:
                            number(
                                row.units_sold
                            ),

                        sales_value:
                            money(
                                row.sales_value
                            ),

                        transactions:
                            number(
                                row.transactions
                            )
                    })
                ),

            topMedicines:
                medicines.rows.map(
                    (row) => ({

                        medicine_id:
                            row.medicine_id,

                        medicine_name:
                            row.medicine_name,

                        category_id:
                            row.category_id,

                        category_name:
                            row.category_name,

                        units_sold:
                            number(
                                row.units_sold
                            ),

                        sales_value:
                            money(
                                row.sales_value
                            )
                    })
                ),

            customers:
                customers.rows.map(
                    (row) => ({

                        customer_id:
                            row.customer_id,

                        user_id:
                            row.user_id,

                        customer_name:
                            row.customer_name
                                ?.trim() ||
                            `Customer ${row.customer_id}`,

                        email:
                            row.email,

                        purchases:
                            number(
                                row.purchases
                            ),

                        units_purchased:
                            number(
                                row.units_purchased
                            ),

                        total_spent:
                            money(
                                row.total_spent
                            )
                    })
                )
        };
    }


    /* ========================================================
       MONTHLY SALES
       ======================================================== */

    if (
        reportType ===
        "Monthly Sales"
    ) {

        const sales =
            await generate(
                "Sales Analysis",
                startDate,
                endDate
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            months:
                sales.monthly
        };
    }


    /* ========================================================
       PAYMENT ANALYSIS
       ======================================================== */

    if (
        reportType ===
        "Payment Analysis"
    ) {

        const sales =
            await generate(
                "Sales Analysis",
                startDate,
                endDate
            );


        const total =
            money(
                sales.payments.cash +
                sales.payments.card +
                sales.payments.wallet
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            ...sales.payments,

            totalRecordedPayments:
                total,

            salesValue:
                sales.summary.totalSales
        };
    }


    /* ========================================================
       MEDICINE SALES ANALYSIS
       ======================================================== */

    if (
        reportType ===
        "Medicine Sales Analysis"
    ) {

        const sales =
            await generate(
                "Sales Analysis",
                startDate,
                endDate
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            totalUnitsSold:
                sales.summary.totalUnits,

            totalSales:
                sales.summary.totalSales,

            medicines:
                sales.topMedicines
        };
    }


    /* ========================================================
       CUSTOMER ANALYSIS
       ======================================================== */

    if (
        reportType ===
        "Customer Analysis"
    ) {

        const sales =
            await generate(
                "Sales Analysis",
                startDate,
                endDate
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            totalCustomers:
                sales.customers.length,

            totalPurchases:
                sales.customers.reduce(
                    (sum, row) =>
                        sum +
                        row.purchases,
                    0
                ),

            totalItemsPurchased:
                sales.customers.reduce(
                    (sum, row) =>
                        sum +
                        row.units_purchased,
                    0
                ),

            totalSpent:
                money(
                    sales.customers.reduce(
                        (sum, row) =>
                            sum +
                            row.total_spent,
                        0
                    )
                ),

            customers:
                sales.customers
        };
    }


    /* ========================================================
       INVENTORY VALUE
       ======================================================== */

    if (
        reportType ===
        "Inventory Value"
    ) {

        /*
           IMPORTANT:

           medicines.quantity is used here because it is the
           system-level medicine quantity and is also the
           quantity used for the required stock-status rules.

           We deliberately do not SUM medicinestock here because
           that can disagree with medicines.quantity when stock
           records are being updated separately.
        */

        const medicines =
            await inventoryRows();


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            totalMedicines:
                medicines.length,

            totalUnits:
                medicines.reduce(
                    (sum, row) =>
                        sum +
                        row.quantity,
                    0
                ),

            inventoryValue:
                money(
                    medicines.reduce(
                        (sum, row) =>
                            sum +
                            row.inventory_value,
                        0
                    )
                ),

            criticalStock:
                medicines.filter(
                    (row) =>
                        row.status ===
                        "Critical"
                ).length,

            lowStock:
                medicines.filter(
                    (row) =>
                        row.status ===
                        "Low Stock"
                ).length,

            normalStock:
                medicines.filter(
                    (row) =>
                        row.status ===
                        "Normal"
                ).length,

            medicines
        };
    }


    /* ========================================================
       LOW STOCK
       ======================================================== */

    if (
        reportType ===
        "Low Stock"
    ) {

        const inventory =
            await generate(
                "Inventory Value",
                startDate,
                endDate
            );


        const critical =
            inventory.medicines.filter(
                (row) =>
                    row.status ===
                    "Critical"
            );


        const low =
            inventory.medicines.filter(
                (row) =>
                    row.status ===
                    "Low Stock"
            );


        return {

            reportType,

            startDate,

            endDate,

            totalLowStock:
                critical.length +
                low.length,

            criticalCount:
                critical.length,

            lowCount:
                low.length,

            critical,

            low,

            medicines:
                inventory.medicines.filter(
                    (row) =>
                        row.quantity <= 100
                )
        };
    }


    /* ========================================================
       EXPIRY ANALYSIS
       ======================================================== */

    if (
        reportType ===
        "Expiry"
    ) {

        const result =
            await pool.query(
                `
                SELECT

                    mb.batch_id,

                    mb.batch_number,

                    mb.medicine_id,

                    m.medicine_name,

                    m.category_id,

                    c.category_name,

                    mb.expiry_date,

                    COALESCE(
                        mb.quantity_remaining,
                        0
                    ) AS quantity_remaining,

                    mb.status AS batch_status

                FROM public.medicinebatches mb

                JOIN public.medicines m
                    ON m.medicine_id =
                       mb.medicine_id

                LEFT JOIN public.categories c
                    ON c.category_id =
                       m.category_id

                WHERE
                    mb.expiry_date IS NOT NULL

                ORDER BY
                    mb.expiry_date ASC
                `
            );


        /*
           Use local date comparison rather than timestamp
           differences so an expiry date is handled consistently
           as a calendar date.
        */

        const today =
            new Date();

        today.setHours(
            0,
            0,
            0,
            0
        );


        const batches =
            result.rows.map(
                (row) => {

                    const expiry =
                        new Date(
                            `${dateOnly(
                                row.expiry_date
                            )}T00:00:00`
                        );


                    const days =
                        Math.ceil(
                            (
                                expiry -
                                today
                            ) /
                            86400000
                        );


                    let status =
                        "Safe";


                    if (
                        days < 0
                    ) {

                        status =
                            "Expired";

                    } else if (
                        days <= 30
                    ) {

                        status =
                            "Within 30 Days";

                    } else if (
                        days <= 90
                    ) {

                        status =
                            "Within 90 Days";
                    }


                    return {

                        batch_id:
                            row.batch_id,

                        batch_number:
                            row.batch_number,

                        medicine_id:
                            row.medicine_id,

                        medicine_name:
                            row.medicine_name,

                        category_id:
                            row.category_id,

                        category_name:
                            row.category_name,

                        expiry_date:
                            row.expiry_date,

                        quantity:
                            number(
                                row.quantity_remaining
                            ),

                        days_to_expiry:
                            days,

                        status,

                        batch_status:
                            row.batch_status
                    };
                }
            );


        return {

            reportType,

            startDate,

            endDate,

            expired:
                batches.filter(
                    (row) =>
                        row.status ===
                        "Expired"
                ),

            within30:
                batches.filter(
                    (row) =>
                        row.status ===
                        "Within 30 Days"
                ),

            within90:
                batches.filter(
                    (row) =>
                        row.status ===
                        "Within 90 Days"
                ),

            safe:
                batches.filter(
                    (row) =>
                        row.status ===
                        "Safe"
                ),

            expiredQuantity:
                batches
                    .filter(
                        (row) =>
                            row.status ===
                            "Expired"
                    )
                    .reduce(
                        (sum, row) =>
                            sum +
                            row.quantity,
                        0
                    ),

            expiringQuantity:
                batches
                    .filter(
                        (row) =>
                            row.status ===
                            "Within 30 Days" ||
                            row.status ===
                            "Within 90 Days"
                    )
                    .reduce(
                        (sum, row) =>
                            sum +
                            row.quantity,
                        0
                    ),

            batches
        };
    }


    /* ========================================================
       MONTHLY EXPENDITURE
       ======================================================== */

    if (
        reportType ===
        "Monthly Expenditure"
    ) {

        const params = [];

        const filter =
            orderFilter(
                startDate,
                endDate,
                params
            );


        const result =
            await pool.query(
                `
                SELECT

                    DATE_TRUNC(
                        'month',
                        po.order_date
                    ) AS month,

                    COALESCE(
                        SUM(
                            po.total_amount
                        ),
                        0
                    ) AS expenditure,

                    COUNT(
                        po.purchase_order_id
                    ) AS orders

                FROM public.purchaseorders po

                WHERE 1 = 1

                    ${filter}

                GROUP BY 1

                ORDER BY 1
                `,
                params
            );


        const months =
            result.rows.map(
                (row) => ({

                    month:
                        monthName(
                            row.month
                        ),

                    date:
                        row.month,

                    expenditure:
                        money(
                            row.expenditure
                        ),

                    orders:
                        number(
                            row.orders
                        )
                })
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            months,

            totalExpenditure:
                money(
                    months.reduce(
                        (sum, row) =>
                            sum +
                            row.expenditure,
                        0
                    )
                ),

            totalOrders:
                months.reduce(
                    (sum, row) =>
                        sum +
                        row.orders,
                    0
                )
        };
    }


    /* ========================================================
       SUPPLIER PERFORMANCE
       ======================================================== */

    if (
        reportType ===
        "Supplier Performance"
    ) {

        const params = [];

        const filter =
            orderFilter(
                startDate,
                endDate,
                params
            );


        const result =
            await pool.query(
                `
                SELECT

                    s.supplier_id,

                    s.supplier_name,

                    COUNT(
                        po.purchase_order_id
                    ) AS total_orders,

                    COUNT(
                        po.purchase_order_id
                    ) FILTER (
                        WHERE LOWER(
                            COALESCE(
                                po.order_status,
                                ''
                            )
                        ) IN (
                            'received',
                            'partially received',
                            'completed'
                        )
                    ) AS received_orders,

                    COUNT(
                        po.purchase_order_id
                    ) FILTER (
                        WHERE LOWER(
                            COALESCE(
                                po.order_status,
                                ''
                            )
                        ) = 'pending'
                    ) AS pending_orders,

                    COUNT(
                        po.purchase_order_id
                    ) FILTER (
                        WHERE LOWER(
                            COALESCE(
                                po.order_status,
                                ''
                            )
                        ) IN (
                            'cancelled',
                            'canceled'
                        )
                    ) AS cancelled_orders,

                    COALESCE(
                        SUM(
                            po.total_amount
                        ),
                        0
                    ) AS total_order_value

                FROM public.suppliers s

                LEFT JOIN public.purchaseorders po
                    ON po.supplier_id =
                       s.supplier_id

                    ${filter}

                GROUP BY

                    s.supplier_id,

                    s.supplier_name

                ORDER BY
                    total_order_value DESC
                `,
                params
            );


        const suppliers =
            result.rows.map(
                (row) => {

                    const total =
                        number(
                            row.total_orders
                        );

                    const received =
                        number(
                            row.received_orders
                        );


                    return {

                        supplier_id:
                            row.supplier_id,

                        supplier_name:
                            row.supplier_name,

                        total_orders:
                            total,

                        received_orders:
                            received,

                        pending_orders:
                            number(
                                row.pending_orders
                            ),

                        cancelled_orders:
                            number(
                                row.cancelled_orders
                            ),

                        total_order_value:
                            money(
                                row.total_order_value
                            ),

                        performance_rate:
                            total
                                ? money(
                                      (
                                          received /
                                          total
                                      ) *
                                      100
                                  )
                                : 0
                    };
                }
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            suppliers
        };
    }


    /* ========================================================
       STOCK TURNOVER
       ======================================================== */

    if (
        reportType ===
        "Stock Turnover"
    ) {

        const sales =
            await generate(
                "Sales Analysis",
                startDate,
                endDate
            );


        const inventory =
            await generate(
                "Inventory Value",
                startDate,
                endDate
            );


        let days = 30;


        if (
            startDate &&
            endDate
        ) {

            const start =
                new Date(
                    `${startDate}T00:00:00`
                );

            const end =
                new Date(
                    `${endDate}T00:00:00`
                );


            days =
                Math.max(
                    1,
                    Math.floor(
                        (
                            end -
                            start
                        ) /
                        86400000
                    ) + 1
                );
        }


        const averageDailyUnits =
            sales.summary.totalUnits /
            days;


        const currentUnits =
            inventory.totalUnits;


        const turnoverRatio =
            currentUnits > 0
                ? money(
                      sales.summary.totalUnits /
                      currentUnits
                  )
                : 0;


        const estimatedDaysOfStock =
            averageDailyUnits > 0
                ? Math.round(
                      currentUnits /
                      averageDailyUnits
                  )
                : 0;


        return {

            reportType,

            startDate,

            endDate,

            unitsSold:
                sales.summary.totalUnits,

            salesValue:
                sales.summary.totalSales,

            currentUnits,

            inventoryValue:
                inventory.inventoryValue,

            averageDailyUnits:
                money(
                    averageDailyUnits
                ),

            turnoverRatio,

            estimatedDaysOfStock,

            turnoverNote:
                "Turnover ratio is calculated from units sold during the selected period divided by current inventory units."
        };
    }


    /* ========================================================
       STOCK MOVEMENT
       ======================================================== */

    if (
        reportType ===
        "Stock Movement Analysis"
    ) {

        const params = [];

        const filter =
            transactionFilter(
                startDate,
                endDate,
                params
            );


        const result =
            await pool.query(
                `
                SELECT

                    t.transaction_type,

                    COUNT(
                        DISTINCT
                        t.transaction_id
                    ) AS transactions,

                    COALESCE(
                        SUM(
                            ti.quantity
                        ),
                        0
                    ) AS units,

                    COALESCE(
                        SUM(
                            ti.quantity *
                            COALESCE(
                                ti.unit_cost,
                                0
                            )
                        ),
                        0
                    ) AS value

                FROM public.transactions t

                LEFT JOIN public.transactionitems ti
                    ON ti.transaction_id =
                       t.transaction_id

                WHERE 1 = 1

                    ${filter}

                GROUP BY
                    t.transaction_type

                ORDER BY
                    units DESC
                `,
                params
            );


        const movements =
            result.rows.map(
                (row) => ({

                    transaction_type:
                        row.transaction_type,

                    transactions:
                        number(
                            row.transactions
                        ),

                    units:
                        number(
                            row.units
                        ),

                    value:
                        money(
                            row.value
                        )
                })
            );


        return {

            reportType,

            startDate,

            endDate,

            movements,

            totalTransactions:
                movements.reduce(
                    (sum, row) =>
                        sum +
                        row.transactions,
                    0
                ),

            totalUnits:
                movements.reduce(
                    (sum, row) =>
                        sum +
                        row.units,
                    0
                )
        };
    }


    /* ========================================================
       STOCK LOSS
       ======================================================== */

    if (
        reportType ===
        "Stock Loss Analysis"
    ) {

        const params = [];

        const filter =
            transactionFilter(
                startDate,
                endDate,
                params
            );


        const result =
            await pool.query(
                `
                SELECT

                    t.transaction_type,

                    COUNT(
                        DISTINCT
                        t.transaction_id
                    ) AS transactions,

                    COALESCE(
                        SUM(
                            ti.quantity
                        ),
                        0
                    ) AS units,

                    COALESCE(
                        SUM(
                            ti.quantity *
                            COALESCE(
                                ti.unit_cost,
                                0
                            )
                        ),
                        0
                    ) AS value

                FROM public.transactions t

                LEFT JOIN public.transactionitems ti
                    ON ti.transaction_id =
                       t.transaction_id

                WHERE

                    (
                        LOWER(
                            COALESCE(
                                t.transaction_type,
                                ''
                            )
                        ) LIKE '%damaged%'

                        OR

                        LOWER(
                            COALESCE(
                                t.transaction_type,
                                ''
                            )
                        ) LIKE '%expired%'

                        OR

                        LOWER(
                            COALESCE(
                                t.transaction_type,
                                ''
                            )
                        ) LIKE '%loss%'

                        OR

                        LOWER(
                            COALESCE(
                                t.transaction_type,
                                ''
                            )
                        ) LIKE '%adjustment%'
                    )

                    ${filter}

                GROUP BY
                    t.transaction_type

                ORDER BY
                    value DESC
                `,
                params
            );


        let damagedUnits = 0;
        let expiredUnits = 0;
        let lossUnits = 0;

        let damagedValue = 0;
        let expiredValue = 0;
        let lossValue = 0;


        result.rows.forEach(
            (row) => {

                const type =
                    String(
                        row.transaction_type ||
                        ""
                    ).toLowerCase();

                const units =
                    number(
                        row.units
                    );

                const value =
                    number(
                        row.value
                    );


                if (
                    type.includes(
                        "damaged"
                    )
                ) {

                    damagedUnits +=
                        units;

                    damagedValue +=
                        value;
                }


                if (
                    type.includes(
                        "expired"
                    )
                ) {

                    expiredUnits +=
                        units;

                    expiredValue +=
                        value;
                }


                if (
                    type.includes(
                        "loss"
                    ) ||
                    type.includes(
                        "adjustment"
                    )
                ) {

                    lossUnits +=
                        units;

                    lossValue +=
                        value;
                }
            }
        );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            damagedUnits,

            expiredUnits,

            lossUnits,

            damagedValue:
                money(
                    damagedValue
                ),

            expiredValue:
                money(
                    expiredValue
                ),

            lossValue:
                money(
                    lossValue
                ),

            totalLossUnits:
                damagedUnits +
                expiredUnits +
                lossUnits,

            totalLossValue:
                money(
                    damagedValue +
                    expiredValue +
                    lossValue
                ),

            transactions:
                result.rows.map(
                    (row) => ({

                        transaction_type:
                            row.transaction_type,

                        transactions:
                            number(
                                row.transactions
                            ),

                        units:
                            number(
                                row.units
                            ),

                        value:
                            money(
                                row.value
                            )
                    })
                )
        };
    }


    /* ========================================================
       RETURNS
       ======================================================== */

    if (
        reportType ===
        "Returns Analysis"
    ) {

        const params = [];

        const filter =
            transactionFilter(
                startDate,
                endDate,
                params
            );


        const result =
            await pool.query(
                `
                SELECT

                    t.transaction_type,

                    COUNT(
                        DISTINCT
                        t.transaction_id
                    ) AS transactions,

                    COALESCE(
                        SUM(
                            ti.quantity
                        ),
                        0
                    ) AS units,

                    COALESCE(
                        SUM(
                            ti.quantity *
                            COALESCE(
                                ti.unit_cost,
                                0
                            )
                        ),
                        0
                    ) AS value

                FROM public.transactions t

                LEFT JOIN public.transactionitems ti
                    ON ti.transaction_id =
                       t.transaction_id

                WHERE
                    LOWER(
                        COALESCE(
                            t.transaction_type,
                            ''
                        )
                    ) LIKE '%return%'

                    ${filter}

                GROUP BY
                    t.transaction_type

                ORDER BY
                    value DESC
                `,
                params
            );


        const returns =
            result.rows.map(
                (row) => ({

                    transaction_type:
                        row.transaction_type,

                    transactions:
                        number(
                            row.transactions
                        ),

                    units:
                        number(
                            row.units
                        ),

                    value:
                        money(
                            row.value
                        )
                })
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            returns,

            totalTransactions:
                returns.reduce(
                    (sum, row) =>
                        sum +
                        row.transactions,
                    0
                ),

            totalUnits:
                returns.reduce(
                    (sum, row) =>
                        sum +
                        row.units,
                    0
                ),

            totalValue:
                money(
                    returns.reduce(
                        (sum, row) =>
                            sum +
                            row.value,
                        0
                    )
                )
        };
    }


    /* ========================================================
       DASHBOARD SUMMARY
       ======================================================== */

    if (
        reportType ===
        "Dashboard Summary"
    ) {

        const inventory =
            await generate(
                "Inventory Value",
                startDate,
                endDate
            );


        const sales =
            await generate(
                "Sales Analysis",
                startDate,
                endDate
            );


        const expiry =
            await generate(
                "Expiry",
                startDate,
                endDate
            );


        const turnover =
            await generate(
                "Stock Turnover",
                startDate,
                endDate
            );


        const suppliers =
            await pool.query(
                `
                SELECT
                    COUNT(*) AS count
                FROM public.suppliers
                WHERE LOWER(
                    COALESCE(
                        status,
                        'active'
                    )
                ) <> 'inactive'
                `
            );


        return {

            reportType,

            startDate,

            endDate,

            currency:
                "ZAR",

            medicines:
                inventory.totalMedicines,

            totalUnits:
                inventory.totalUnits,

            inventoryValue:
                inventory.inventoryValue,

            criticalStock:
                inventory.criticalStock,

            lowStock:
                inventory.lowStock,

            normalStock:
                inventory.normalStock,

            suppliers:
                number(
                    suppliers.rows[0]?.count
                ),

            transactions:
                sales.summary
                    .totalTransactions,

            totalSales:
                sales.summary
                    .totalSales,

            unitsSold:
                sales.summary
                    .totalUnits,

            expiredBatches:
                expiry.expired.length,

            expiringWithin30:
                expiry.within30.length,

            expiringWithin90:
                expiry.within90.length,

            turnoverRatio:
                turnover.turnoverRatio,

            estimatedDaysOfStock:
                turnover.estimatedDaysOfStock
        };
    }


    throw new Error(
        `Unsupported report type: ${reportType}`
    );
}


/* ============================================================
   GET SAVED REPORTS
   GET /api/reports
   ============================================================ */

router.get(
    "/",
    async (req, res) => {

        try {

            const result =
                await pool.query(
                    `
                    SELECT

                        ir.*,

                        CONCAT(
                            COALESCE(
                                u.first_name,
                                ''
                            ),
                            ' ',
                            COALESCE(
                                u.last_name,
                                ''
                            )
                        ) AS generated_by_name

                    FROM public.inventoryreports ir

                    LEFT JOIN public.users u
                        ON u.user_id =
                           ir.generated_by

                    ORDER BY

                        ir.generated_at
                            DESC NULLS LAST,

                        ir.report_id DESC
                    `
                );


            res.json(
                result.rows
            );

        } catch (error) {

            console.error(
                "GET /api/reports:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to load reports",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   LIVE MONTHLY SALES
   GET /api/reports/sales/monthly
   ============================================================ */

router.get(
    "/sales/monthly",
    async (req, res) => {

        try {

            const range =
                getDateRange(
                    req.query.startDate,
                    req.query.endDate
                );


            const analysis =
                await generate(
                    "Monthly Sales",
                    range.start,
                    range.end
                );


            res.json({
                data:
                    analysis.months
            });

        } catch (error) {

            console.error(
                "Monthly sales error:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to load monthly sales",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   LIVE SALES ANALYSIS
   GET /api/reports/sales/analysis
   ============================================================ */

router.get(
    "/sales/analysis",
    async (req, res) => {

        try {

            const range =
                getDateRange(
                    req.query.startDate,
                    req.query.endDate
                );


            const analysis =
                await generate(
                    "Sales Analysis",
                    range.start,
                    range.end
                );


            res.json(
                analysis
            );

        } catch (error) {

            console.error(
                "Sales analysis error:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to load sales analysis",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   LIVE DASHBOARD SUMMARY
   GET /api/reports/dashboard/summary
   ============================================================ */

router.get(
    "/dashboard/summary",
    async (req, res) => {

        try {

            const range =
                getDateRange(
                    req.query.startDate,
                    req.query.endDate
                );


            const analysis =
                await generate(
                    "Dashboard Summary",
                    range.start,
                    range.end
                );


            res.json(
                analysis
            );

        } catch (error) {

            console.error(
                "Dashboard summary error:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to load dashboard summary",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   LIVE TURNOVER
   GET /api/reports/turnover/monthly
   ============================================================ */

router.get(
    "/turnover/monthly",
    async (req, res) => {

        try {

            const range =
                getDateRange(
                    req.query.startDate,
                    req.query.endDate
                );


            const analysis =
                await generate(
                    "Stock Turnover",
                    range.start,
                    range.end
                );


            res.json(
                analysis
            );

        } catch (error) {

            console.error(
                "Turnover error:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to load stock turnover",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   GENERATE / SAVE REPORT
   POST /api/reports
   ============================================================ */

router.post(
    "/",
    async (req, res) => {

        try {

            const {
                reportType,
                startDate,
                endDate,
                generatedBy
            } = req.body;


            if (
                !VALID_REPORT_TYPES.includes(
                    reportType
                )
            ) {

                return res.status(400).json({

                    error:
                        "Invalid report type"
                });
            }


            const range =
                getDateRange(
                    startDate,
                    endDate
                );


            const normalizedStart =
                range.start;

            const normalizedEnd =
                range.end;


            if (
                normalizedStart &&
                normalizedEnd &&
                normalizedStart >
                    normalizedEnd
            ) {

                return res.status(400).json({

                    error:
                        "Start date cannot be after end date"
                });
            }


            const analysis =
                await generate(
                    reportType,
                    normalizedStart,
                    normalizedEnd
                );


            let savedReport = null;


            /* ------------------------------------------------
               SAVE REPORT IF USER PROVIDED
               ------------------------------------------------ */

            if (generatedBy) {

                const generatedByNumber =
                    Number(
                        generatedBy
                    );


                if (
                    !Number.isInteger(
                        generatedByNumber
                    )
                ) {

                    return res.status(400).json({

                        error:
                            "Invalid generatedBy user ID"
                    });
                }


                const user =
                    await pool.query(
                        `
                        SELECT
                            user_id
                        FROM public.users
                        WHERE user_id = $1
                        `,
                        [
                            generatedByNumber
                        ]
                    );


                if (
                    user.rows.length === 0
                ) {

                    return res.status(400).json({

                        error:
                            "The specified generatedBy user does not exist"
                    });
                }


                const inserted =
                    await pool.query(
                        `
                        INSERT INTO public.inventoryreports
                        (
                            report_name,
                            report_type,
                            generated_by,
                            start_date,
                            end_date,
                            generated_at,
                            export_format,
                            file_path
                        )

                        VALUES
                        (
                            $1,
                            $2,
                            $3,
                            $4,
                            $5,
                            NOW(),
                            'JSON',
                            NULL
                        )

                        RETURNING *
                        `,
                        [
                            `${reportType} Report`,
                            reportType,
                            generatedByNumber,
                            normalizedStart,
                            normalizedEnd
                        ]
                    );


                savedReport =
                    inserted.rows[0];
            }


            res.status(201).json({

                success: true,

                report:
                    savedReport,

                analysis
            });

        } catch (error) {

            console.error(
                "POST /api/reports error:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to generate report",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   GET SINGLE SAVED REPORT
   GET /api/reports/:id
   ============================================================ */

router.get(
    "/:id",
    async (req, res) => {

        try {

            const reportId =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(
                    reportId
                )
            ) {

                return res.status(400).json({

                    error:
                        "Invalid report ID"
                });
            }


            const result =
                await pool.query(
                    `
                    SELECT

                        ir.*,

                        CONCAT(
                            COALESCE(
                                u.first_name,
                                ''
                            ),
                            ' ',
                            COALESCE(
                                u.last_name,
                                ''
                            )
                        ) AS generated_by_name

                    FROM public.inventoryreports ir

                    LEFT JOIN public.users u
                        ON u.user_id =
                           ir.generated_by

                    WHERE
                        ir.report_id = $1
                    `,
                    [
                        reportId
                    ]
                );


            if (
                result.rows.length === 0
            ) {

                return res.status(404).json({

                    error:
                        "Report not found"
                });
            }


            res.json(
                result.rows[0]
            );

        } catch (error) {

            console.error(
                "GET /api/reports/:id:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to load report",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   DELETE SAVED REPORT
   DELETE /api/reports/:id
   ============================================================ */

router.delete(
    "/:id",
    async (req, res) => {

        try {

            const reportId =
                Number(
                    req.params.id
                );


            if (
                !Number.isInteger(
                    reportId
                )
            ) {

                return res.status(400).json({

                    error:
                        "Invalid report ID"
                });
            }


            const result =
                await pool.query(
                    `
                    DELETE FROM public.inventoryreports

                    WHERE
                        report_id = $1

                    RETURNING *
                    `,
                    [
                        reportId
                    ]
                );


            if (
                result.rows.length === 0
            ) {

                return res.status(404).json({

                    error:
                        "Report not found"
                });
            }


            res.json({

                success: true,

                report:
                    result.rows[0]
            });

        } catch (error) {

            console.error(
                "DELETE /api/reports/:id:",
                error
            );

            res.status(500).json({

                error:
                    "Failed to delete report",

                details:
                    error.message
            });
        }
    }
);


/* ============================================================
   EXPORT ROUTER
   ============================================================ */

export default router;