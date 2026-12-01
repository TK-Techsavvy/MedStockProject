import React, { useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "../utils/api";

const Transactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("All Transactions");
    const [currentPage, setCurrentPage] = useState(1);

    const itemsPerPage = 6;

    // ============================================================
    // FETCH TRANSACTIONS
    // ============================================================

    const fetchTransactions = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE_URL}/transactions`
            );

            if (!response.ok) {
                throw new Error(
                    `Failed to fetch transactions (${response.status})`
                );
            }

            const data = await response.json();

            console.log("Transactions API response:", data);

            if (Array.isArray(data)) {
                setTransactions(data);
            } else if (Array.isArray(data.transactions)) {
                setTransactions(data.transactions);
            } else {
                console.error(
                    "Unexpected transactions response:",
                    data
                );

                setTransactions([]);

                setError(
                    "The server returned an unexpected response."
                );
            }
        } catch (error) {
            console.error("Transaction error:", error);

            setTransactions([]);

            setError(
                error.message ||
                "Failed to load transactions"
            );
        } finally {
            setLoading(false);
        }
    };

    // ============================================================
    // LOAD TRANSACTIONS
    // ============================================================

    useEffect(() => {
        fetchTransactions();
    }, []);

    // ============================================================
    // HELPERS
    // ============================================================

    const normalize = (value) =>
        String(value || "")
            .toLowerCase()
            .trim();

    // ============================================================
    // TRANSACTION TYPE
    // ============================================================

    const getTransactionType = (transaction) => {
        return normalize(
            transaction.transaction_type ||
            transaction.type ||
            transaction.movement_type ||
            transaction.stock_movement
        );
    };

    // ============================================================
    // ITEM / MEDICINE NAME
    // ============================================================

    const getItemName = (transaction) => {
        return (
            transaction.item_name ||
            transaction.medicine_name ||
            transaction.medicine ||
            transaction.product_name ||
            transaction.product ||
            transaction.item ||
            transaction.description ||
            "Unknown Item"
        );
    };

    // ============================================================
    // ITEM ID
    // ============================================================

    const getItemId = (transaction) => {
        return (
            transaction.medicine_id ||
            transaction.item_id ||
            transaction.product_id ||
            transaction.stock_id ||
            null
        );
    };

    // ============================================================
    // QUANTITY
    // ============================================================

    const getRawQuantity = (transaction) => {
        return (
            transaction.quantity ??
            transaction.qty ??
            transaction.transaction_quantity ??
            transaction.quantity_moved ??
            transaction.stock_quantity ??
            transaction.movement_quantity
        );
    };

    const getQuantity = (transaction) => {
        const quantity = getRawQuantity(transaction);

        if (
            quantity === undefined ||
            quantity === null ||
            quantity === ""
        ) {
            return "-";
        }

        const numericQuantity = Number(quantity);

        if (Number.isNaN(numericQuantity)) {
            return String(quantity);
        }

        const type = getTransactionType(transaction);

        if (
            type.includes("stock out") ||
            type === "out" ||
            type.includes("issue") ||
            type.includes("dispens") ||
            type.includes("damage") ||
            type.includes("damaged") ||
            type.includes("expired")
        ) {
            return `-${Math.abs(numericQuantity)}`;
        }

        if (
            type.includes("stock in") ||
            type === "in" ||
            type.includes("receive") ||
            type.includes("receipt") ||
            type.includes("return")
        ) {
            return `+${Math.abs(numericQuantity)}`;
        }

        if (numericQuantity > 0) {
            return `+${numericQuantity}`;
        }

        return String(numericQuantity);
    };

    // ============================================================
    // QUANTITY NUMBER
    // ============================================================

    const getQuantityNumber = (transaction) => {
        const quantity = getRawQuantity(transaction);

        if (
            quantity === undefined ||
            quantity === null ||
            quantity === ""
        ) {
            return null;
        }

        const number = Number(quantity);

        return Number.isNaN(number)
            ? null
            : Math.abs(number);
    };

    // ============================================================
    // QUANTITY STYLE
    // ============================================================

    const getQuantityClass = (transaction) => {
        const quantity = getQuantity(transaction);

        if (quantity === "-") {
            return "text-slate-500";
        }

        if (quantity.startsWith("-")) {
            return "text-red-600";
        }

        if (quantity.startsWith("+")) {
            return "text-emerald-600";
        }

        return "text-slate-700";
    };

    // ============================================================
    // DISPLAY TYPE
    // ============================================================

    const getDisplayType = (transaction) => {
        const type = getTransactionType(transaction);
        const status = normalize(transaction.status);

        if (
            type.includes("stock in") ||
            type === "in" ||
            type.includes("receive") ||
            type.includes("receipt")
        ) {
            return "In";
        }

        if (
            type.includes("stock out") ||
            type === "out" ||
            type.includes("issue") ||
            type.includes("dispens")
        ) {
            return "Out";
        }

        if (
            type.includes("expired") ||
            status === "expired"
        ) {
            return "Expired";
        }

        if (
            type.includes("return") ||
            status === "returned"
        ) {
            return "Return";
        }

        if (
            type.includes("damage") ||
            type.includes("damaged") ||
            status === "damaged"
        ) {
            return "Damaged";
        }

        return (
            transaction.transaction_type ||
            transaction.type ||
            "-"
        );
    };

    // ============================================================
    // DATE FORMAT
    // ============================================================

    const formatDate = (date) => {
        if (!date) {
            return "-";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return parsedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    const formatTime = (date) => {
        if (!date) {
            return "";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        return parsedDate.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatShortDate = (date) => {
        if (!date) {
            return "-";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return (
            <>
                <span className="block">
                    {parsedDate.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                    })}
                </span>

                <span className="block">
                    {formatTime(date)}
                </span>
            </>
        );
    };

    // ============================================================
    // TYPE COLORS
    // ============================================================

    const getTypeStyle = (type) => {
        switch (normalize(type)) {
            case "in":
            case "stock in":
                return "bg-emerald-100 text-emerald-700";

            case "out":
            case "stock out":
                return "bg-red-100 text-red-600";

            case "expired":
                return "bg-amber-100 text-amber-700";

            case "return":
            case "returned":
                return "bg-slate-200 text-slate-600";

            case "damaged":
            case "damage":
                return "bg-orange-100 text-orange-700";

            default:
                return "bg-slate-100 text-slate-600";
        }
    };

    // ============================================================
    // STATUS COLORS
    // ============================================================

    const getStatusClass = (status) => {
        switch (normalize(status)) {
            case "completed":
                return "bg-green-100 text-green-700";

            case "pending":
                return "bg-yellow-100 text-yellow-700";

            case "cancelled":
                return "bg-red-100 text-red-700";

            case "expired":
                return "bg-amber-100 text-amber-700";

            default:
                return "bg-slate-100 text-slate-600";
        }
    };

    // ============================================================
    // FILTER TRANSACTIONS
    // ============================================================

    const filteredTransactions = useMemo(() => {
        const searchText = search.toLowerCase().trim();

        return transactions.filter((transaction) => {
            const type = getTransactionType(transaction);
            const status = normalize(transaction.status);

            let matchesTab = true;

            if (activeTab === "Stock In") {
                matchesTab =
                    type.includes("stock in") ||
                    type === "in" ||
                    type.includes("receive") ||
                    type.includes("receipt");
            }

            if (activeTab === "Stock Out") {
                matchesTab =
                    type.includes("stock out") ||
                    type === "out" ||
                    type.includes("issue") ||
                    type.includes("dispens");
            }

            if (activeTab === "Damaged") {
                matchesTab =
                    type.includes("damage") ||
                    type.includes("damaged") ||
                    status === "damaged";
            }

            if (activeTab === "Returns") {
                matchesTab =
                    type.includes("return") ||
                    status === "returned";
            }

            if (activeTab === "Expired") {
                matchesTab =
                    type.includes("expired") ||
                    status === "expired";
            }

            if (!matchesTab) {
                return false;
            }

            if (!searchText) {
                return true;
            }

            const itemName = getItemName(transaction);
            const quantity = getQuantity(transaction);

            return (
                String(
                    transaction.transaction_number || ""
                )
                    .toLowerCase()
                    .includes(searchText) ||

                String(
                    transaction.transaction_type ||
                    transaction.type ||
                    ""
                )
                    .toLowerCase()
                    .includes(searchText) ||

                String(
                    transaction.performed_by_name || ""
                )
                    .toLowerCase()
                    .includes(searchText) ||

                String(
                    transaction.department || ""
                )
                    .toLowerCase()
                    .includes(searchText) ||

                String(
                    transaction.location_name || ""
                )
                    .toLowerCase()
                    .includes(searchText) ||

                String(
                    transaction.status || ""
                )
                    .toLowerCase()
                    .includes(searchText) ||

                itemName
                    .toLowerCase()
                    .includes(searchText) ||

                quantity
                    .toLowerCase()
                    .includes(searchText)
            );
        });
    }, [
        transactions,
        search,
        activeTab,
    ]);

    // ============================================================
    // PAGINATION
    // ============================================================

    const totalPages = Math.max(
        1,
        Math.ceil(
            filteredTransactions.length / itemsPerPage
        )
    );

    const paginatedTransactions =
        filteredTransactions.slice(
            (currentPage - 1) * itemsPerPage,
            currentPage * itemsPerPage
        );

    useEffect(() => {
        setCurrentPage(1);
    }, [search, activeTab]);

    // ============================================================
    // CSV DOWNLOAD
    // ============================================================

    const downloadCSV = () => {
        if (!filteredTransactions.length) {
            alert("There are no transactions to export.");
            return;
        }

        const headers = [
            "Transaction ID",
            "Date",
            "Item",
            "Item ID",
            "Type",
            "Quantity",
            "Location",
            "Performed By",
            "Department",
            "Status",
        ];

        const rows = filteredTransactions.map(
            (transaction) => [
                transaction.transaction_number ||
                `TX-${transaction.transaction_id || ""}`,

                transaction.transaction_date || "",

                getItemName(transaction),

                getItemId(transaction) || "",

                transaction.transaction_type ||
                transaction.type ||
                "",

                getQuantity(transaction),

                transaction.location_name || "",

                transaction.performed_by_name || "",

                transaction.department || "",

                transaction.status || "",
            ]
        );

        const csvContent = [
            headers,
            ...rows,
        ]
            .map((row) =>
                row
                    .map((value) =>
                        `"${String(value)
                            .replace(/"/g, '""')}"`
                    )
                    .join(",")
            )
            .join("\n");

        const blob = new Blob(
            [csvContent],
            {
                type: "text/csv;charset=utf-8;",
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "transactions.csv";

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    };

    // ============================================================
    // LIVE TIMELINE
    // ============================================================

    const timelineTransactions =
        [...transactions]
            .sort(
                (a, b) =>
                    new Date(
                        b.transaction_date
                    ) -
                    new Date(
                        a.transaction_date
                    )
            )
            .slice(0, 4);

    // ============================================================
    // TIMELINE COLOR
    // ============================================================

    const getTimelineColor = (transaction) => {
        const type = getTransactionType(transaction);

        if (
            type.includes("out") ||
            type.includes("issue") ||
            type.includes("dispens") ||
            type.includes("damage")
        ) {
            return "bg-red-500";
        }

        if (
            type.includes("expired") ||
            normalize(transaction.status) === "expired"
        ) {
            return "bg-amber-500";
        }

        if (
            type.includes("return")
        ) {
            return "bg-slate-500";
        }

        return "bg-emerald-500";
    };

    // ============================================================
    // TIMELINE TITLE
    // ============================================================

    const getTimelineTitle = (transaction) => {
        const type = getTransactionType(transaction);

        if (
            type.includes("out") ||
            type.includes("issue") ||
            type.includes("dispens")
        ) {
            return "Stock Out - Sales / Dispensed";
        }

        if (
            type.includes("expired")
        ) {
            return "Batch Expired";
        }

        if (
            type.includes("return")
        ) {
            return "Item Returned";
        }

        if (
            type.includes("damage") ||
            type.includes("damaged")
        ) {
            return "Item Damaged";
        }

        return "Stock In Confirmed";
    };

    // ============================================================
    // PAGE
    // ============================================================

    return (
        <div className="min-h-screen bg-[#f7f8fc] px-5 py-6 md:px-7">

            <div className="mx-auto max-w-[1280px]">

                {/* HEADER */}

                <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                    <div>

                        <h1 className="text-[22px] font-bold tracking-tight text-slate-800">
                            Inventory Transactions
                        </h1>

                        <p className="mt-1 text-[11px] text-slate-500">
                            Monitoring real-time pharmaceutical stock movements across all departments.
                        </p>

                    </div>

                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("Stock In");
                                setCurrentPage(1);
                            }}
                            className="flex items-center gap-1.5 rounded-full bg-[#08b982] px-4 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#079f71]"
                        >
                            <span className="text-[11px]">+</span>
                            Stock In
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("Stock Out");
                                setCurrentPage(1);
                            }}
                            className="flex items-center gap-1.5 rounded-full bg-[#0874d1] px-4 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#0666b9]"
                        >
                            <span className="text-[11px]">−</span>
                            Stock Out
                        </button>

                    </div>

                </div>

                {/* SEARCH */}

                <div className="mb-4 flex items-center">

                    <div className="relative w-full max-w-[400px]">

                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                            ⌕
                        </span>

                        <input
                            type="text"
                            placeholder="Search transactions, items, quantity..."
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            className="w-full rounded-full border border-slate-200 bg-white py-3 pl-10 pr-4 text-[11px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#00549a] focus:ring-2 focus:ring-blue-100"
                        />

                    </div>

                </div>

                {/* TABS */}

                <div className="mb-5 flex flex-wrap items-center gap-2">

                    {[
                        "All Transactions",
                        "Stock In",
                        "Stock Out",
                        "Damaged",
                        "Returns",
                        "Expired",
                    ].map((tab) => (

                        <button
                            key={tab}
                            type="button"
                            onClick={() => {
                                setActiveTab(tab);
                                setCurrentPage(1);
                            }}
                            className={`rounded-full border px-4 py-2.5 text-[11px] font-medium transition ${
                                activeTab === tab
                                    ? "border-[#0874d1] bg-[#0874d1] text-white"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                        >
                            {tab}
                        </button>

                    ))}

                </div>

                {/* ERROR */}

                {error && (

                    <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[11px] text-red-700">

                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={fetchTransactions}
                            className="rounded-md bg-red-100 px-3 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-200"
                        >
                            Retry
                        </button>

                    </div>

                )}

                {/* CONTENT GRID */}

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_285px]">

                    {/* RECENT ACTIVITY */}

                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">

                            <div>

                                <h2 className="text-[14px] font-bold text-slate-800">
                                    Recent Activity
                                </h2>

                                <p className="mt-0.5 text-[11px] text-slate-400">
                                    {filteredTransactions.length} transaction
                                    {filteredTransactions.length === 1 ? "" : "s"}
                                    found
                                </p>

                            </div>

                            <button
                                type="button"
                                onClick={downloadCSV}
                                className="text-[11px] font-medium text-[#0874d1] transition hover:text-[#00549a]"
                            >
                                Download CSV ↓
                            </button>

                        </div>

                        {/* TABLE */}

                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[850px] text-left">

                                <thead className="bg-slate-50">

                                    <tr>

                                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                            Transaction ID
                                        </th>

                                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                            Date
                                        </th>

                                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                            Item
                                        </th>

                                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                            Type
                                        </th>

                                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                            Quantity
                                        </th>

                                    </tr>

                                </thead>

                                <tbody className="divide-y divide-slate-100">

                                    {loading && (

                                        <tr>

                                            <td
                                                colSpan="5"
                                                className="px-6 py-12 text-center text-[11px] text-slate-500"
                                            >
                                                Loading transactions...
                                            </td>

                                        </tr>

                                    )}

                                    {!loading &&
                                        paginatedTransactions.length === 0 && (

                                            <tr>

                                                <td
                                                    colSpan="5"
                                                    className="px-6 py-12 text-center text-[11px] text-slate-500"
                                                >
                                                    {search
                                                        ? "No transactions match your search."
                                                        : "No transactions found."
                                                    }
                                                </td>

                                            </tr>

                                        )}

                                    {!loading &&
                                        paginatedTransactions.map(
                                            (transaction, index) => {

                                                const displayType =
                                                    getDisplayType(
                                                        transaction
                                                    );

                                                const itemName =
                                                    getItemName(
                                                        transaction
                                                    );

                                                const itemId =
                                                    getItemId(
                                                        transaction
                                                    );

                                                const quantity =
                                                    getQuantity(
                                                        transaction
                                                    );

                                                return (

                                                    <tr
                                                        key={
                                                            transaction.transaction_id ||
                                                            transaction.transaction_number ||
                                                            index
                                                        }
                                                        className="transition hover:bg-slate-50"
                                                    >

                                                        {/* TRANSACTION ID */}

                                                        <td className="px-4 py-4 text-[11px] font-medium text-slate-600">

                                                            {transaction.transaction_number ||
                                                                `#TX-${transaction.transaction_id ||
                                                                    "-"}`}

                                                        </td>

                                                        {/* DATE */}

                                                        <td className="whitespace-nowrap px-4 py-4 text-[11px] text-slate-600">

                                                            {formatShortDate(
                                                                transaction.transaction_date
                                                            )}

                                                        </td>

                                                        {/* ITEM */}

                                                        <td className="px-4 py-4">

                                                            <div className="flex items-center gap-2">

                                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#0874d1]">
                                                                    <span className="text-[11px] font-bold">
                                                                        RX
                                                                    </span>
                                                                </div>

                                                                <div className="min-w-0">

                                                                    <div className="max-w-[200px] truncate text-[11px] font-semibold text-slate-700">
                                                                        {itemName}
                                                                    </div>

                                                                    {itemId && (

                                                                        <div className="mt-0.5 text-[11px] text-slate-400">
                                                                            Medicine #{itemId}
                                                                        </div>

                                                                    )}

                                                                </div>

                                                            </div>

                                                        </td>

                                                        {/* TYPE */}

                                                        <td className="px-4 py-4">

                                                            <span
                                                                className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-semibold ${getTypeStyle(
                                                                    displayType
                                                                )}`}
                                                            >
                                                                {displayType}
                                                            </span>

                                                        </td>

                                                        {/* QUANTITY */}

                                                        <td className="px-4 py-4">

                                                            <div className="flex items-center gap-2">

                                                                <span
                                                                    className={`text-[11px] font-bold ${getQuantityClass(
                                                                        transaction
                                                                    )}`}
                                                                >
                                                                    {quantity}
                                                                </span>

                                                                {getQuantityNumber(
                                                                    transaction
                                                                ) !== null && (

                                                                    <span className="text-[11px] text-slate-400">
                                                                        units
                                                                    </span>

                                                                )}

                                                            </div>

                                                        </td>

                                                    </tr>

                                                );
                                            }
                                        )}

                                </tbody>

                            </table>

                        </div>

                        {/* TABLE FOOTER */}

                        {!loading && transactions.length > 0 && (

                            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">

                                <p className="text-[11px] text-slate-500">

                                    Showing{" "}

                                    <span className="font-semibold text-slate-700">
                                        {filteredTransactions.length === 0
                                            ? 0
                                            : (currentPage - 1) *
                                                itemsPerPage +
                                            1
                                        }
                                    </span>

                                    {" "}to{" "}

                                    <span className="font-semibold text-slate-700">
                                        {Math.min(
                                            currentPage *
                                                itemsPerPage,
                                            filteredTransactions.length
                                        )}
                                    </span>

                                    {" "}of{" "}

                                    <span className="font-semibold text-slate-700">
                                        {filteredTransactions.length}
                                    </span>

                                    {" "}transactions

                                </p>

                                <div className="flex items-center gap-1">

                                    <button
                                        type="button"
                                        disabled={currentPage === 1}
                                        onClick={() =>
                                            setCurrentPage(
                                                (page) =>
                                                    Math.max(
                                                        1,
                                                        page - 1
                                                    )
                                            )
                                        }
                                        className="flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-[11px] text-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        ‹
                                    </button>

                                    {Array.from(
                                        {
                                            length: Math.min(
                                                totalPages,
                                                4
                                            ),
                                        },
                                        (_, index) =>
                                            index + 1
                                    ).map((page) => (

                                        <button
                                            key={page}
                                            type="button"
                                            onClick={() =>
                                                setCurrentPage(
                                                    page
                                                )
                                            }
                                            className={`flex h-8 w-8 items-center justify-center rounded border text-[11px] font-medium ${
                                                currentPage === page
                                                    ? "border-[#0874d1] bg-[#0874d1] text-white"
                                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            {page}
                                        </button>

                                    ))}

                                    <button
                                        type="button"
                                        disabled={
                                            currentPage >= totalPages
                                        }
                                        onClick={() =>
                                            setCurrentPage(
                                                (page) =>
                                                    Math.min(
                                                        totalPages,
                                                        page + 1
                                                    )
                                            )
                                        }
                                        className="flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-[11px] text-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        ›
                                    </button>

                                </div>

                            </div>

                        )}

                    </div>

                    {/* LIVE TIMELINE */}

                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">

                            <h2 className="text-[14px] font-bold text-slate-800">
                                Live Timeline
                            </h2>

                            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-500">

                                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>

                                Live

                            </div>

                        </div>

                        <div className="px-4 py-4">

                            {loading && (

                                <div className="py-8 text-center text-[11px] text-slate-400">
                                    Loading timeline...
                                </div>

                            )}

                            {!loading &&
                                timelineTransactions.length === 0 && (

                                    <div className="py-8 text-center text-[11px] text-slate-400">
                                        No recent activity.
                                    </div>

                                )}

                            {!loading &&
                                timelineTransactions.map(
                                    (
                                        transaction,
                                        index
                                    ) => {

                                        const itemName =
                                            getItemName(
                                                transaction
                                            );

                                        const quantity =
                                            getQuantity(
                                                transaction
                                            );

                                        return (

                                            <div
                                                key={
                                                    transaction.transaction_id ||
                                                    transaction.transaction_number ||
                                                    index
                                                }
                                                className="relative pb-5 last:pb-0"
                                            >

                                                {index <
                                                    timelineTransactions.length -
                                                        1 && (

                                                    <span className="absolute left-[2px] top-3 h-full w-px bg-slate-200"></span>

                                                )}

                                                <span
                                                    className={`absolute left-0 top-1.5 z-10 h-2 w-2 rounded-full ${getTimelineColor(
                                                        transaction
                                                    )}`}
                                                ></span>

                                                <div className="pl-5">

                                                    <div className="mb-2 flex items-center justify-between gap-2">

                                                        <h3 className="text-[11px] font-semibold text-slate-700">

                                                            {getTimelineTitle(
                                                                transaction
                                                            )}

                                                        </h3>

                                                        <span className="whitespace-nowrap text-[11px] text-slate-400">

                                                            {formatTime(
                                                                transaction.transaction_date
                                                            )}

                                                        </span>

                                                    </div>

                                                    <div className="rounded-lg bg-[#f3f6fb] px-3 py-3">

                                                        {/* ITEM */}

                                                        <div className="flex items-center gap-2">

                                                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-[11px] font-bold text-[#0874d1] shadow-sm">
                                                                RX
                                                            </div>

                                                            <div className="min-w-0 flex-1">

                                                                <p className="truncate text-[11px] font-semibold text-slate-700">
                                                                    {itemName}
                                                                </p>

                                                                <p className="mt-0.5 text-[11px] text-slate-400">
                                                                    {getItemId(
                                                                        transaction
                                                                    )
                                                                        ? `Medicine #${getItemId(
                                                                            transaction
                                                                        )}`
                                                                        : "Inventory Item"}
                                                                </p>

                                                            </div>

                                                        </div>

                                                        {/* QUANTITY */}

                                                        <div className="mt-3 flex items-center justify-between">

                                                            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                                                Quantity
                                                            </span>

                                                            <span
                                                                className={`text-[11px] font-bold ${getQuantityClass(
                                                                    transaction
                                                                )}`}
                                                            >
                                                                {quantity}
                                                            </span>

                                                        </div>

                                                        {/* PERFORMED BY */}

                                                        <div className="mt-3 flex items-center gap-2">

                                                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-300 text-[11px] font-medium text-slate-600">

                                                                {(
                                                                    transaction.performed_by_name ||
                                                                    "S"
                                                                )
                                                                    .charAt(0)
                                                                    .toUpperCase()}

                                                            </div>

                                                            <span className="text-[11px] text-slate-500">

                                                                {transaction.performed_by_name ||
                                                                    "System Automated"}

                                                            </span>

                                                        </div>

                                                    </div>

                                                </div>

                                            </div>

                                        );
                                    }
                                )}

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default Transactions;