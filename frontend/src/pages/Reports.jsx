import { API_BASE_URL } from "../utils/api";
import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import { useNavigate } from "react-router-dom";


const API_URL =
    `${API_BASE_URL}/reports`;


/* ============================================================
   HELPERS
   ============================================================ */

const today = new Date();

const formatISODate = (date) => {

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(2, "0");

    const day =
        String(
            date.getDate()
        ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


const thirtyDaysAgo = new Date();

thirtyDaysAgo.setDate(
    thirtyDaysAgo.getDate() - 30
);


const formatMoney = (value) => {

    return `R${Number(
        value || 0
    ).toLocaleString(
        "en-ZA",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    )}`;
};


const formatNumber = (value) => {

    return Number(
        value || 0
    ).toLocaleString(
        "en-ZA"
    );
};


const formatDate = (value) => {

    if (!value) {
        return "-";
    }

    const date =
        new Date(
            `${String(value).slice(0, 10)}T00:00:00`
        );

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "-";
    }

    return date.toLocaleDateString(
        "en-ZA",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
};


/* ============================================================
   SMALL COMPONENTS
   ============================================================ */

const KpiCard = ({
    label,
    value,
    sub,
    icon,
    danger = false
}) => {

    return (
        <div
            className="
                rounded-xl
                border
                border-[#e2e7ef]
                bg-white
                px-4
                py-4
                shadow-[0_1px_3px_rgba(16,24,40,0.04)]
            "
        >

            <div className="flex items-start justify-between">

                <div>

                    <p className="text-[10px] font-medium uppercase tracking-wide text-[#7b8495]">
                        {label}
                    </p>

                    <p
                        className={`
                            mt-2
                            text-[22px]
                            font-semibold
                            tracking-tight
                            ${
                                danger
                                    ? "text-[#c62828]"
                                    : "text-[#17233c]"
                            }
                        `}
                    >
                        {value}
                    </p>

                    {sub && (
                        <p className="mt-1 text-[9px] text-[#8993a5]">
                            {sub}
                        </p>
                    )}

                </div>

                <div
                    className="
                        flex
                        h-8
                        w-8
                        items-center
                        justify-center
                        rounded-lg
                        bg-[#edf5fb]
                        text-[14px]
                        text-[#00549a]
                    "
                >
                    {icon}
                </div>

            </div>

        </div>
    );
};


const Section = ({
    title,
    description,
    children,
    right
}) => {

    return (
        <section
            className="
                rounded-xl
                border
                border-[#e2e7ef]
                bg-white
                shadow-[0_1px_3px_rgba(16,24,40,0.03)]
            "
        >

            <div
                className="
                    flex
                    items-center
                    justify-between
                    border-b
                    border-[#edf0f5]
                    px-4
                    py-3
                "
            >

                <div>

                    <h2 className="text-[13px] font-semibold text-[#17233c]">
                        {title}
                    </h2>

                    {description && (
                        <p className="mt-0.5 text-[9px] text-[#8993a5]">
                            {description}
                        </p>
                    )}

                </div>

                {right}

            </div>

            <div className="p-4">
                {children}
            </div>

        </section>
    );
};


const EmptyState = ({
    message
}) => {

    return (
        <div className="py-8 text-center text-[10px] text-[#8b94a5]">
            {message}
        </div>
    );
};


/* ============================================================
   BAR
   ============================================================ */

const Bar = ({
    label,
    value,
    max,
    displayValue,
    suffix = ""
}) => {

    const percentage =
        max > 0
            ? Math.max(
                  4,
                  Math.min(
                      100,
                      (Number(value || 0) /
                          max) *
                          100
                  )
              )
            : 4;


    return (
        <div className="mb-3">

            <div className="mb-1 flex items-center justify-between">

                <span className="max-w-[65%] truncate text-[10px] text-[#344054]">
                    {label}
                </span>

                <span className="text-[10px] font-medium text-[#17233c]">
                    {displayValue ??
                        `${formatNumber(value)}${suffix}`}
                </span>

            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#edf1f6]">

                <div
                    className="
                        h-full
                        rounded-full
                        bg-[#00549a]
                        transition-all
                    "
                    style={{
                        width:
                            `${percentage}%`
                    }}
                />

            </div>

        </div>
    );
};


/* ============================================================
   MAIN REPORTS PAGE
   ============================================================ */

const Reports = () => {

    const navigate =
        useNavigate();


    /* ========================================================
       DATE RANGE
       ======================================================== */

    const [startDate, setStartDate] =
        useState(
            formatISODate(
                thirtyDaysAgo
            )
        );

    const [endDate, setEndDate] =
        useState(
            formatISODate(
                today
            )
        );


    const [activeTab, setActiveTab] =
        useState("overview");


    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    /* ========================================================
       ANALYTICS STATE
       ======================================================== */

    const [dashboard, setDashboard] =
        useState({});

    const [inventory, setInventory] =
        useState({});

    const [sales, setSales] =
        useState({});

    const [expenditure, setExpenditure] =
        useState({});

    const [supplier, setSupplier] =
        useState({});

    const [expiry, setExpiry] =
        useState({});

    const [turnover, setTurnover] =
        useState({});

    const [loss, setLoss] =
        useState({});

    const [returns, setReturns] =
        useState({});

    const [movement, setMovement] =
        useState({});


    /* ========================================================
       FETCH
       ======================================================== */

    const fetchReport =
        async (
            reportType
        ) => {

            const response =
                await fetch(
                    `${API_URL}`,
                    {
                        method:
                            "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body:
                            JSON.stringify({
                                reportType,
                                startDate,
                                endDate
                            })
                    }
                );


            const data =
                await response.json();


            if (
                !response.ok
            ) {

                throw new Error(
                    data?.error ||
                    data?.message ||
                    `Failed to load ${reportType}`
                );
            }


            return (
                data?.analysis ??
                data?.report ??
                data
            );
        };


    const loadAnalytics =
        async () => {

            try {

                setLoading(true);

                setError("");


                const results =
                    await Promise.all([
                        fetchReport(
                            "Dashboard Summary"
                        ),

                        fetchReport(
                            "Inventory Value"
                        ),

                        fetchReport(
                            "Sales Analysis"
                        ),

                        fetchReport(
                            "Monthly Expenditure"
                        ),

                        fetchReport(
                            "Supplier Performance"
                        ),

                        fetchReport(
                            "Expiry"
                        ),

                        fetchReport(
                            "Stock Turnover"
                        ),

                        fetchReport(
                            "Stock Loss Analysis"
                        ),

                        fetchReport(
                            "Returns Analysis"
                        ),

                        fetchReport(
                            "Stock Movement Analysis"
                        )
                    ]);


                setDashboard(
                    results[0] || {}
                );

                setInventory(
                    results[1] || {}
                );

                setSales(
                    results[2] || {}
                );

                setExpenditure(
                    results[3] || {}
                );

                setSupplier(
                    results[4] || {}
                );

                setExpiry(
                    results[5] || {}
                );

                setTurnover(
                    results[6] || {}
                );

                setLoss(
                    results[7] || {}
                );

                setReturns(
                    results[8] || {}
                );

                setMovement(
                    results[9] || {}
                );

            } catch (err) {

                console.error(
                    "Reports analytics error:",
                    err
                );

                setError(
                    err.message ||
                    "Unable to load report analytics."
                );

            } finally {

                setLoading(false);
            }
        };


    useEffect(() => {

        loadAnalytics();

    }, []);


    /* ========================================================
       DATE APPLY
       ======================================================== */

    const applyDates =
        () => {

            if (
                !startDate ||
                !endDate
            ) {

                setError(
                    "Please select both dates."
                );

                return;
            }


            if (
                startDate >
                endDate
            ) {

                setError(
                    "Start date cannot be after end date."
                );

                return;
            }


            loadAnalytics();
        };


    /* ========================================================
       REFRESH
       ======================================================== */

    const refresh =
        () => {

            loadAnalytics();
        };


    /* ========================================================
       DERIVED DATA
       ======================================================== */

    const monthlySales =
        Array.isArray(
            sales.monthly
        )
            ? sales.monthly
            : [];


    const monthlyExpenditure =
        Array.isArray(
            expenditure.months
        )
            ? expenditure.months
            : [];


    const topMedicines =
        Array.isArray(
            sales.topMedicines
        )
            ? sales.topMedicines
            : [];


    const customers =
        Array.isArray(
            sales.customers
        )
            ? sales.customers
            : [];


    const suppliers =
        Array.isArray(
            supplier.suppliers
        )
            ? supplier.suppliers
            : [];


    const expiryBatches =
        Array.isArray(
            expiry.batches
        )
            ? expiry.batches
            : [];


    const lowStockMedicines =
        Array.isArray(
            inventory.medicines
        )
            ? inventory.medicines.filter(
                  (medicine) =>
                      medicine.quantity <=
                      100
              )
            : [];


    const maxSales =
        Math.max(
            ...monthlySales.map(
                (row) =>
                    Number(
                        row.sales_value || 0
                    )
            ),
            1
        );


    const maxExpenditure =
        Math.max(
            ...monthlyExpenditure.map(
                (row) =>
                    Number(
                        row.expenditure || 0
                    )
            ),
            1
        );


    const maxMedicineSales =
        Math.max(
            ...topMedicines.map(
                (row) =>
                    Number(
                        row.units_sold || 0
                    )
            ),
            1
        );


    const maxSupplierValue =
        Math.max(
            ...suppliers.map(
                (row) =>
                    Number(
                        row.total_order_value || 0
                    )
            ),
            1
        );


    const totalPayment =
        Number(
            sales?.payments?.cash || 0
        ) +
        Number(
            sales?.payments?.card || 0
        ) +
        Number(
            sales?.payments?.wallet || 0
        );


    /* ========================================================
       REPORT TABS
       ======================================================== */

    const tabs = [
        {
            id: "overview",
            label: "Overview"
        },
        {
            id: "inventory",
            label: "Inventory"
        },
        {
            id: "sales",
            label: "Sales"
        },
        {
            id: "procurement",
            label: "Procurement"
        },
        {
            id: "risk",
            label: "Risk & Loss"
        }
    ];


    /* ========================================================
       RENDER
       ======================================================== */

    return (
        <div
            className="
                min-h-screen
                bg-[#f7f8fc]
                text-[#172033]
            "
        >

            {/* ==================================================
                HEADER
            ================================================== */}

            <header
                className="
                    flex
                    min-h-[68px]
                    flex-wrap
                    items-center
                    gap-3
                    border-b
                    border-[#e3e7ee]
                    bg-white
                    px-5
                    py-3
                "
            >

                <div>

                    <h1 className="text-[18px] font-semibold text-[#17233c]">
                        Reports & Analytics
                    </h1>

                    <p className="mt-0.5 text-[9px] text-[#7d8798]">
                        Operational, inventory, sales and procurement analysis
                    </p>

                </div>


                <div className="ml-auto flex flex-wrap items-center gap-2">

                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) =>
                            setStartDate(
                                e.target.value
                            )
                        }
                        className="
                            h-8
                            rounded-md
                            border
                            border-[#dce2ea]
                            bg-white
                            px-2
                            text-[10px]
                            text-[#344054]
                            outline-none
                        "
                    />

                    <span className="text-[10px] text-[#8b94a5]">
                        to
                    </span>

                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) =>
                            setEndDate(
                                e.target.value
                            )
                        }
                        className="
                            h-8
                            rounded-md
                            border
                            border-[#dce2ea]
                            bg-white
                            px-2
                            text-[10px]
                            text-[#344054]
                            outline-none
                        "
                    />

                    <button
                        type="button"
                        onClick={applyDates}
                        className="
                            h-8
                            rounded-md
                            bg-[#00549a]
                            px-3
                            text-[10px]
                            font-medium
                            text-white
                            transition
                            hover:bg-[#00457f]
                        "
                    >
                        Apply
                    </button>

                    <button
                        type="button"
                        onClick={refresh}
                        className="
                            h-8
                            rounded-md
                            border
                            border-[#dce2ea]
                            bg-white
                            px-3
                            text-[10px]
                            font-medium
                            text-[#344054]
                            hover:bg-[#f5f7fa]
                        "
                    >
                        ↻ Refresh
                    </button>

                </div>

            </header>


            {/* ==================================================
                MAIN
            ================================================== */}

            <main
                className="
                    mx-auto
                    w-full
                    max-w-[1400px]
                    px-5
                    py-5
                "
            >

                {/* DATE INFO */}

                <div className="mb-4 flex items-center justify-between">

                    <div>

                        <p className="text-[10px] text-[#7d8798]">
                            Analysis period
                        </p>

                        <p className="text-[11px] font-medium text-[#344054]">
                            {formatDate(startDate)}
                            {" — "}
                            {formatDate(endDate)}
                        </p>

                    </div>

                    {error && (
                        <div className="rounded-md border border-[#f2c4c4] bg-[#fff5f5] px-3 py-2 text-[10px] text-[#b42318]">
                            {error}
                        </div>
                    )}

                </div>


                {/* ==================================================
                    KPI CARDS
                ================================================== */}

                <div
                    className="
                        grid
                        grid-cols-1
                        gap-3
                        sm:grid-cols-2
                        lg:grid-cols-4
                        xl:grid-cols-8
                    "
                >

                    <KpiCard
                        label="Inventory Value"
                        value={formatMoney(
                            dashboard.inventoryValue
                        )}
                        sub={`${formatNumber(
                            dashboard.totalUnits
                        )} units`}
                        icon="R"
                    />

                    <KpiCard
                        label="Sales"
                        value={formatMoney(
                            dashboard.totalSales
                        )}
                        sub={`${formatNumber(
                            dashboard.transactions
                        )} customer transactions`}
                        icon="S"
                    />

                    <KpiCard
                        label="Units Sold"
                        value={formatNumber(
                            dashboard.unitsSold
                        )}
                        sub="Customer sales"
                        icon="U"
                    />

                    <KpiCard
                        label="Critical Stock"
                        value={formatNumber(
                            dashboard.criticalStock
                        )}
                        sub="50 units or less"
                        icon="!"
                        danger={
                            Number(
                                dashboard.criticalStock
                            ) > 0
                        }
                    />

                    <KpiCard
                        label="Low Stock"
                        value={formatNumber(
                            dashboard.lowStock
                        )}
                        sub="51–100 units"
                        icon="↓"
                        danger={
                            Number(
                                dashboard.lowStock
                            ) > 0
                        }
                    />

                    <KpiCard
                        label="Expiring"
                        value={formatNumber(
                            dashboard.expiringWithin30
                        )}
                        sub="Within 30 days"
                        icon="!"
                        danger={
                            Number(
                                dashboard.expiringWithin30
                            ) > 0
                        }
                    />

                    <KpiCard
                        label="Turnover"
                        value={
                            Number(
                                dashboard.turnoverRatio ||
                                0
                            ).toFixed(2)
                        }
                        sub="Units sold / current units"
                        icon="↻"
                    />

                    <KpiCard
                        label="Suppliers"
                        value={formatNumber(
                            dashboard.suppliers
                        )}
                        sub="Registered suppliers"
                        icon="P"
                    />

                </div>


                {/* ==================================================
                    TABS
                ================================================== */}

                <div
                    className="
                        mt-5
                        flex
                        gap-1
                        overflow-x-auto
                        rounded-lg
                        border
                        border-[#e2e7ef]
                        bg-white
                        p-1
                    "
                >

                    {tabs.map(
                        (tab) => (

                            <button
                                key={tab.id}
                                type="button"
                                onClick={() =>
                                    setActiveTab(
                                        tab.id
                                    )
                                }
                                className={`
                                    whitespace-nowrap
                                    rounded-md
                                    px-4
                                    py-2
                                    text-[10px]
                                    font-medium
                                    transition
                                    ${
                                        activeTab ===
                                        tab.id
                                            ? "bg-[#00549a] text-white"
                                            : "text-[#667085] hover:bg-[#f3f6fa]"
                                    }
                                `}
                            >
                                {tab.label}
                            </button>

                        )
                    )}

                </div>


                {/* ==================================================
                    LOADING
                ================================================== */}

                {loading ? (

                    <div
                        className="
                            mt-5
                            rounded-xl
                            border
                            border-[#e2e7ef]
                            bg-white
                            py-20
                            text-center
                        "
                    >

                        <div className="text-[12px] font-medium text-[#344054]">
                            Loading MediStock analytics...
                        </div>

                        <div className="mt-1 text-[9px] text-[#98a2b3]">
                            Reading inventory, transactions, sales and procurement data.
                        </div>

                    </div>

                ) : (

                    <div className="mt-5 space-y-4">


                        {/* ==================================================
                            OVERVIEW
                        ================================================== */}

                        {activeTab ===
                            "overview" && (

                            <>

                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        lg:grid-cols-2
                                    "
                                >

                                    {/* SALES TREND */}

                                    <Section
                                        title="Sales Trend"
                                        description="Customer sales revenue across the selected period"
                                    >

                                        {monthlySales.length ===
                                        0 ? (

                                            <EmptyState
                                                message="No customer sales were recorded during this period."
                                            />

                                        ) : (

                                            <div className="space-y-2">

                                                {monthlySales.map(
                                                    (
                                                        row,
                                                        index
                                                    ) => (

                                                        <Bar
                                                            key={
                                                                `${row.month}-${index}`
                                                            }
                                                            label={
                                                                row.month
                                                            }
                                                            value={
                                                                row.sales_value
                                                            }
                                                            max={
                                                                maxSales
                                                            }
                                                            displayValue={formatMoney(
                                                                row.sales_value
                                                            )}
                                                        />

                                                    )
                                                )}

                                            </div>

                                        )}

                                    </Section>


                                    {/* PURCHASE EXPENDITURE */}

                                    <Section
                                        title="Monthly Expenditure"
                                        description="Purchase order expenditure by month"
                                        right={
                                            <span className="text-[11px] font-semibold text-[#17233c]">
                                                {formatMoney(
                                                    expenditure.totalExpenditure
                                                )}
                                            </span>
                                        }
                                    >

                                        {monthlyExpenditure.length ===
                                        0 ? (

                                            <EmptyState
                                                message="No purchase expenditure was recorded during this period."
                                            />

                                        ) : (

                                            <div>

                                                {monthlyExpenditure.map(
                                                    (
                                                        row,
                                                        index
                                                    ) => (

                                                        <Bar
                                                            key={
                                                                `${row.month}-${index}`
                                                            }
                                                            label={
                                                                row.month
                                                            }
                                                            value={
                                                                row.expenditure
                                                            }
                                                            max={
                                                                maxExpenditure
                                                            }
                                                            displayValue={formatMoney(
                                                                row.expenditure
                                                            )}
                                                        />

                                                    )
                                                )}

                                            </div>

                                        )}

                                    </Section>

                                </div>


                                {/* PAYMENT + TURNOVER */}

                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        lg:grid-cols-3
                                    "
                                >

                                    <Section
                                        title="Payment Analysis"
                                        description="How customer sales were settled"
                                    >

                                        <div className="space-y-3">

                                            <Bar
                                                label="Cash"
                                                value={
                                                    sales?.payments?.cash
                                                }
                                                max={
                                                    Math.max(
                                                        totalPayment,
                                                        1
                                                    )
                                                }
                                                displayValue={formatMoney(
                                                    sales?.payments?.cash
                                                )}
                                            />

                                            <Bar
                                                label="Card"
                                                value={
                                                    sales?.payments?.card
                                                }
                                                max={
                                                    Math.max(
                                                        totalPayment,
                                                        1
                                                    )
                                                }
                                                displayValue={formatMoney(
                                                    sales?.payments?.card
                                                )}
                                            />

                                            <Bar
                                                label="Wallet"
                                                value={
                                                    sales?.payments?.wallet
                                                }
                                                max={
                                                    Math.max(
                                                        totalPayment,
                                                        1
                                                    )
                                                }
                                                displayValue={formatMoney(
                                                    sales?.payments?.wallet
                                                )}
                                            />

                                            <div className="grid grid-cols-2 gap-2 pt-2">

                                                <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                    <p className="text-[9px] text-[#8993a5]">
                                                        Change Given
                                                    </p>

                                                    <p className="mt-1 text-[13px] font-semibold text-[#17233c]">
                                                        {formatMoney(
                                                            sales?.payments?.change
                                                        )}
                                                    </p>

                                                </div>

                                                <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                    <p className="text-[9px] text-[#8993a5]">
                                                        Outstanding
                                                    </p>

                                                    <p className="mt-1 text-[13px] font-semibold text-[#17233c]">
                                                        {formatMoney(
                                                            sales?.payments?.outstanding
                                                        )}
                                                    </p>

                                                </div>

                                            </div>

                                        </div>

                                    </Section>


                                    <Section
                                        title="Stock Turnover"
                                        description="Movement of inventory relative to current stock"
                                    >

                                        <div className="grid grid-cols-2 gap-3">

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Turnover Ratio
                                                </p>

                                                <p className="mt-2 text-[22px] font-semibold text-[#17233c]">
                                                    {Number(
                                                        turnover.turnoverRatio ||
                                                        0
                                                    ).toFixed(2)}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Days of Stock
                                                </p>

                                                <p className="mt-2 text-[22px] font-semibold text-[#17233c]">
                                                    {formatNumber(
                                                        turnover.estimatedDaysOfStock
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                        <div className="mt-3 grid grid-cols-2 gap-3">

                                            <div>

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Units Sold
                                                </p>

                                                <p className="mt-1 text-[12px] font-semibold text-[#344054]">
                                                    {formatNumber(
                                                        turnover.unitsSold
                                                    )}
                                                </p>

                                            </div>

                                            <div>

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Current Units
                                                </p>

                                                <p className="mt-1 text-[12px] font-semibold text-[#344054]">
                                                    {formatNumber(
                                                        turnover.currentUnits
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                        <p className="mt-4 text-[9px] leading-4 text-[#8993a5]">
                                            {turnover.turnoverNote}
                                        </p>

                                    </Section>


                                    <Section
                                        title="Stock Health"
                                        description="Current stock classification"
                                    >

                                        <div className="space-y-3">

                                            <Bar
                                                label="Normal"
                                                value={
                                                    inventory.normalStock
                                                }
                                                max={
                                                    Math.max(
                                                        inventory.totalMedicines,
                                                        1
                                                    )
                                                }
                                            />

                                            <Bar
                                                label="Low Stock"
                                                value={
                                                    inventory.lowStock
                                                }
                                                max={
                                                    Math.max(
                                                        inventory.totalMedicines,
                                                        1
                                                    )
                                                }
                                            />

                                            <Bar
                                                label="Critical"
                                                value={
                                                    inventory.criticalStock
                                                }
                                                max={
                                                    Math.max(
                                                        inventory.totalMedicines,
                                                        1
                                                    )
                                                }
                                            />

                                        </div>

                                        <div className="mt-4 grid grid-cols-3 gap-2 text-center">

                                            <div className="rounded-lg bg-[#f3faf6] p-2">

                                                <p className="text-[9px] text-[#5d806b]">
                                                    Normal
                                                </p>

                                                <p className="mt-1 text-[14px] font-semibold text-[#227a45]">
                                                    {formatNumber(
                                                        inventory.normalStock
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#fff9eb] p-2">

                                                <p className="text-[9px] text-[#927229]">
                                                    Low
                                                </p>

                                                <p className="mt-1 text-[14px] font-semibold text-[#9a6a00]">
                                                    {formatNumber(
                                                        inventory.lowStock
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#fff3f3] p-2">

                                                <p className="text-[9px] text-[#9b4a4a]">
                                                    Critical
                                                </p>

                                                <p className="mt-1 text-[14px] font-semibold text-[#c62828]">
                                                    {formatNumber(
                                                        inventory.criticalStock
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                    </Section>

                                </div>

                            </>

                        )}


                        {/* ==================================================
                            INVENTORY
                        ================================================== */}

                        {activeTab ===
                            "inventory" && (

                            <>

                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        lg:grid-cols-2
                                    "
                                >

                                    <Section
                                        title="Inventory Valuation"
                                        description="Current stock quantity multiplied by medicine unit price"
                                        right={
                                            <span className="text-[13px] font-semibold text-[#17233c]">
                                                {formatMoney(
                                                    inventory.inventoryValue
                                                )}
                                            </span>
                                        }
                                    >

                                        <div className="grid grid-cols-2 gap-3">

                                            <div className="rounded-lg border border-[#edf0f5] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Medicines
                                                </p>

                                                <p className="mt-1 text-[18px] font-semibold text-[#17233c]">
                                                    {formatNumber(
                                                        inventory.totalMedicines
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg border border-[#edf0f5] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Units
                                                </p>

                                                <p className="mt-1 text-[18px] font-semibold text-[#17233c]">
                                                    {formatNumber(
                                                        inventory.totalUnits
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                    </Section>


                                    <Section
                                        title="Low Stock Analysis"
                                        description="Medicines requiring attention using MediStock stock rules"
                                    >

                                        {lowStockMedicines.length ===
                                        0 ? (

                                            <EmptyState
                                                message="No medicines are currently at or below 100 units."
                                            />

                                        ) : (

                                            <div className="overflow-x-auto">

                                                <table className="w-full text-left">

                                                    <thead>

                                                        <tr className="border-b border-[#edf0f5]">

                                                            <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                                Medicine
                                                            </th>

                                                            <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                                Units
                                                            </th>

                                                            <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                                Status
                                                            </th>

                                                        </tr>

                                                    </thead>

                                                    <tbody>

                                                        {lowStockMedicines
                                                            .sort(
                                                                (
                                                                    a,
                                                                    b
                                                                ) =>
                                                                    a.quantity -
                                                                    b.quantity
                                                            )
                                                            .slice(
                                                                0,
                                                                12
                                                            )
                                                            .map(
                                                                (
                                                                    medicine
                                                                ) => (

                                                                    <tr
                                                                        key={
                                                                            medicine.medicine_id
                                                                        }
                                                                        className="border-b border-[#f0f2f6]"
                                                                    >

                                                                        <td className="py-2 text-[10px] font-medium text-[#344054]">
                                                                            {
                                                                                medicine.medicine_name
                                                                            }
                                                                        </td>

                                                                        <td className="py-2 text-[10px] text-[#667085]">
                                                                            {formatNumber(
                                                                                medicine.quantity
                                                                            )}
                                                                        </td>

                                                                        <td className="py-2">

                                                                            <span
                                                                                className={`
                                                                                    rounded-full
                                                                                    px-2
                                                                                    py-1
                                                                                    text-[8px]
                                                                                    font-semibold
                                                                                    ${
                                                                                        medicine.status ===
                                                                                        "Critical"
                                                                                            ? "bg-[#fff0f0] text-[#c62828]"
                                                                                            : "bg-[#fff8e6] text-[#9a6a00]"
                                                                                    }
                                                                                `}
                                                                            >
                                                                                {
                                                                                    medicine.status
                                                                                }
                                                                            </span>

                                                                        </td>

                                                                    </tr>

                                                                )
                                                            )}

                                                    </tbody>

                                                </table>

                                            </div>

                                        )}

                                    </Section>

                                </div>


                                <Section
                                    title="Expiry Risk"
                                    description="Medicine batches approaching or past their expiry dates"
                                >

                                    {expiryBatches.length ===
                                    0 ? (

                                        <EmptyState
                                            message="No batch expiry data is available."
                                        />

                                    ) : (

                                        <div className="overflow-x-auto">

                                            <table className="w-full text-left">

                                                <thead>

                                                    <tr className="border-b border-[#edf0f5]">

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Medicine
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Batch
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Expiry
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Units
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Status
                                                        </th>

                                                    </tr>

                                                </thead>

                                                <tbody>

                                                    {expiryBatches
                                                        .filter(
                                                            (
                                                                row
                                                            ) =>
                                                                row.status !==
                                                                "Safe"
                                                        )
                                                        .slice(
                                                            0,
                                                            15
                                                        )
                                                        .map(
                                                            (
                                                                row
                                                            ) => (

                                                                <tr
                                                                    key={
                                                                        row.batch_id
                                                                    }
                                                                    className="border-b border-[#f0f2f6]"
                                                                >

                                                                    <td className="py-2 text-[10px] font-medium text-[#344054]">
                                                                        {
                                                                            row.medicine_name
                                                                        }
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {
                                                                            row.batch_number ||
                                                                            "-"
                                                                        }
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {formatDate(
                                                                            row.expiry_date
                                                                        )}
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {formatNumber(
                                                                            row.quantity
                                                                        )}
                                                                    </td>

                                                                    <td className="py-2">

                                                                        <span
                                                                            className={`
                                                                                rounded-full
                                                                                px-2
                                                                                py-1
                                                                                text-[8px]
                                                                                font-semibold
                                                                                ${
                                                                                    row.status ===
                                                                                    "Expired"
                                                                                        ? "bg-[#fff0f0] text-[#c62828]"
                                                                                        : row.status ===
                                                                                          "Within 30 Days"
                                                                                        ? "bg-[#fff8e6] text-[#9a6a00]"
                                                                                        : "bg-[#eef5ff] text-[#00549a]"
                                                                                }
                                                                            `}
                                                                        >
                                                                            {
                                                                                row.status
                                                                            }
                                                                        </span>

                                                                    </td>

                                                                </tr>

                                                            )
                                                        )}

                                                </tbody>

                                            </table>

                                        </div>

                                    )}

                                </Section>

                            </>

                        )}


                        {/* ==================================================
                            SALES
                        ================================================== */}

                        {activeTab ===
                            "sales" && (

                            <>

                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        lg:grid-cols-2
                                    "
                                >

                                    <Section
                                        title="Top-Selling Medicines"
                                        description="Medicines generating the highest unit sales"
                                    >

                                        {topMedicines.length ===
                                        0 ? (

                                            <EmptyState
                                                message="No customer medicine sales were recorded."
                                            />

                                        ) : (

                                            topMedicines.map(
                                                (
                                                    medicine
                                                ) => (

                                                    <Bar
                                                        key={
                                                            medicine.medicine_id
                                                        }
                                                        label={
                                                            medicine.medicine_name
                                                        }
                                                        value={
                                                            medicine.units_sold
                                                        }
                                                        max={
                                                            maxMedicineSales
                                                        }
                                                        displayValue={`${formatNumber(
                                                            medicine.units_sold
                                                        )} units`}
                                                    />

                                                )
                                            )

                                        )}

                                    </Section>


                                    <Section
                                        title="Customer Sales Summary"
                                        description="Revenue generated from customer purchases"
                                    >

                                        <div className="grid grid-cols-2 gap-3">

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Revenue
                                                </p>

                                                <p className="mt-1 text-[18px] font-semibold text-[#17233c]">
                                                    {formatMoney(
                                                        sales?.summary?.totalSales
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Average Sale
                                                </p>

                                                <p className="mt-1 text-[18px] font-semibold text-[#17233c]">
                                                    {formatMoney(
                                                        sales?.summary?.averageSale
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Transactions
                                                </p>

                                                <p className="mt-1 text-[18px] font-semibold text-[#17233c]">
                                                    {formatNumber(
                                                        sales?.summary?.totalTransactions
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Units Sold
                                                </p>

                                                <p className="mt-1 text-[18px] font-semibold text-[#17233c]">
                                                    {formatNumber(
                                                        sales?.summary?.totalUnits
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                    </Section>

                                </div>


                                <Section
                                    title="Customer Analysis"
                                    description="Customers ranked by purchases during the selected period"
                                >

                                    {customers.length ===
                                    0 ? (

                                        <EmptyState
                                            message="No customer purchases were recorded during this period."
                                        />

                                    ) : (

                                        <div className="overflow-x-auto">

                                            <table className="w-full text-left">

                                                <thead>

                                                    <tr className="border-b border-[#edf0f5]">

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Customer
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Purchases
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Units
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Spent
                                                        </th>

                                                    </tr>

                                                </thead>

                                                <tbody>

                                                    {customers.map(
                                                        (
                                                            customer
                                                        ) => (

                                                            <tr
                                                                key={
                                                                    customer.customer_id
                                                                }
                                                                className="border-b border-[#f0f2f6]"
                                                            >

                                                                <td className="py-2">

                                                                    <p className="text-[10px] font-medium text-[#344054]">
                                                                        {
                                                                            customer.customer_name
                                                                        }
                                                                    </p>

                                                                    <p className="text-[8px] text-[#98a2b3]">
                                                                        {
                                                                            customer.email
                                                                        }
                                                                    </p>

                                                                </td>

                                                                <td className="py-2 text-[10px] text-[#667085]">
                                                                    {formatNumber(
                                                                        customer.purchases
                                                                    )}
                                                                </td>

                                                                <td className="py-2 text-[10px] text-[#667085]">
                                                                    {formatNumber(
                                                                        customer.units_purchased
                                                                    )}
                                                                </td>

                                                                <td className="py-2 text-[10px] font-medium text-[#17233c]">
                                                                    {formatMoney(
                                                                        customer.total_spent
                                                                    )}
                                                                </td>

                                                            </tr>

                                                        )
                                                    )}

                                                </tbody>

                                            </table>

                                        </div>

                                    )}

                                </Section>

                            </>

                        )}


                        {/* ==================================================
                            PROCUREMENT
                        ================================================== */}

                        {activeTab ===
                            "procurement" && (

                            <>

                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        lg:grid-cols-2
                                    "
                                >

                                    <Section
                                        title="Supplier Performance"
                                        description="Purchase orders received relative to total orders"
                                    >

                                        {suppliers.length ===
                                        0 ? (

                                            <EmptyState
                                                message="No supplier purchase-order data is available."
                                            />

                                        ) : (

                                            suppliers.slice(
                                                0,
                                                10
                                            ).map(
                                                (
                                                    row
                                                ) => (

                                                    <div
                                                        key={
                                                            row.supplier_id
                                                        }
                                                        className="mb-4"
                                                    >

                                                        <div className="mb-1 flex items-center justify-between">

                                                            <span className="text-[10px] font-medium text-[#344054]">
                                                                {
                                                                    row.supplier_name
                                                                }
                                                            </span>

                                                            <span className="text-[10px] font-semibold text-[#17233c]">
                                                                {Number(
                                                                    row.performance_rate ||
                                                                    0
                                                                ).toFixed(
                                                                    1
                                                                )}
                                                                %
                                                            </span>

                                                        </div>

                                                        <div className="h-2 overflow-hidden rounded-full bg-[#edf1f6]">

                                                            <div
                                                                className="h-full rounded-full bg-[#00549a]"
                                                                style={{
                                                                    width:
                                                                        `${Math.min(
                                                                            100,
                                                                            Number(
                                                                                row.performance_rate ||
                                                                                0
                                                                            )
                                                                        )}%`
                                                                }}
                                                            />

                                                        </div>

                                                        <div className="mt-1 flex justify-between text-[8px] text-[#98a2b3]">

                                                            <span>
                                                                {
                                                                    row.received_orders
                                                                }
                                                                {" / "}
                                                                {
                                                                    row.total_orders
                                                                }
                                                                {" received"}
                                                            </span>

                                                            <span>
                                                                {formatMoney(
                                                                    row.total_order_value
                                                                )}
                                                            </span>

                                                        </div>

                                                    </div>

                                                )
                                            )

                                        )}

                                    </Section>


                                    <Section
                                        title="Purchasing Expenditure"
                                        description="Total value committed through purchase orders"
                                        right={
                                            <span className="text-[13px] font-semibold text-[#17233c]">
                                                {formatMoney(
                                                    expenditure.totalExpenditure
                                                )}
                                            </span>
                                        }
                                    >

                                        <div className="grid grid-cols-2 gap-3">

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Purchase Orders
                                                </p>

                                                <p className="mt-1 text-[20px] font-semibold text-[#17233c]">
                                                    {formatNumber(
                                                        expenditure.totalOrders
                                                    )}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#f7f9fc] p-3">

                                                <p className="text-[9px] text-[#8993a5]">
                                                    Expenditure
                                                </p>

                                                <p className="mt-1 text-[20px] font-semibold text-[#17233c]">
                                                    {formatMoney(
                                                        expenditure.totalExpenditure
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                        <div className="mt-5">

                                            {monthlyExpenditure.map(
                                                (
                                                    row,
                                                    index
                                                ) => (

                                                    <Bar
                                                        key={
                                                            `${row.month}-${index}`
                                                        }
                                                        label={
                                                            row.month
                                                        }
                                                        value={
                                                            row.expenditure
                                                        }
                                                        max={
                                                            maxExpenditure
                                                        }
                                                        displayValue={formatMoney(
                                                            row.expenditure
                                                        )}
                                                    />

                                                )
                                            )}

                                        </div>

                                    </Section>

                                </div>

                            </>

                        )}


                        {/* ==================================================
                            RISK / LOSS
                        ================================================== */}

                        {activeTab ===
                            "risk" && (

                            <>

                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        md:grid-cols-2
                                        xl:grid-cols-4
                                    "
                                >

                                    <KpiCard
                                        label="Expired Batches"
                                        value={formatNumber(
                                            expiry.expired?.length
                                        )}
                                        sub="Past expiry date"
                                        icon="!"
                                        danger={
                                            Number(
                                                expiry.expired?.length
                                            ) > 0
                                        }
                                    />

                                    <KpiCard
                                        label="Expiring Soon"
                                        value={formatNumber(
                                            expiry.within30?.length
                                        )}
                                        sub="Within 30 days"
                                        icon="!"
                                        danger={
                                            Number(
                                                expiry.within30?.length
                                            ) > 0
                                        }
                                    />

                                    <KpiCard
                                        label="Stock Loss"
                                        value={formatMoney(
                                            loss.totalLossValue
                                        )}
                                        sub={`${formatNumber(
                                            loss.totalLossUnits
                                        )} units`}
                                        icon="L"
                                        danger={
                                            Number(
                                                loss.totalLossValue
                                            ) > 0
                                        }
                                    />

                                    <KpiCard
                                        label="Returns"
                                        value={formatNumber(
                                            Array.isArray(
                                                returns.returns
                                            )
                                                ? returns.returns.reduce(
                                                      (
                                                          sum,
                                                          row
                                                      ) =>
                                                          sum +
                                                          Number(
                                                              row.units ||
                                                              0
                                                          ),
                                                      0
                                                  )
                                                : 0
                                        )}
                                        sub="Returned units"
                                        icon="↩"
                                    />

                                </div>


                                <div
                                    className="
                                        grid
                                        grid-cols-1
                                        gap-4
                                        lg:grid-cols-2
                                    "
                                >

                                    <Section
                                        title="Stock Loss Analysis"
                                        description="Damaged and expired inventory losses"
                                    >

                                        <div className="grid grid-cols-2 gap-3">

                                            <div className="rounded-lg bg-[#fff7f7] p-4">

                                                <p className="text-[9px] text-[#9b4a4a]">
                                                    Damaged
                                                </p>

                                                <p className="mt-1 text-[17px] font-semibold text-[#c62828]">
                                                    {formatMoney(
                                                        loss.damagedValue
                                                    )}
                                                </p>

                                                <p className="mt-1 text-[9px] text-[#8993a5]">
                                                    {formatNumber(
                                                        loss.damagedUnits
                                                    )}
                                                    {" units"}
                                                </p>

                                            </div>

                                            <div className="rounded-lg bg-[#fff7f7] p-4">

                                                <p className="text-[9px] text-[#9b4a4a]">
                                                    Expired
                                                </p>

                                                <p className="mt-1 text-[17px] font-semibold text-[#c62828]">
                                                    {formatMoney(
                                                        loss.expiredValue
                                                    )}
                                                </p>

                                                <p className="mt-1 text-[9px] text-[#8993a5]">
                                                    {formatNumber(
                                                        loss.expiredUnits
                                                    )}
                                                    {" units"}
                                                </p>

                                            </div>

                                        </div>

                                    </Section>


                                    <Section
                                        title="Stock Movement"
                                        description="Units entering and leaving inventory through transactions"
                                    >

                                        {Array.isArray(
                                            movement.movements
                                        ) &&
                                        movement.movements.length >
                                            0 ? (

                                            movement.movements.map(
                                                (
                                                    row,
                                                    index
                                                ) => (

                                                    <Bar
                                                        key={
                                                            `${row.transaction_type}-${index}`
                                                        }
                                                        label={
                                                            row.transaction_type
                                                        }
                                                        value={
                                                            row.units
                                                        }
                                                        max={
                                                            Math.max(
                                                                ...movement.movements.map(
                                                                    (
                                                                        item
                                                                    ) =>
                                                                        Number(
                                                                            item.units ||
                                                                            0
                                                                        )
                                                                ),
                                                                1
                                                            )
                                                        }
                                                        displayValue={`${formatNumber(
                                                            row.units
                                                        )} units`}
                                                    />

                                                )
                                            )

                                        ) : (

                                            <EmptyState
                                                message="No stock movements were recorded during this period."
                                            />

                                        )}

                                    </Section>

                                </div>


                                <Section
                                    title="Expiry Detail"
                                    description="Batches requiring expiry management"
                                >

                                    {expiryBatches.filter(
                                        (
                                            row
                                        ) =>
                                            row.status !==
                                            "Safe"
                                    ).length ===
                                    0 ? (

                                        <EmptyState
                                            message="No expired or soon-to-expire batches were found."
                                        />

                                    ) : (

                                        <div className="overflow-x-auto">

                                            <table className="w-full text-left">

                                                <thead>

                                                    <tr className="border-b border-[#edf0f5]">

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Medicine
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Batch
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Expiry
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Days
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Units
                                                        </th>

                                                        <th className="pb-2 text-[9px] font-semibold text-[#7b8495]">
                                                            Status
                                                        </th>

                                                    </tr>

                                                </thead>

                                                <tbody>

                                                    {expiryBatches
                                                        .filter(
                                                            (
                                                                row
                                                            ) =>
                                                                row.status !==
                                                                "Safe"
                                                        )
                                                        .slice(
                                                            0,
                                                            20
                                                        )
                                                        .map(
                                                            (
                                                                row
                                                            ) => (

                                                                <tr
                                                                    key={
                                                                        row.batch_id
                                                                    }
                                                                    className="border-b border-[#f0f2f6]"
                                                                >

                                                                    <td className="py-2 text-[10px] font-medium text-[#344054]">
                                                                        {
                                                                            row.medicine_name
                                                                        }
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {
                                                                            row.batch_number ||
                                                                            "-"
                                                                        }
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {formatDate(
                                                                            row.expiry_date
                                                                        )}
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {formatNumber(
                                                                            row.days_to_expiry
                                                                        )}
                                                                    </td>

                                                                    <td className="py-2 text-[10px] text-[#667085]">
                                                                        {formatNumber(
                                                                            row.quantity
                                                                        )}
                                                                    </td>

                                                                    <td className="py-2">

                                                                        <span
                                                                            className={`
                                                                                rounded-full
                                                                                px-2
                                                                                py-1
                                                                                text-[8px]
                                                                                font-semibold
                                                                                ${
                                                                                    row.status ===
                                                                                    "Expired"
                                                                                        ? "bg-[#fff0f0] text-[#c62828]"
                                                                                        : "bg-[#fff8e6] text-[#9a6a00]"
                                                                                }
                                                                            `}
                                                                        >
                                                                            {
                                                                                row.status
                                                                            }
                                                                        </span>

                                                                    </td>

                                                                </tr>

                                                            )
                                                        )}

                                                </tbody>

                                            </table>

                                        </div>

                                    )}

                                </Section>

                            </>

                        )}

                    </div>

                )}

            </main>


            {/* ==================================================
                FOOTER
            ================================================== */}

            <footer
                className="
                    mt-5
                    border-t
                    border-[#e3e7ee]
                    bg-white
                    px-5
                    py-4
                "
            >

                <div
                    className="
                        mx-auto
                        flex
                        max-w-[1400px]
                        items-center
                        justify-between
                        text-[9px]
                        text-[#8993a5]
                    "
                >

                    <span>
                        MediStock IMS
                    </span>

                    <div className="flex gap-4">

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/support"
                                )
                            }
                            className="hover:text-[#00549a]"
                        >
                            Support
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/privacy"
                                )
                            }
                            className="hover:text-[#00549a]"
                        >
                            Privacy
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/terms"
                                )
                            }
                            className="hover:text-[#00549a]"
                        >
                            Terms
                        </button>

                    </div>

                </div>

            </footer>

        </div>
    );
};


export default Reports;