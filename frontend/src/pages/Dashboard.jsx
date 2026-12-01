import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../utils/api";
import { useNavigate } from "react-router-dom";


// =============================================================
// DASHBOARD
// =============================================================

const Dashboard = () => {

    const { user } = useAuth();

    const navigate = useNavigate();


    const API_URL =
        API_BASE_URL;


    const [stats, setStats] = useState({
        totalMedicines: 0,
        lowStock: 0,
        suppliers: 0,
        transactions: 0,
        healthy: 0,
        moderate: 0,
        critical: 0,
        expiringSoon: 0,
        expired: 0,
        requiresAction: 0,
        totalValue: 0
    });


    const [medicines, setMedicines] =
        useState([]);


    const [loading, setLoading] =
        useState(true);


    // =========================================================
    // SEARCH
    // =========================================================

    const [search, setSearch] =
        useState("");


    // =========================================================
    // TRANSACTIONS
    // =========================================================

    const [transactions, setTransactions] =
        useState([]);


    // =========================================================
    // NOTIFICATIONS
    // =========================================================

    const [notifications, setNotifications] =
        useState([]);


    const [showNotifications, setShowNotifications] =
        useState(false);


    // =========================================================
    // INVENTORY PERIOD
    // =========================================================

    const [inventoryPeriod, setInventoryPeriod] =
        useState("1W");


    // =========================================================
    // ACTION MESSAGE
    // =========================================================

    const [actionMessage, setActionMessage] =
        useState("");


    // =========================================================
    // SELECTED TRANSACTION
    // =========================================================

    const [selectedTransaction, setSelectedTransaction] =
        useState(null);


    // =========================================================
    // GET MEDICINE EXPIRY DATE
    // =========================================================

    const getExpiryDate = (
        medicine
    ) => {

        const expiry =
            medicine.expiry_date ??
            medicine.expiryDate ??
            medicine.expiry ??
            medicine.batch_expiry_date ??
            medicine.expiration_date ??
            null;


        if (!expiry) {
            return null;
        }


        const date =
            new Date(expiry);


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return null;
        }


        return date;
    };


    // =========================================================
    // GET MEDICINE QUANTITY
    // =========================================================

    const getMedicineQuantity = (
        medicine
    ) => {

        return Number(
            medicine.current_quantity ??
            medicine.quantity ??
            medicine.current_stock ??
            medicine.stock_quantity ??
            medicine.stock_level ??
            0
        );
    };


    // =========================================================
    // GET REORDER LEVEL
    // =========================================================

    const getReorderLevel = (
        medicine
    ) => {

        return Number(
            medicine.reorder_level ??
            medicine.reorderLevel ??
            10
        );
    };


    // =========================================================
    // GET STOCK STATUS
    // =========================================================
    //
    // 0 - 50     = Critical
    // 51 - 100   = Low
    // 101+       = Normal
    // =========================================================

    const getStockStatus = (
        medicine
    ) => {

        const quantity =
            getMedicineQuantity(
                medicine
            );


        if (
            quantity <= 50
        ) {

            return "Critical";
        }


        if (
            quantity <= 100
        ) {

            return "Low";
        }


        return "Normal";
    };


    // =========================================================
    // GET MEDICINE NAME
    // =========================================================

    const getMedicineName = (
        medicine
    ) => {

        return (
            medicine.medicine_name ??
            medicine.name ??
            medicine.medicine ??
            medicine.item_name ??
            "Unknown Medicine"
        );
    };


    // =========================================================
    // GET MEDICINE UNIT VALUE
    // =========================================================

    const getMedicineUnitValue = (
        medicine
    ) => {

        return Number(
            medicine.unit_price ??
            medicine.cost_price ??
            medicine.purchase_price ??
            medicine.price ??
            medicine.selling_price ??
            0
        ) || 0;
    };


    // =========================================================
    // FORMAT INVENTORY VALUE
    // =========================================================

    const formatInventoryValue = (
        value
    ) => {

        const amount =
            Number(value) || 0;


        if (
            amount >= 1000000
        ) {

            return `R${(
                amount /
                1000000
            ).toFixed(1)}M`;
        }


        if (
            amount >= 1000
        ) {

            return `R${(
                amount /
                1000
            ).toFixed(1)}K`;
        }


        return `R${amount.toFixed(0)}`;
    };


    // =========================================================
    // GET TRANSACTION QUANTITY
    // =========================================================

    const getTransactionQuantity = (
        transaction
    ) => {

        return Number(
            transaction.quantity ??
            transaction.quantity_changed ??
            transaction.units ??
            transaction.stock_quantity ??
            0
        ) || 0;
    };


    // =========================================================
    // GET TRANSACTION DATE
    // =========================================================

    const getTransactionDate = (
        transaction
    ) => {

        const value =
            transaction.created_at ??
            transaction.transaction_date ??
            transaction.date ??
            transaction.createdAt ??
            null;


        if (!value) {
            return null;
        }


        const date =
            new Date(value);


        return Number.isNaN(
            date.getTime()
        )
            ? null
            : date;
    };


    // =========================================================
    // GET TRANSACTION LABEL
    // =========================================================

    const getTransactionType = (
        transaction
    ) => {

        return String(
            transaction.type ??
            transaction.transaction_type ??
            transaction.transactionType ??
            "Transaction"
        );
    };


    // =========================================================
    // GET TRANSACTION MEDICINE
    // =========================================================

    const getTransactionMedicine = (
        transaction
    ) => {

        return (
            transaction.medicine_name ??
            transaction.medicine ??
            transaction.item ??
            transaction.item_name ??
            "Medicine"
        );
    };


    // =========================================================
    // GET EXPIRY STATUS
    // =========================================================

    const getExpiryStatus = (
        medicine
    ) => {

        const expiryDate =
            getExpiryDate(
                medicine
            );


        if (!expiryDate) {
            return null;
        }


        const today =
            new Date();


        today.setHours(
            0,
            0,
            0,
            0
        );


        const expiry =
            new Date(
                expiryDate
            );


        expiry.setHours(
            0,
            0,
            0,
            0
        );


        const difference =
            expiry.getTime() -
            today.getTime();


        const daysRemaining =
            Math.ceil(
                difference /
                (
                    1000 *
                    60 *
                    60 *
                    24
                )
            );


        if (
            daysRemaining < 0
        ) {

            return {
                status:
                    "expired",
                days:
                    daysRemaining
            };
        }


        if (
            daysRemaining <= 7
        ) {

            return {
                status:
                    "expiring",
                days:
                    daysRemaining
            };
        }


        return {
            status:
                "valid",
            days:
                daysRemaining
        };
    };


    // =========================================================
    // GET ACTIONS FOR MEDICINE
    // =========================================================

    const getMedicineActions = (
        medicine
    ) => {

        const actions = [];


        const quantity =
            getMedicineQuantity(
                medicine
            );


        const expiryStatus =
            getExpiryStatus(
                medicine
            );


        if (
            quantity <= 100
        ) {

            actions.push({
                type:
                    "stock",

                label:
                    quantity <= 50
                        ? "Critical Stock"
                        : "Low Stock"
            });
        }


        if (
            expiryStatus?.status ===
            "expired"
        ) {

            actions.push({
                type:
                    "expired",

                label:
                    "Expired"
            });
        }


        if (
            expiryStatus?.status ===
            "expiring"
        ) {

            actions.push({
                type:
                    "expiry",

                label:
                    "Expiring Soon"
            });
        }


        return actions;
    };


    // =========================================================
    // GET AUTH HEADERS
    // =========================================================

    const getAuthHeaders = () => {

        const token =
            localStorage.getItem(
                "token"
            ) ||
            localStorage.getItem(
                "authToken"
            );


        return token
            ? {
                Authorization:
                    `Bearer ${token}`
            }
            : {};
    };


    // =========================================================
    // FETCH DATABASE NOTIFICATIONS
    // =========================================================

    const fetchNotifications = async () => {

        try {

            const response =
                await fetch(
                    `${API_URL}/notifications`,
                    {
                        headers:
                            getAuthHeaders()
                    }
                );


            if (
                !response.ok
            ) {

                return [];
            }


            const data =
                await response.json();


            const list =
                Array.isArray(data)
                    ? data
                    : Array.isArray(
                        data.notifications
                    )
                        ? data.notifications
                        : [];


            return list.map(
                (
                    notification,
                    index
                ) => {

                    const type =
                        String(
                            notification.notification_type ??
                            notification.type ??
                            "order"
                        ).toLowerCase();


                    const priority =
                        String(
                            notification.priority ??
                            "normal"
                        ).toLowerCase();


                    return {
                        id:
                            notification.notification_id ??
                            notification.id ??
                            `database-${index}`,

                        title:
                            notification.title ??
                            "Notification",

                        text:
                            notification.message ??
                            notification.text ??
                            "",

                        type:
                            priority ===
                                "critical"
                                ? "red"
                                : type ===
                                    "order"
                                    ? "blue"
                                    : "purple",

                        database:
                            true,

                        createdAt:
                            notification.created_at ??
                            null
                    };
                }
            );

        } catch (error) {

            console.warn(
                "Notifications endpoint unavailable:",
                error
            );


            return [];
        }
    };


    // =========================================================
    // FETCH DASHBOARD DATA
    // =========================================================

    const fetchDashboardData = async () => {

        try {

            setLoading(true);


            // -------------------------------------------------
            // MEDICINES
            // -------------------------------------------------

            const medicinesResponse =
                await fetch(
                    `${API_URL}/medicine`
                );


            if (
                !medicinesResponse.ok
            ) {

                throw new Error(
                    "Failed to fetch medicines"
                );
            }


            const medicinesData =
                await medicinesResponse.json();


            const medicineList =
                Array.isArray(
                    medicinesData
                )
                    ? medicinesData
                    : [];


            setMedicines(
                medicineList
            );


            // -------------------------------------------------
            // SUPPLIERS
            // -------------------------------------------------

            const suppliersResponse =
                await fetch(
                    `${API_URL}/medicine/suppliers`
                );


            let suppliers = [];


            if (
                suppliersResponse.ok
            ) {

                const supplierData =
                    await suppliersResponse.json();


                suppliers =
                    Array.isArray(
                        supplierData
                    )
                        ? supplierData
                        : [];
            }


            // -------------------------------------------------
            // TRANSACTIONS
            // -------------------------------------------------

            let fetchedTransactions =
                [];


            try {

                const transactionsResponse =
                    await fetch(
                        `${API_URL}/transactions`
                    );


                if (
                    transactionsResponse.ok
                ) {

                    const transactionData =
                        await transactionsResponse.json();


                    fetchedTransactions =
                        Array.isArray(
                            transactionData
                        )
                            ? transactionData
                            : [];
                }

            } catch (
                transactionError
            ) {

                console.warn(
                    "Transactions endpoint unavailable:",
                    transactionError
                );
            }


            setTransactions(
                fetchedTransactions
            );


            // -------------------------------------------------
            // DATABASE NOTIFICATIONS
            // -------------------------------------------------

            const databaseNotifications =
                await fetchNotifications();


            // -------------------------------------------------
            // STOCK COUNTS
            // -------------------------------------------------

            let lowStock = 0;
            let healthy = 0;
            let moderate = 0;
            let critical = 0;


            // -------------------------------------------------
            // EXPIRY COUNTS
            // -------------------------------------------------

            let expiringSoon = 0;
            let expired = 0;


            // -------------------------------------------------
            // CALCULATE STATUS
            // -------------------------------------------------

            medicineList.forEach(
                (
                    medicine
                ) => {

                    const stockStatus =
                        getStockStatus(
                            medicine
                        );


                    if (
                        stockStatus ===
                        "Critical"
                    ) {

                        critical++;
                        lowStock++;

                    } else if (
                        stockStatus ===
                        "Low"
                    ) {

                        moderate++;
                        lowStock++;

                    } else {

                        healthy++;
                    }


                    const expiryStatus =
                        getExpiryStatus(
                            medicine
                        );


                    if (
                        expiryStatus?.status ===
                        "expiring"
                    ) {

                        expiringSoon++;
                    }


                    if (
                        expiryStatus?.status ===
                        "expired"
                    ) {

                        expired++;
                    }
                }
            );


            // -------------------------------------------------
            // REQUIRES ACTION
            // -------------------------------------------------

            const actionMedicineIds =
                new Set();


            medicineList.forEach(
                (
                    medicine,
                    index
                ) => {

                    const quantity =
                        getMedicineQuantity(
                            medicine
                        );


                    const expiryStatus =
                        getExpiryStatus(
                            medicine
                        );


                    if (
                        quantity <= 100
                    ) {

                        actionMedicineIds.add(
                            medicine.medicine_id ??
                            medicine.id ??
                            medicine.batch_id ??
                            index
                        );
                    }


                    if (
                        expiryStatus?.status ===
                            "expiring" ||
                        expiryStatus?.status ===
                            "expired"
                    ) {

                        actionMedicineIds.add(
                            medicine.medicine_id ??
                            medicine.id ??
                            medicine.batch_id ??
                            index
                        );
                    }
                }
            );


            const requiresAction =
                actionMedicineIds.size;


            // -------------------------------------------------
            // LOCAL MEDICINE NOTIFICATIONS
            // -------------------------------------------------

            const generatedNotifications =
                [];


            const actionMedicinesForNotifications =
                medicineList.filter(
                    (
                        medicine
                    ) => {

                        const quantity =
                            getMedicineQuantity(
                                medicine
                            );


                        const expiryStatus =
                            getExpiryStatus(
                                medicine
                            );


                        return (
                            quantity <= 100 ||
                            expiryStatus?.status ===
                                "expiring" ||
                            expiryStatus?.status ===
                                "expired"
                        );
                    }
                );


            actionMedicinesForNotifications
                .slice(
                    0,
                    6
                )
                .forEach(
                    (
                        medicine,
                        index
                    ) => {

                        const name =
                            getMedicineName(
                                medicine
                            );


                        const quantity =
                            getMedicineQuantity(
                                medicine
                            );


                        const stockStatus =
                            getStockStatus(
                                medicine
                            );


                        const expiryStatus =
                            getExpiryStatus(
                                medicine
                            );


                        if (
                            expiryStatus?.status ===
                            "expired"
                        ) {

                            generatedNotifications.push({
                                id:
                                    `expired-${medicine.medicine_id ?? medicine.id ?? index}`,

                                title:
                                    `Expired: ${name}`,

                                text:
                                    "This medicine has already expired and requires immediate attention.",

                                type:
                                    "red"
                            });

                        } else if (
                            expiryStatus?.status ===
                            "expiring"
                        ) {

                            generatedNotifications.push({
                                id:
                                    `expiry-${medicine.medicine_id ?? medicine.id ?? index}`,

                                title:
                                    `Expiring Soon: ${name}`,

                                text:
                                    expiryStatus.days ===
                                        0
                                        ? "This medicine expires today."
                                        : `This medicine expires in ${expiryStatus.days} day${expiryStatus.days === 1 ? "" : "s"}.`,

                                type:
                                    "purple"
                            });

                        } else if (
                            quantity <= 100
                        ) {

                            generatedNotifications.push({
                                id:
                                    `stock-${medicine.medicine_id ?? medicine.id ?? index}`,

                                title:
                                    `${stockStatus === "Critical" ? "Critical Stock" : "Low Stock"}: ${name}`,

                                text:
                                    `Current stock is ${quantity} units.`,

                                type:
                                    stockStatus ===
                                        "Critical"
                                        ? "red"
                                        : "yellow"
                            });
                        }
                    }
                );


            // -------------------------------------------------
            // COMBINE NOTIFICATIONS
            // -------------------------------------------------

            const combinedNotifications =
                [
                    ...databaseNotifications,
                    ...generatedNotifications
                ];


            // Remove duplicates by ID.
            const uniqueNotifications =
                Array.from(
                    new Map(
                        combinedNotifications.map(
                            (
                                notification
                            ) => [
                                String(
                                    notification.id
                                ),
                                notification
                            ]
                        )
                    ).values()
                );


            setNotifications(
                uniqueNotifications
            );


            // -------------------------------------------------
            // INVENTORY VALUE
            // -------------------------------------------------

            const totalValue =
                medicineList.reduce(
                    (
                        sum,
                        medicine
                    ) =>
                        sum +
                        (
                            getMedicineQuantity(
                                medicine
                            ) *
                            getMedicineUnitValue(
                                medicine
                            )
                        ),
                    0
                );


            // -------------------------------------------------
            // STATS
            // -------------------------------------------------

            setStats({

                totalMedicines:
                    medicineList.length,

                lowStock,

                suppliers:
                    suppliers.length,

                transactions:
                    fetchedTransactions.length,

                healthy,

                moderate,

                critical,

                expiringSoon,

                expired,

                requiresAction,

                totalValue
            });

        } catch (
            error
        ) {

            console.error(
                "Dashboard error:",
                error
            );

        } finally {

            setLoading(false);
        }
    };


    // =========================================================
    // LOAD
    // =========================================================

    useEffect(
        () => {

            fetchDashboardData();


            const interval =
                setInterval(
                    fetchDashboardData,
                    10000
                );


            const refreshOnFocus =
                () => {

                    fetchDashboardData();
                };


            const refreshOnChange =
                () => {

                    fetchDashboardData();
                };


            window.addEventListener(
                "focus",
                refreshOnFocus
            );


            window.addEventListener(
                "medistock:data-changed",
                refreshOnChange
            );


            document.addEventListener(
                "visibilitychange",
                refreshOnFocus
            );


            return () => {

                clearInterval(
                    interval
                );


                window.removeEventListener(
                    "focus",
                    refreshOnFocus
                );


                window.removeEventListener(
                    "medistock:data-changed",
                    refreshOnChange
                );


                document.removeEventListener(
                    "visibilitychange",
                    refreshOnFocus
                );
            };

        },
        []
    );


    // =========================================================
    // SEARCH FILTER
    // =========================================================

    const filteredTransactions =
        useMemo(
            () => {

                if (
                    !search.trim()
                ) {

                    return transactions.slice(
                        0,
                        5
                    );
                }


                const term =
                    search.toLowerCase();


                return transactions
                    .filter(
                        (
                            transaction
                        ) =>
                            Object.values(
                                transaction
                            ).some(
                                (
                                    value
                                ) =>
                                    String(
                                        value ??
                                        ""
                                    )
                                        .toLowerCase()
                                        .includes(
                                            term
                                        )
                            )
                    )
                    .slice(
                        0,
                        5
                    );

            },
            [
                transactions,
                search
            ]
        );


    // =========================================================
    // EXPORT REPORT
    // =========================================================

    const exportReport = () => {

        if (
            !transactions.length
        ) {

            setActionMessage(
                "There are no transactions available to export."
            );


            setTimeout(
                () =>
                    setActionMessage(
                        ""
                    ),
                3000
            );


            return;
        }


        const headers = [
            "Transaction ID",
            "Medicine",
            "Type",
            "Quantity",
            "Status"
        ];


        const rows =
            transactions.map(
                (
                    transaction
                ) => [

                    transaction.id ??
                    transaction.transaction_id ??
                    "",

                    transaction.medicine_name ??
                    transaction.medicine ??
                    transaction.item ??
                    "",

                    transaction.type ??
                    transaction.transaction_type ??
                    "",

                    transaction.quantity ??
                    "",

                    transaction.status ??
                    ""
                ]
            );


        const csv =
            [
                headers,
                ...rows
            ]
                .map(
                    (
                        row
                    ) =>
                        row
                            .map(
                                (
                                    value
                                ) => {

                                    const text =
                                        String(
                                            value ??
                                            ""
                                        );


                                    return `"${text.replace(
                                        /"/g,
                                        '""'
                                    )}"`;
                                }
                            )
                            .join(",")
                )
                .join("\n");


        const blob =
            new Blob(
                [csv],
                {
                    type:
                        "text/csv;charset=utf-8;"
                }
            );


        const url =
            URL.createObjectURL(
                blob
            );


        const link =
            document.createElement(
                "a"
            );


        link.href =
            url;


        link.download =
            "MediStock_Inventory_Report.csv";


        document.body.appendChild(
            link
        );


        link.click();


        document.body.removeChild(
            link
        );


        URL.revokeObjectURL(
            url
        );


        setActionMessage(
            "Inventory report exported successfully."
        );


        setTimeout(
            () =>
                setActionMessage(
                    ""
                ),
            3000
        );
    };


    // =========================================================
    // CLEAR NOTIFICATIONS
    // =========================================================

    const clearNotifications = () => {

        setNotifications(
            []
        );


        setShowNotifications(
            false
        );


        setActionMessage(
            "Notifications have been cleared for this dashboard session."
        );


        setTimeout(
            () =>
                setActionMessage(
                    ""
                ),
            3000
        );
    };


    // =========================================================
    // ALERT ACTION
    // =========================================================

    const handleAlertAction = (
        action
    ) => {

        if (
            action ===
            "CREATE ORDER"
        ) {

            navigate(
                "/orders"
            );

            return;
        }


        if (
            action ===
            "MARK FOR REVIEW"
        ) {

            navigate(
                "/medicines"
            );

            return;
        }


        if (
            action ===
            "VIEW MEDICINE"
        ) {

            navigate(
                "/medicines"
            );

            return;
        }


        if (
            action ===
            "CONTACT AGENT"
        ) {

            navigate(
                "/suppliers"
            );
        }
    };


    // =========================================================
    // NAVIGATION
    // =========================================================

    const goTo = (
        path
    ) => {

        navigate(
            path
        );
    };


    // =========================================================
    // GET ACTION MEDICINES
    // =========================================================

    const actionMedicines =
        useMemo(
            () => {

                return medicines
                    .filter(
                        (
                            medicine
                        ) =>
                            getMedicineActions(
                                medicine
                            ).length > 0
                    )
                    .sort(
                        (
                            a,
                            b
                        ) => {

                            const aActions =
                                getMedicineActions(
                                    a
                                );


                            const bActions =
                                getMedicineActions(
                                    b
                                );


                            const aExpired =
                                aActions.some(
                                    (
                                        item
                                    ) =>
                                        item.type ===
                                        "expired"
                                );


                            const bExpired =
                                bActions.some(
                                    (
                                        item
                                    ) =>
                                        item.type ===
                                        "expired"
                                );


                            if (
                                aExpired &&
                                !bExpired
                            ) {

                                return -1;
                            }


                            if (
                                !aExpired &&
                                bExpired
                            ) {

                                return 1;
                            }


                            return 0;
                        }
                    );

            },
            [
                medicines
            ]
        );


    // =========================================================
    // DASHBOARD
    // =========================================================

    return (

        <div
            className="min-h-screen w-full bg-[#f7f9fc]"
            onClick={() => {

                if (
                    showNotifications
                ) {

                    setShowNotifications(
                        false
                    );
                }
            }}
        >

            {/* =================================================
                TOP BAR
            ================================================= */}

            <div
                className="flex h-[58px] items-center justify-between border-b border-[#e4e8ee] bg-white px-7"
                onClick={(event) =>
                    event.stopPropagation()
                }
            >

                {/* SEARCH */}

                <div className="flex h-[29px] w-[270px] items-center rounded-[5px] border border-[#dfe4eb] bg-[#fafbfd] px-2.5">

                    <SearchIcon />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                        placeholder="Search medicines, suppliers, or transactions..."
                        className="ml-2 w-full bg-transparent text-[11px] text-[#26344d] outline-none placeholder:text-[#9aa3b2]"
                    />

                </div>


                {/* RIGHT SIDE */}

                <div className="flex items-center gap-3">

                    {/* NOTIFICATIONS */}

                    <div className="relative">

                        <button
                            type="button"
                            onClick={() =>
                                setShowNotifications(
                                    (
                                        current
                                    ) =>
                                        !current
                                )
                            }
                            className="relative flex h-7 w-7 items-center justify-center rounded-[5px] text-[#64748b] hover:bg-[#f4f7fa]"
                        >

                            <BellIcon />

                            {notifications.length >
                                0 && (

                                <span className="absolute right-[6px] top-[5px] h-[5px] w-[5px] rounded-full bg-[#dc2626]" />

                            )}

                        </button>


                        {/* NOTIFICATION PANEL */}

                        {showNotifications && (

                            <div
                                className="absolute right-0 top-9 z-40 w-[300px] rounded-[7px] border border-[#e0e5ec] bg-white shadow-lg"
                                onClick={(event) =>
                                    event.stopPropagation()
                                }
                            >

                                <div className="flex items-center justify-between border-b border-[#edf0f4] px-3 py-2.5">

                                    <div>

                                        <p className="text-[12px] font-semibold text-[#26344d]">
                                            Notifications
                                        </p>

                                        <p className="text-[9px] text-[#929baa]">

                                            {
                                                notifications.length
                                            }{" "}
                                            alert
                                            {
                                                notifications.length ===
                                                1
                                                    ? ""
                                                    : "s"
                                            }

                                        </p>

                                    </div>


                                    {notifications.length >
                                        0 && (

                                        <button
                                            type="button"
                                            onClick={
                                                clearNotifications
                                            }
                                            className="text-[9px] font-semibold text-[#dc2626]"
                                        >
                                            Clear All
                                        </button>

                                    )}

                                </div>


                                <div className="max-h-[300px] overflow-y-auto">

                                    {notifications.length ===
                                    0 ? (

                                        <div className="px-4 py-6 text-center">

                                            <p className="text-[11px] text-[#8993a4]">
                                                No new notifications.
                                            </p>

                                        </div>

                                    ) : (

                                        notifications.map(
                                            (
                                                notification
                                            ) => (

                                                <button
                                                    key={
                                                        notification.id
                                                    }
                                                    type="button"
                                                    onClick={() => {

                                                        if (
                                                            notification.related_table ===
                                                            "purchaseorders" ||
                                                            notification.title?.includes(
                                                                "Delivery"
                                                            ) ||
                                                            notification.title?.includes(
                                                                "Purchase Order"
                                                            )
                                                        ) {

                                                            setShowNotifications(
                                                                false
                                                            );

                                                            navigate(
                                                                "/orders"
                                                            );

                                                        }

                                                    }}
                                                    className="block w-full border-b border-[#edf0f4] px-3 py-2.5 text-left hover:bg-[#f8fbff]"
                                                >

                                                    <div className="flex gap-2">

                                                        <span
                                                            className={`mt-1 h-[6px] w-[6px] shrink-0 rounded-full ${
                                                                notification.type ===
                                                                "red"
                                                                    ? "bg-[#dc2626]"
                                                                    : notification.type ===
                                                                      "yellow"
                                                                        ? "bg-[#d97706]"
                                                                        : notification.type ===
                                                                          "purple"
                                                                            ? "bg-[#6655c7]"
                                                                            : "bg-[#00549a]"
                                                            }`}
                                                        />


                                                        <div className="min-w-0">

                                                            <p className="text-[10px] font-semibold text-[#26344d]">
                                                                {
                                                                    notification.title
                                                                }
                                                            </p>


                                                            <p className="mt-0.5 text-[9px] leading-[1.5] text-[#788396]">
                                                                {
                                                                    notification.text
                                                                }
                                                            </p>

                                                        </div>

                                                    </div>

                                                </button>

                                            )
                                        )

                                    )}

                                </div>

                            </div>

                        )}

                    </div>


                    <div className="h-6 w-px bg-[#e5e9ef]" />


                    <div className="text-right">

                        <p className="text-[12px] font-semibold text-[#17233c]">

                            {user?.firstName ||
                                "User"}{" "}

                            {user?.lastName ||
                                ""}

                        </p>


                        <p className="text-[10px] text-[#8b95a7]">

                            {user?.role ||
                                "Administrator"}

                        </p>

                    </div>


                    <div className="flex h-[29px] w-[29px] items-center justify-center rounded-full bg-[#dceeff] text-[13px] font-bold text-[#00549a]">

                        {user?.firstName
                            ?.charAt(0)
                            ?.toUpperCase() ||
                            "U"}

                    </div>

                </div>

            </div>


            {/* =================================================
                ACTION MESSAGE
            ================================================= */}

            {actionMessage && (

                <div className="fixed right-5 top-[70px] z-50 rounded-[5px] border border-[#cfe0f5] bg-white px-4 py-2.5 text-[11px] font-medium text-[#00549a] shadow-lg">

                    {actionMessage}

                </div>

            )}


            {/* =================================================
                PAGE
            ================================================= */}

            <main className="px-7 py-5">

                {/* TITLE */}

                <div className="mb-5 flex items-end justify-between">

                    <div>

                        <h1 className="text-[23px] font-bold tracking-[-0.4px] text-[#17233c]">

                            Good morning,{" "}

                            {user?.firstName ||
                                "User"}.

                        </h1>


                        <p className="mt-1 text-[12px] text-[#7b8798]">
                            Here's your inventory overview for today.
                        </p>

                    </div>


                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            onClick={
                                exportReport
                            }
                            className="hidden h-[28px] items-center gap-1.5 rounded-[5px] border border-[#d5dce6] bg-white px-3 text-[11px] font-medium text-[#536176] hover:bg-[#f4f7fa] sm:flex"
                        >

                            <DownloadIcon />

                            Export Report

                        </button>


                        <button
                            type="button"
                            onClick={() =>
                                goTo(
                                    "/medicines"
                                )
                            }
                            className="flex h-[28px] items-center gap-1 rounded-[5px] bg-[#00549a] px-3 text-[11px] font-semibold text-white hover:bg-[#00457e]"
                        >

                            <span className="text-[16px] leading-none">
                                +
                            </span>

                            Add Medicine

                        </button>

                    </div>

                </div>


                {/* KPI CARDS */}

                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">

                    <KpiCard
                        title="Total Medicines"
                        value={
                            loading
                                ? "..."
                                : stats.totalMedicines
                        }
                        subtitle="Registered medicines"
                        icon={
                            <MedicineIcon />
                        }
                        iconBg="bg-[#eaf3ff]"
                        iconColor="text-[#00549a]"
                        onClick={() =>
                            goTo(
                                "/medicines"
                            )
                        }
                    />


                    <KpiCard
                        title="Total Suppliers"
                        value={
                            loading
                                ? "..."
                                : stats.suppliers
                        }
                        subtitle="Active suppliers"
                        icon={
                            <SupplierIcon />
                        }
                        iconBg="bg-[#eaf3ff]"
                        iconColor="text-[#00549a]"
                        onClick={() =>
                            goTo(
                                "/suppliers"
                            )
                        }
                    />


                    <KpiCard
                        title="Critical Low Stock"
                        value={
                            loading
                                ? "..."
                                : stats.critical
                        }
                        subtitle="Requires attention"
                        icon={
                            <WarningIcon />
                        }
                        iconBg="bg-[#fff0f0]"
                        iconColor="text-[#dc2626]"
                        danger
                        onClick={() =>
                            goTo(
                                "/medicines"
                            )
                        }
                    />


                    <KpiCard
                        title="Expiring Soon"
                        value={
                            loading
                                ? "..."
                                : stats.expiringSoon
                        }
                        subtitle="Next 7 days"
                        icon={
                            <CalendarIcon />
                        }
                        iconBg="bg-[#f1efff]"
                        iconColor="text-[#6655c7]"
                        onClick={() =>
                            goTo(
                                "/medicines"
                            )
                        }
                    />


                    <KpiCard
                        title="Requires Action"
                        value={
                            loading
                                ? "..."
                                : stats.requiresAction
                        }
                        subtitle="Low stock or expiry"
                        icon={
                            <ActionIcon />
                        }
                        iconBg="bg-[#fff7e6]"
                        iconColor="text-[#c77700]"
                        danger={
                            stats.requiresAction >
                            0
                        }
                        onClick={() =>
                            goTo(
                                "/medicines"
                            )
                        }
                    />


                    <KpiCard
                        title="Total Value"
                        value={
                            loading
                                ? "..."
                                : formatInventoryValue(
                                    stats.totalValue
                                )
                        }
                        subtitle="Inventory value"
                        icon={
                            <MoneyIcon />
                        }
                        iconBg="bg-[#eaf8f2]"
                        iconColor="text-[#00885a]"
                        onClick={() =>
                            goTo(
                                "/medicines"
                            )
                        }
                    />

                </div>


                {/* =================================================
                    CHARTS ROW
                ================================================= */}

                <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1.55fr_1fr]">

                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white">

                        <div className="flex items-center justify-between border-b border-[#edf0f4] px-3.5 py-3">

                            <div>

                                <h2 className="text-[13px] font-semibold text-[#26344d]">
                                    Inventory Trend
                                </h2>

                                <p className="mt-0.5 text-[10px] text-[#929baa]">
                                    Stock levels over time
                                </p>

                            </div>


                            <div className="flex items-center rounded-[4px] border border-[#e1e6ed] bg-[#fafbfd] p-[2px]">

                                <PeriodButton
                                    value="1W"
                                    active={
                                        inventoryPeriod ===
                                        "1W"
                                    }
                                    onClick={() =>
                                        setInventoryPeriod(
                                            "1W"
                                        )
                                    }
                                />

                                <PeriodButton
                                    value="1M"
                                    active={
                                        inventoryPeriod ===
                                        "1M"
                                    }
                                    onClick={() =>
                                        setInventoryPeriod(
                                            "1M"
                                        )
                                    }
                                />

                                <PeriodButton
                                    value="1Y"
                                    active={
                                        inventoryPeriod ===
                                        "1Y"
                                    }
                                    onClick={() =>
                                        setInventoryPeriod(
                                            "1Y"
                                        )
                                    }
                                />

                            </div>

                        </div>


                        <div className="px-3.5 pb-3 pt-2">

                            <InventoryChart
                                period={
                                    inventoryPeriod
                                }
                                medicines={
                                    medicines
                                }
                                transactions={
                                    transactions
                                }
                                onPointClick={(
                                    point
                                ) => {

                                    setActionMessage(
                                        `${point.label}: ${point.value.toLocaleString()} units in stock`
                                    );


                                    setTimeout(
                                        () =>
                                            setActionMessage(
                                                ""
                                            ),
                                        2500
                                    );
                                }}
                            />

                        </div>

                    </div>


                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white">

                        <div className="border-b border-[#edf0f4] px-3.5 py-3">

                            <h2 className="text-[13px] font-semibold text-[#26344d]">
                                Stock Movement
                            </h2>

                            <p className="mt-0.5 text-[10px] text-[#929baa]">
                                Inbound and outbound stock
                            </p>

                        </div>


                        <div className="px-3.5 pb-3 pt-2">

                            <div className="mb-1 flex items-center justify-end gap-3">

                                <div className="flex items-center gap-1">

                                    <span className="h-[5px] w-[5px] rounded-full bg-[#00549a]" />

                                    <span className="text-[9px] text-[#8993a4]">
                                        Stock In
                                    </span>

                                </div>


                                <div className="flex items-center gap-1">

                                    <span className="h-[5px] w-[5px] rounded-full bg-[#cbd7e6]" />

                                    <span className="text-[9px] text-[#8993a4]">
                                        Stock Out
                                    </span>

                                </div>

                            </div>


                            <StockMovementChart
                                transactions={
                                    transactions
                                }
                                onBarClick={(
                                    item
                                ) => {

                                    setActionMessage(
                                        `${item.month}: ${item.in.toLocaleString()} in, ${item.out.toLocaleString()} out`
                                    );


                                    setTimeout(
                                        () =>
                                            setActionMessage(
                                                ""
                                            ),
                                        2500
                                    );
                                }}
                            />

                        </div>

                    </div>

                </div>


                {/* =================================================
                    BOTTOM ROW
                ================================================= */}

                <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1.55fr_1fr]">

                    {/* RECENT TRANSACTIONS */}

                    <div className="overflow-hidden rounded-[7px] border border-[#e0e5ec] bg-white">

                        <div className="flex items-center justify-between border-b border-[#edf0f4] px-3.5 py-3">

                            <div>

                                <h2 className="text-[13px] font-semibold text-[#26344d]">
                                    Recent Transactions
                                </h2>

                                <p className="mt-0.5 text-[10px] text-[#929baa]">

                                    {search
                                        ? `Search results for "${search}"`
                                        : "Latest inventory activity"}

                                </p>

                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    goTo(
                                        "/transactions"
                                    )
                                }
                                className="text-[10px] font-semibold text-[#00549a] hover:underline"
                            >
                                View All
                            </button>

                        </div>


                        <div className="overflow-x-auto">

                            <table className="w-full">

                                <thead>

                                    <tr className="bg-[#f8fafc]">

                                        <th className="px-3.5 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.4px] text-[#7c8798]">
                                            Item
                                        </th>

                                        <th className="px-2 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.4px] text-[#7c8798]">
                                            Type
                                        </th>

                                        <th className="px-2 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.4px] text-[#7c8798]">
                                            Quantity
                                        </th>

                                        <th className="px-2 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.4px] text-[#7c8798]">
                                            Status
                                        </th>

                                        <th className="px-2 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.4px] text-[#7c8798]">
                                            Time
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {filteredTransactions.length >
                                    0 ? (

                                        filteredTransactions.map(
                                            (
                                                transaction,
                                                index
                                            ) => (

                                                <TransactionRow
                                                    key={
                                                        transaction.id ??
                                                        transaction.transaction_id ??
                                                        index
                                                    }
                                                    item={
                                                        getTransactionMedicine(
                                                            transaction
                                                        )
                                                    }
                                                    type={
                                                        getTransactionType(
                                                            transaction
                                                        )
                                                    }
                                                    quantity={
                                                        transaction.quantity ??
                                                        "—"
                                                    }
                                                    status={
                                                        transaction.status ??
                                                        "Completed"
                                                    }
                                                    time={
                                                        transaction.created_at
                                                            ? new Date(
                                                                transaction.created_at
                                                            ).toLocaleString()
                                                            : "Recently"
                                                    }
                                                    negative={
                                                        Number(
                                                            transaction.quantity
                                                        ) < 0
                                                    }
                                                    onClick={() =>
                                                        setSelectedTransaction(
                                                            transaction
                                                        )
                                                    }
                                                />

                                            )
                                        )

                                    ) : (

                                        <tr>

                                            <td
                                                colSpan="5"
                                                className="px-3.5 py-6 text-center text-[9px] text-[#8993a4]"
                                            >

                                                {search
                                                    ? "No transactions match your search."
                                                    : "No transactions available."}

                                            </td>

                                        </tr>

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </div>


                    {/* URGENT ALERTS / REQUIRES ACTION */}

                    <div className="rounded-[7px] border border-[#e0e5ec] bg-white">

                        <div className="flex items-center justify-between border-b border-[#edf0f4] px-3.5 py-3">

                            <div>

                                <h2 className="text-[13px] font-semibold text-[#26344d]">
                                    Requires Action
                                </h2>

                                <p className="mt-0.5 text-[10px] text-[#929baa]">
                                    Medicines requiring attention
                                </p>

                            </div>


                            <span className="flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#dc2626] px-1 text-[8px] font-bold text-white">

                                {
                                    stats.requiresAction
                                }

                            </span>

                        </div>


                        <div className="max-h-[330px] space-y-2 overflow-y-auto p-2.5">

                            {loading ? (

                                <div className="py-6 text-center">

                                    <p className="text-[10px] text-[#8993a4]">
                                        Checking medicines...
                                    </p>

                                </div>

                            ) : actionMedicines.length ===
                              0 ? (

                                <div className="rounded-[5px] border border-[#dff0e7] bg-[#f2fbf7] px-3 py-5 text-center">

                                    <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#00885a]">

                                        ✓

                                    </div>

                                    <p className="mt-2 text-[11px] font-semibold text-[#26344d]">
                                        No medicines require action
                                    </p>

                                    <p className="mt-1 text-[9px] text-[#788396]">
                                        Stock levels and expiry dates are currently okay.
                                    </p>

                                </div>

                            ) : (

                                actionMedicines
                                    .slice(
                                        0,
                                        6
                                    )
                                    .map(
                                        (
                                            medicine,
                                            index
                                        ) => {

                                            const name =
                                                getMedicineName(
                                                    medicine
                                                );


                                            const quantity =
                                                getMedicineQuantity(
                                                    medicine
                                                );


                                            const stockStatus =
                                                getStockStatus(
                                                    medicine
                                                );


                                            const expiryStatus =
                                                getExpiryStatus(
                                                    medicine
                                                );


                                            const actions =
                                                getMedicineActions(
                                                    medicine
                                                );


                                            let alertType =
                                                "red";


                                            let title =
                                                name;


                                            let text =
                                                "";


                                            if (
                                                expiryStatus?.status ===
                                                "expired"
                                            ) {

                                                alertType =
                                                    "red";

                                                title =
                                                    `Expired: ${name}`;

                                                text =
                                                    "This medicine has already expired.";

                                            } else if (
                                                expiryStatus?.status ===
                                                "expiring"
                                            ) {

                                                alertType =
                                                    "purple";

                                                title =
                                                    `Expiring Soon: ${name}`;


                                                text =
                                                    expiryStatus.days ===
                                                        0
                                                        ? "Expires today."
                                                        : `Expires in ${expiryStatus.days} day${expiryStatus.days === 1 ? "" : "s"}.`;

                                            } else if (
                                                quantity <=
                                                100
                                            ) {

                                                if (
                                                    stockStatus ===
                                                    "Critical"
                                                ) {

                                                    alertType =
                                                        "red";

                                                    title =
                                                        `Critical Stock: ${name}`;

                                                    text =
                                                        `Current stock: ${quantity} units. Critical threshold: 50 units.`;

                                                } else {

                                                    alertType =
                                                        "yellow";

                                                    title =
                                                        `Low Stock: ${name}`;

                                                    text =
                                                        `Current stock: ${quantity} units. Low-stock range: 51–100 units.`;
                                                }
                                            }


                                            return (

                                                <div
                                                    key={
                                                        medicine.medicine_id ??
                                                        medicine.id ??
                                                        medicine.batch_id ??
                                                        index
                                                    }
                                                    className={`rounded-r-[5px] border-l-2 ${
                                                        alertType ===
                                                        "yellow"
                                                            ? "border-[#d97706] bg-[#fffbeb]"
                                                            : alertType ===
                                                              "purple"
                                                                ? "border-[#6655c7] bg-[#faf9ff]"
                                                                : "border-[#dc2626] bg-[#fff7f7]"
                                                    } px-2.5 py-2`}
                                                >

                                                    <div className="flex gap-2">

                                                        <div
                                                            className={`flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold ${
                                                                alertType ===
                                                                "purple"
                                                                    ? "text-[#6655c7]"
                                                                    : alertType ===
                                                                      "yellow"
                                                                        ? "text-[#d97706]"
                                                                        : "text-[#dc2626]"
                                                            }`}
                                                        >

                                                            {
                                                                alertType ===
                                                                "purple"
                                                                    ? "◷"
                                                                    : "!"
                                                            }

                                                        </div>


                                                        <div className="min-w-0 flex-1">

                                                            <p className="text-[10px] font-semibold text-[#26344d]">
                                                                {
                                                                    title
                                                                }
                                                            </p>


                                                            <p className="mt-0.5 text-[9px] leading-[1.5] text-[#788396]">
                                                                {
                                                                    text
                                                                }
                                                            </p>


                                                            <div className="mt-1 flex flex-wrap gap-1">

                                                                {
                                                                    actions.map(
                                                                        (
                                                                            action
                                                                        ) => (

                                                                            <span
                                                                                key={
                                                                                    action.type
                                                                                }
                                                                                className={`rounded-full px-1.5 py-[2px] text-[8px] font-semibold ${
                                                                                    action.type ===
                                                                                    "expiry"
                                                                                        ? "bg-[#eeeaff] text-[#6655c7]"
                                                                                        : action.type ===
                                                                                          "expired"
                                                                                            ? "bg-[#ffe5e7] text-[#dc2626]"
                                                                                            : action.label ===
                                                                                              "Critical Stock"
                                                                                                ? "bg-[#ffe5e7] text-[#dc2626]"
                                                                                                : "bg-[#fff3cd] text-[#b45309]"
                                                                                }`}
                                                                            >

                                                                                {
                                                                                    action.label
                                                                                }

                                                                            </span>

                                                                        )
                                                                    )
                                                                }

                                                            </div>


                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleAlertAction(
                                                                        "VIEW MEDICINE",
                                                                        medicine
                                                                    )
                                                                }
                                                                className="mt-1 text-[8px] font-bold text-[#00549a] hover:underline"
                                                            >
                                                                VIEW MEDICINE
                                                            </button>

                                                        </div>

                                                    </div>

                                                </div>

                                            );
                                        }
                                    )

                            )}


                            {actionMedicines.length >
                                6 && (

                                <button
                                    type="button"
                                    onClick={() =>
                                        goTo(
                                            "/medicines"
                                        )
                                    }
                                    className="w-full rounded-[5px] bg-[#e5efff] py-2 text-[10px] font-semibold text-[#00549a] hover:bg-[#d9e8fb]"
                                >

                                    View all{" "}
                                    {
                                        stats.requiresAction
                                    }{" "}
                                    medicines requiring action

                                </button>

                            )}

                        </div>

                    </div>

                </div>

            </main>


            {/* =================================================
                TRANSACTION DETAILS MODAL
            ================================================= */}

            {selectedTransaction && (

                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
                    onClick={() =>
                        setSelectedTransaction(
                            null
                        )
                    }
                >

                    <div
                        className="w-full max-w-[500px] rounded-[8px] border border-[#e0e5ec] bg-white shadow-xl"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >

                        <div className="flex items-center justify-between border-b border-[#edf0f4] px-5 py-4">

                            <div>

                                <h2 className="text-[17px] font-bold text-[#26344d]">
                                    Transaction Details
                                </h2>

                                <p className="mt-0.5 text-[10px] text-[#929baa]">
                                    Full information for the selected inventory activity
                                </p>

                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    setSelectedTransaction(
                                        null
                                    )
                                }
                                className="flex h-6 w-6 items-center justify-center rounded-full text-[19px] text-[#8993a4] hover:bg-[#f1f4f8] hover:text-[#26344d]"
                            >
                                ×
                            </button>

                        </div>


                        <div className="grid grid-cols-2 gap-2.5 px-5 py-5">

                            <div className="rounded-[6px] border border-[#e0e5ec] bg-[#f8fafc] p-3">

                                <p className="text-[9px] uppercase tracking-[0.4px] text-[#8993a4]">
                                    Item
                                </p>

                                <p className="mt-1 text-[11px] font-semibold text-[#26344d]">
                                    {
                                        getTransactionMedicine(
                                            selectedTransaction
                                        )
                                    }
                                </p>

                            </div>


                            <div className="rounded-[6px] border border-[#e0e5ec] bg-[#f8fafc] p-3">

                                <p className="text-[9px] uppercase tracking-[0.4px] text-[#8993a4]">
                                    Type
                                </p>

                                <p className="mt-1 text-[11px] font-semibold text-[#26344d]">
                                    {
                                        getTransactionType(
                                            selectedTransaction
                                        )
                                    }
                                </p>

                            </div>


                            <div className="rounded-[6px] border border-[#e0e5ec] bg-[#f8fafc] p-3">

                                <p className="text-[9px] uppercase tracking-[0.4px] text-[#8993a4]">
                                    Quantity
                                </p>

                                <p
                                    className={`mt-1 text-[13px] font-bold ${
                                        getTransactionQuantity(
                                            selectedTransaction
                                        ) < 0
                                            ? "text-[#dc2626]"
                                            : "text-[#00885a]"
                                    }`}
                                >

                                    {
                                        getTransactionQuantity(
                                            selectedTransaction
                                        ) > 0
                                            ? `+${getTransactionQuantity(
                                                selectedTransaction
                                            )}`
                                            : getTransactionQuantity(
                                                selectedTransaction
                                            )
                                    }{" "}
                                    units

                                </p>

                            </div>


                            <div className="rounded-[6px] border border-[#e0e5ec] bg-[#f8fafc] p-3">

                                <p className="text-[9px] uppercase tracking-[0.4px] text-[#8993a4]">
                                    Status
                                </p>

                                <p className="mt-1 text-[11px] font-semibold text-[#26344d]">

                                    {
                                        selectedTransaction.status ??
                                        "Completed"
                                    }

                                </p>

                            </div>


                            <div className="col-span-2 rounded-[6px] border border-[#e0e5ec] bg-[#f8fafc] p-3">

                                <p className="text-[9px] uppercase tracking-[0.4px] text-[#8993a4]">
                                    Transaction ID
                                </p>

                                <p className="mt-1 text-[11px] font-semibold text-[#26344d]">

                                    {
                                        selectedTransaction.transaction_id ??
                                        selectedTransaction.id ??
                                        "Not provided"
                                    }

                                </p>

                            </div>


                            <div className="col-span-2 rounded-[6px] border border-[#e0e5ec] bg-[#f8fafc] p-3">

                                <p className="text-[9px] uppercase tracking-[0.4px] text-[#8993a4]">
                                    Date and time
                                </p>

                                <p className="mt-1 text-[11px] font-semibold text-[#26344d]">

                                    {
                                        getTransactionDate(
                                            selectedTransaction
                                        )
                                            ? getTransactionDate(
                                                selectedTransaction
                                            ).toLocaleString()
                                            : "Recently"
                                    }

                                </p>

                            </div>

                        </div>


                        <div className="flex justify-end gap-2 border-t border-[#edf0f4] px-5 py-3">

                            <button
                                type="button"
                                onClick={() => {

                                    setSelectedTransaction(
                                        null
                                    );

                                    goTo(
                                        "/transactions"
                                    );

                                }}
                                className="rounded-[5px] border border-[#d5dce6] bg-white px-4 py-2 text-[11px] font-semibold text-[#536176] hover:bg-[#f4f7fa]"
                            >
                                Open Transactions
                            </button>


                            <button
                                type="button"
                                onClick={() =>
                                    setSelectedTransaction(
                                        null
                                    )
                                }
                                className="rounded-[5px] bg-[#00549a] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#00457e]"
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
};


// =============================================================
// KPI CARD
// =============================================================

const KpiCard = ({
    title,
    value,
    subtitle,
    icon,
    iconBg,
    iconColor,
    danger,
    onClick
}) => (

    <button
        type="button"
        onClick={onClick}
        className={`w-full rounded-[7px] border bg-white p-3 text-left transition hover:-translate-y-[1px] hover:shadow-sm ${
            danger
                ? "border-[#f0d8da]"
                : "border-[#e0e5ec]"
        }`}
    >

        <div className="flex items-start justify-between">

            <div
                className={`flex h-[27px] w-[27px] items-center justify-center rounded-[5px] ${iconBg} ${iconColor}`}
            >
                {icon}
            </div>


            {danger && (

                <span className="rounded-full bg-[#fff0f0] px-1.5 py-[2px] text-[8px] font-semibold uppercase text-[#dc2626]">
                    Action
                </span>

            )}

        </div>


        <p className="mt-2 text-[10px] font-medium text-[#8993a4]">
            {title}
        </p>


        <p className="mt-0.5 text-[20px] font-bold leading-none text-[#26344d]">
            {value}
        </p>


        <p className="mt-1 text-[9px] text-[#a0a8b5]">
            {subtitle}
        </p>

    </button>
);


// =============================================================
// PERIOD BUTTON
// =============================================================

const PeriodButton = ({
    value,
    active,
    onClick
}) => (

    <button
        type="button"
        onClick={onClick}
        className={`rounded-[3px] px-2 py-[3px] text-[9px] font-semibold ${
            active
                ? "bg-[#00549a] text-white"
                : "text-[#7c8798] hover:bg-[#eef3f8]"
        }`}
    >
        {value}
    </button>
);


// =============================================================
// TRANSACTION ROW
// =============================================================

const TransactionRow = ({
    item,
    type,
    quantity,
    status,
    time,
    negative,
    onClick
}) => {

    let statusClass =
        "bg-[#dff7eb] text-[#00885a]";


    if (
        status ===
        "Pending"
    ) {

        statusClass =
            "bg-[#e4efff] text-[#00549a]";
    }


    if (
        status ===
        "Rejected"
    ) {

        statusClass =
            "bg-[#ffe5e7] text-[#dc2626]";
    }


    return (

        <tr
            onClick={onClick}
            className="cursor-pointer border-t border-[#edf0f4] transition hover:bg-[#f8fbff]"
            title="Click to view transaction details"
        >

            <td className="px-3.5 py-2.5">

                <span className="text-[10px] font-semibold text-[#26344d]">
                    {item}
                </span>

            </td>


            <td className="px-2 py-2.5 text-[10px] text-[#667085]">
                {type}
            </td>


            <td
                className={`px-2 py-2.5 text-[10px] font-semibold ${
                    negative
                        ? "text-[#dc2626]"
                        : "text-[#00885a]"
                }`}
            >
                {quantity}
            </td>


            <td className="px-2 py-2.5">

                <span
                    className={`rounded-full px-1.5 py-[3px] text-[8px] font-semibold uppercase ${statusClass}`}
                >
                    {status}
                </span>

            </td>


            <td className="px-2 py-2.5 text-[10px] text-[#8993a4]">
                {time}
            </td>

        </tr>
    );
};


// =============================================================
// INVENTORY TREND CHART
// =============================================================

const InventoryChart = ({
    period,
    medicines,
    transactions,
    onPointClick
}) => {

    const [
        hoveredPoint,
        setHoveredPoint
    ] = useState(null);


    const totalCurrentStock =
        medicines.reduce(
            (
                sum,
                medicine
            ) =>
                sum +
                Number(
                    medicine.current_quantity ??
                    medicine.quantity ??
                    medicine.current_stock ??
                    medicine.stock_quantity ??
                    medicine.stock_level ??
                    0
                ),
            0
        );


    const transactionRows =
        Array.isArray(
            transactions
        )
            ? transactions
            : [];


    const getQty = (
        transaction
    ) =>
        Number(
            transaction.quantity ??
            transaction.quantity_changed ??
            transaction.units ??
            transaction.stock_quantity ??
            0
        ) || 0;


    const getDate = (
        transaction
    ) => {

        const value =
            transaction.created_at ??
            transaction.transaction_date ??
            transaction.date ??
            transaction.createdAt ??
            null;


        if (!value) {
            return null;
        }


        const date =
            new Date(value);


        return Number.isNaN(
            date.getTime()
        )
            ? null
            : date;
    };


    const startOfDay = (
        date
    ) => {

        const result =
            new Date(
                date
            );


        result.setHours(
            0,
            0,
            0,
            0
        );


        return result;
    };


    const formatLabel = (
        date,
        type
    ) => {

        if (
            type ===
            "year"
        ) {

            return date
                .toLocaleDateString(
                    "en-ZA",
                    {
                        month:
                            "short"
                    }
                )
                .toUpperCase();
        }


        if (
            type ===
            "week"
        ) {

            return `W${Math.ceil(
                date.getDate() /
                7
            )}`;
        }


        return date
            .toLocaleDateString(
                "en-ZA",
                {
                    weekday:
                        "short"
                }
            )
            .toUpperCase();
    };


    const buildPoints = () => {

        const now =
            startOfDay(
                new Date()
            );


        let count =
            7;


        let step =
            "day";


        if (
            period ===
            "1M"
        ) {

            count =
                7;

            step =
                "week";
        }


        if (
            period ===
            "1Y"
        ) {

            count =
                7;

            step =
                "month";
        }


        const dates = [];


        for (
            let index =
                count - 1;
            index >= 0;
            index--
        ) {

            const date =
                new Date(
                    now
                );


            if (
                step ===
                "day"
            ) {

                date.setDate(
                    now.getDate() -
                    index
                );
            }


            if (
                step ===
                "week"
            ) {

                date.setDate(
                    now.getDate() -
                    index * 7
                );
            }


            if (
                step ===
                "month"
            ) {

                date.setMonth(
                    now.getMonth() -
                    index
                );

                date.setDate(
                    1
                );
            }


            dates.push(
                startOfDay(
                    date
                )
            );
        }


        const movementAfterPoint =
            (
                pointDate
            ) => {

                return transactionRows.reduce(
                    (
                        sum,
                        transaction
                    ) => {

                        const date =
                            getDate(
                                transaction
                            );


                        if (
                            !date ||
                            date <=
                            pointDate
                        ) {

                            return sum;
                        }


                        return (
                            sum +
                            getQty(
                                transaction
                            )
                        );

                    },
                    0
                );
            };


        return dates.map(
            (
                date
            ) => {

                const value =
                    Math.max(
                        0,
                        totalCurrentStock -
                        movementAfterPoint(
                            date
                        )
                    );


                return {

                    label:
                        formatLabel(
                            date,
                            step ===
                                "week"
                                ? "week"
                                : step ===
                                  "month"
                                    ? "year"
                                    : "day"
                        ),

                    value,

                    date
                };
            }
        );
    };


    const points =
        buildPoints();


    const values =
        points.map(
            (
                point
            ) =>
                point.value
        );


    const maximum =
        Math.max(
            1,
            ...values
        );


    const minimum =
        0;


    const width =
        600;


    const height =
        180;


    const left =
        48;


    const right =
        585;


    const top =
        18;


    const bottom =
        145;


    const xStep =
        points.length >
        1
            ? (
                right -
                left
            ) /
                (
                    points.length -
                    1
                )
            : 0;


    const getX = (
        index
    ) =>
        left +
        index *
        xStep;


    const getY = (
        value
    ) =>
        bottom -
        (
            (
                value -
                minimum
            ) /
            Math.max(
                1,
                maximum -
                minimum
            )
        ) *
        (
            bottom -
            top
        );


    const path =
        points
            .map(
                (
                    point,
                    index
                ) =>
                    `${
                        index ===
                        0
                            ? "M"
                            : "L"
                    } ${getX(
                        index
                    )} ${getY(
                        point.value
                    )}`
            )
            .join(" ");


    const areaPath =
        `${path} L ${getX(
            points.length -
            1
        )} ${bottom} L ${getX(
            0
        )} ${bottom} Z`;


    const safeGridValues =
        [
            maximum,
            maximum * 0.75,
            maximum * 0.5,
            maximum * 0.25,
            0
        ].map(
            (
                value
            ) =>
                Math.max(
                    0,
                    Math.round(
                        value
                    )
                )
        );


    return (

        <div className="relative h-[180px] w-full">

            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-full w-full"
                preserveAspectRatio="none"
                role="img"
                aria-label="Interactive inventory trend chart"
            >

                {safeGridValues.map(
                    (
                        value,
                        index
                    ) => {

                        const y =
                            top +
                            index *
                            (
                                (
                                    bottom -
                                    top
                                ) /
                                4
                            );


                        return (

                            <g
                                key={`${value}-${index}`}
                            >

                                <line
                                    x1={left}
                                    y1={y}
                                    x2={right}
                                    y2={y}
                                    stroke="#edf1f5"
                                    strokeWidth="1"
                                />


                                <text
                                    x="5"
                                    y={y + 3}
                                    fill="#9aa3b2"
                                    fontSize="10"
                                >
                                    {
                                        value.toLocaleString()
                                    }
                                </text>

                            </g>
                        );
                    }
                )}


                <line
                    x1={left}
                    y1={top}
                    x2={left}
                    y2={bottom}
                    stroke="#cfd7e2"
                    strokeWidth="1"
                />


                <line
                    x1={left}
                    y1={bottom}
                    x2={right}
                    y2={bottom}
                    stroke="#cfd7e2"
                    strokeWidth="1"
                />


                <path
                    d={areaPath}
                    fill="#eaf3ff"
                    opacity="0.85"
                />


                <path
                    d={path}
                    fill="none"
                    stroke="#00549a"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />


                {points.map(
                    (
                        point,
                        index
                    ) => {

                        const x =
                            getX(
                                index
                            );


                        const y =
                            getY(
                                point.value
                            );


                        const tooltipX =
                            Math.max(
                                4,
                                Math.min(
                                    x - 42,
                                    width - 88
                                )
                            );


                        const tooltipY =
                            Math.max(
                                2,
                                y - 38
                            );


                        const tooltipCenter =
                            Math.max(
                                46,
                                Math.min(
                                    x,
                                    width - 46
                                )
                            );


                        return (

                            <g
                                key={`${point.label}-${index}`}
                                onMouseEnter={() =>
                                    setHoveredPoint(
                                        index
                                    )
                                }
                                onMouseLeave={() =>
                                    setHoveredPoint(
                                        null
                                    )
                                }
                                onClick={() =>
                                    onPointClick?.(
                                        point
                                    )
                                }
                                className="cursor-pointer"
                            >

                                <circle
                                    cx={x}
                                    cy={y}
                                    r="8"
                                    fill="transparent"
                                />


                                <circle
                                    cx={x}
                                    cy={y}
                                    r={
                                        hoveredPoint ===
                                        index
                                            ? "5"
                                            : "3.5"
                                    }
                                    fill="#ffffff"
                                    stroke="#00549a"
                                    strokeWidth="2"
                                />


                                {hoveredPoint ===
                                    index && (

                                    <g pointerEvents="none">

                                        <rect
                                            x={tooltipX}
                                            y={tooltipY}
                                            width="84"
                                            height="30"
                                            rx="4"
                                            fill="#26344d"
                                        />


                                        <text
                                            x={tooltipCenter}
                                            y={
                                                tooltipY +
                                                11
                                            }
                                            textAnchor="middle"
                                            fill="#ffffff"
                                            fontSize="10"
                                        >
                                            {
                                                point.label
                                            }
                                        </text>


                                        <text
                                            x={tooltipCenter}
                                            y={
                                                tooltipY +
                                                23
                                            }
                                            textAnchor="middle"
                                            fill="#dceeff"
                                            fontSize="11"
                                            fontWeight="bold"
                                        >
                                            {
                                                point.value.toLocaleString()
                                            }{" "}
                                            units
                                        </text>

                                    </g>
                                )}

                            </g>
                        );
                    }
                )}

            </svg>


            <div className="absolute bottom-0 left-[48px] right-[15px] flex justify-between text-[9px] text-[#8993a4]">

                {points.map(
                    (
                        point,
                        index
                    ) => (

                        <button
                            key={`${point.label}-label-${index}`}
                            type="button"
                            onClick={() =>
                                onPointClick?.(
                                    point
                                )
                            }
                            className="cursor-pointer hover:font-semibold hover:text-[#00549a]"
                        >
                            {
                                point.label
                            }
                        </button>
                    )
                )}

            </div>

        </div>
    );
};


// =============================================================
// STOCK MOVEMENT CHART
// =============================================================

const StockMovementChart = ({
    transactions,
    onBarClick
}) => {

    const [
        hoveredBar,
        setHoveredBar
    ] = useState(null);


    const getQty = (
        transaction
    ) =>
        Number(
            transaction.quantity ??
            transaction.quantity_changed ??
            transaction.units ??
            transaction.stock_quantity ??
            0
        ) || 0;


    const getDate = (
        transaction
    ) => {

        const value =
            transaction.created_at ??
            transaction.transaction_date ??
            transaction.date ??
            transaction.createdAt ??
            null;


        if (!value) {
            return null;
        }


        const date =
            new Date(
                value
            );


        return Number.isNaN(
            date.getTime()
        )
            ? null
            : date;
    };


    const monthStarts = [];


    const currentMonth =
        new Date();


    currentMonth.setDate(
        1
    );


    currentMonth.setHours(
        0,
        0,
        0,
        0
    );


    for (
        let index = 5;
        index >= 0;
        index--
    ) {

        const date =
            new Date(
                currentMonth
            );


        date.setMonth(
            currentMonth.getMonth() -
            index
        );


        monthStarts.push(
            date
        );
    }


    const data =
        monthStarts.map(
            (
                monthStart
            ) => {

                const nextMonth =
                    new Date(
                        monthStart
                    );


                nextMonth.setMonth(
                    monthStart.getMonth() +
                    1
                );


                let stockIn =
                    0;


                let stockOut =
                    0;


                (
                    Array.isArray(
                        transactions
                    )
                        ? transactions
                        : []
                ).forEach(
                    (
                        transaction
                    ) => {

                        const date =
                            getDate(
                                transaction
                            );


                        if (
                            !date ||
                            date <
                            monthStart ||
                            date >=
                            nextMonth
                        ) {

                            return;
                        }


                        const quantity =
                            getQty(
                                transaction
                            );


                        if (
                            quantity >=
                            0
                        ) {

                            stockIn +=
                                quantity;

                        } else {

                            stockOut +=
                                Math.abs(
                                    quantity
                                );
                        }
                    }
                );


                return {

                    month:
                        monthStart.toLocaleDateString(
                            "en-ZA",
                            {
                                month:
                                    "short"
                            }
                        ),

                    in:
                        stockIn,

                    out:
                        stockOut
                };
            }
        );


    const maximum =
        Math.max(
            1,
            ...data.map(
                (
                    item
                ) =>
                    Math.max(
                        item.in,
                        item.out
                    )
            )
        );


    const width =
        360;


    const height =
        180;


    const left =
        32;


    const right =
        350;


    const top =
        15;


    const bottom =
        145;


    const groupWidth =
        (
            right -
            left
        ) /
        data.length;


    const barWidth =
        10;


    return (

        <div className="relative h-[180px] w-full">

            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-full w-full"
                preserveAspectRatio="none"
                role="img"
                aria-label="Interactive stock movement chart"
            >

                {[0, 0.25, 0.5, 0.75, 1].map(
                    (
                        ratio,
                        index
                    ) => {

                        const y =
                            bottom -
                            ratio *
                            (
                                bottom -
                                top
                            );


                        const value =
                            Math.round(
                                maximum *
                                ratio
                            );


                        return (

                            <g
                                key={index}
                            >

                                <line
                                    x1={left}
                                    y1={y}
                                    x2={right}
                                    y2={y}
                                    stroke="#edf1f5"
                                    strokeWidth="1"
                                />


                                <text
                                    x="2"
                                    y={y + 3}
                                    fill="#9aa3b2"
                                    fontSize="10"
                                >
                                    {
                                        value.toLocaleString()
                                    }
                                </text>

                            </g>
                        );
                    }
                )}


                <line
                    x1={left}
                    y1={top}
                    x2={left}
                    y2={bottom}
                    stroke="#cfd7e2"
                    strokeWidth="1"
                />


                <line
                    x1={left}
                    y1={bottom}
                    x2={right}
                    y2={bottom}
                    stroke="#cfd7e2"
                    strokeWidth="1"
                />


                {data.map(
                    (
                        item,
                        index
                    ) => {

                        const center =
                            left +
                            groupWidth *
                            index +
                            groupWidth /
                            2;


                        const inHeight =
                            (
                                item.in /
                                maximum
                            ) *
                            (
                                bottom -
                                top
                            );


                        const outHeight =
                            (
                                item.out /
                                maximum
                            ) *
                            (
                                bottom -
                                top
                            );


                        return (

                            <g
                                key={
                                    item.month
                                }
                                onMouseEnter={() =>
                                    setHoveredBar(
                                        index
                                    )
                                }
                                onMouseLeave={() =>
                                    setHoveredBar(
                                        null
                                    )
                                }
                                onClick={() =>
                                    onBarClick?.(
                                        item
                                    )
                                }
                                className="cursor-pointer"
                            >

                                <rect
                                    x={
                                        center -
                                        barWidth -
                                        2
                                    }
                                    y={
                                        bottom -
                                        inHeight
                                    }
                                    width={
                                        barWidth
                                    }
                                    height={Math.max(
                                        1,
                                        inHeight
                                    )}
                                    rx="2"
                                    fill="#00549a"
                                />


                                <rect
                                    x={
                                        center +
                                        2
                                    }
                                    y={
                                        bottom -
                                        outHeight
                                    }
                                    width={
                                        barWidth
                                    }
                                    height={Math.max(
                                        1,
                                        outHeight
                                    )}
                                    rx="2"
                                    fill="#cbd7e6"
                                />


                                {hoveredBar ===
                                    index && (

                                    <g pointerEvents="none">

                                        <rect
                                            x={Math.max(
                                                3,
                                                Math.min(
                                                    center -
                                                    38,
                                                    width -
                                                    79
                                                )
                                            )}
                                            y="3"
                                            width="76"
                                            height="30"
                                            rx="4"
                                            fill="#26344d"
                                        />


                                        <text
                                            x={Math.max(
                                                41,
                                                Math.min(
                                                    center,
                                                    width -
                                                    41
                                                )
                                            )}
                                            y="14"
                                            textAnchor="middle"
                                            fill="#ffffff"
                                            fontSize="10"
                                        >
                                            {
                                                item.month
                                            }
                                        </text>


                                        <text
                                            x={Math.max(
                                                41,
                                                Math.min(
                                                    center,
                                                    width -
                                                    41
                                                )
                                            )}
                                            y="25"
                                            textAnchor="middle"
                                            fill="#dceeff"
                                            fontSize="10"
                                        >
                                            In{" "}
                                            {
                                                item.in.toLocaleString()
                                            }{" "}
                                            · Out{" "}
                                            {
                                                item.out.toLocaleString()
                                            }
                                        </text>

                                    </g>
                                )}

                            </g>
                        );
                    }
                )}

            </svg>


            <div className="absolute bottom-0 left-[32px] right-[10px] flex justify-between text-[9px] text-[#8993a4]">

                {data.map(
                    (
                        item
                    ) => (

                        <button
                            key={`${item.month}-label`}
                            type="button"
                            onClick={() =>
                                onBarClick?.(
                                    item
                                )
                            }
                            className="cursor-pointer hover:font-semibold hover:text-[#00549a]"
                        >
                            {
                                item.month
                            }
                        </button>

                    )
                )}

            </div>

        </div>
    );
};


// =============================================================
// ICONS
// =============================================================

const SearchIcon = () => (

    <svg
        className="h-3 w-3 text-[#7d8798]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >

        <circle
            cx="11"
            cy="11"
            r="7"
        />

        <path d="m20 20-4-4" />

    </svg>
);


const BellIcon = () => (

    <svg
        className="h-3.5 w-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />

        <path d="M10 21h4" />

    </svg>
);


const DownloadIcon = () => (

    <svg
        className="h-3 w-3"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <path d="M12 3v11" />

        <path d="m8 10 4 4 4-4" />

        <path d="M5 20h14" />

    </svg>
);


const MedicineIcon = () => (

    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <path d="M9 3h6" />

        <path d="M10 3v4M14 3v4" />

        <path d="M7 7h10" />

        <path d="M6 7h12l-1 13H7L6 7Z" />

        <path d="M12 10v6M9 13h6" />

    </svg>
);


const WarningIcon = () => (

    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <path d="M12 9v4" />

        <path d="M12 17h.01" />

        <path d="M10.3 3.8 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />

    </svg>
);


const SupplierIcon = () => (

    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <path d="M3 21h18" />

        <path d="M5 21V7l7-4 7 4v14" />

        <path d="M9 21v-5h6v5" />

    </svg>
);


const CalendarIcon = () => (

    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <rect
            x="4"
            y="5"
            width="16"
            height="15"
            rx="2"
        />

        <path d="M8 3v4M16 3v4M4 10h16" />

    </svg>
);


const ActionIcon = () => (

    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <circle
            cx="12"
            cy="12"
            r="8"
        />

        <path d="M8 12h8" />

    </svg>
);


const MoneyIcon = () => (

    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >

        <rect
            x="3"
            y="6"
            width="18"
            height="12"
            rx="2"
        />

        <circle
            cx="12"
            cy="12"
            r="2.5"
        />

        <path d="M7 10v4M17 10v4" />

    </svg>
);


export default Dashboard;