import React, {
    useEffect,
    useState
} from "react";

import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../utils/api";


const AdminCustomers = () => {

    const {
        user,
        token
    } = useAuth();


    const [customers, setCustomers] =
        useState([]);

    const [selectedCustomer, setSelectedCustomer] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [detailsLoading, setDetailsLoading] =
        useState(false);

    const [search, setSearch] =
        useState("");

    const [error, setError] =
        useState("");


    // =========================================================
    // LOAD CUSTOMERS
    // =========================================================

    const loadCustomers = async () => {

        if (!token) {
            return;
        }


        try {

            setLoading(true);
            setError("");


            const response =
                await fetch(
                    `${API_BASE_URL}/customer`,
                    {
                        method: "GET",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,

                            "Content-Type":
                                "application/json"
                        }
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.error ||
                    "Failed to load customers."
                );
            }


            setCustomers(
                Array.isArray(data.data)
                    ? data.data
                    : Array.isArray(data.customers)
                        ? data.customers
                        : []
            );


        } catch (err) {

            console.error(
                "Customer loading error:",
                err
            );


            setError(
                err.message ||
                "Failed to load customers."
            );


        } finally {

            setLoading(false);
        }
    };


    // =========================================================
    // LOAD CUSTOMER DETAILS
    // =========================================================

    const loadCustomerDetails = async (
        customerId
    ) => {

        try {

            setDetailsLoading(true);
            setError("");


            const response =
                await fetch(
                    `${API_BASE_URL}/customer/${customerId}`,
                    {
                        method: "GET",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,

                            "Content-Type":
                                "application/json"
                        }
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.error ||
                    "Failed to load customer details."
                );
            }


            setSelectedCustomer(
                data
            );


        } catch (err) {

            console.error(
                "Customer details error:",
                err
            );


            setError(
                err.message ||
                "Failed to load customer details."
            );


        } finally {

            setDetailsLoading(false);
        }
    };


    // =========================================================
    // INITIAL LOAD
    // =========================================================

    useEffect(() => {

        if (
            token &&
            String(
                user?.role || ""
            )
                .toLowerCase() ===
            "administrator"
        ) {

            loadCustomers();
        }

    }, [
        token,
        user?.role
    ]);


    // =========================================================
    // FILTER
    // =========================================================

    const filteredCustomers =
        customers.filter(
            customer => {

                const value =
                    search
                        .trim()
                        .toLowerCase();


                if (!value) {
                    return true;
                }


                return (

                    String(
                        customer.user_id
                    )
                        .toLowerCase()
                        .includes(value)

                    ||

                    String(
                        customer.customer_name ||
                        `${customer.first_name || ""} ${customer.last_name || ""}`
                    )
                        .toLowerCase()
                        .includes(value)

                    ||

                    String(
                        customer.email || ""
                    )
                        .toLowerCase()
                        .includes(value)

                    ||

                    String(
                        customer.phone || ""
                    )
                        .toLowerCase()
                        .includes(value)
                );
            }
        );


    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (
        value
    ) => {

        if (!value) {
            return "—";
        }


        const date =
            new Date(value);


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return "—";
        }


        return date.toLocaleDateString(
            "en-GB"
        );
    };


    // =========================================================
    // FORMAT CURRENCY
    // =========================================================

    const formatCurrency = (
        value
    ) => {

        return (
            "R" +
            Number(
                value || 0
            ).toFixed(2)
        );
    };


    // =========================================================
    // STATISTICS
    // =========================================================

    const totalCustomers =
        customers.length;


    const activeCustomers =
        customers.filter(
            customer =>
                String(
                    customer.status || ""
                ).toLowerCase() ===
                "active"
        ).length;


    const totalPurchases =
        customers.reduce(
            (
                total,
                customer
            ) =>
                total +
                Number(
                    customer.purchase_count || 0
                ),
            0
        );


    const totalRevenue =
        customers.reduce(
            (
                total,
                customer
            ) =>
                total +
                Number(
                    customer.total_spent || 0
                ),
            0
        );


    // =========================================================
    // RENDER
    // =========================================================

    return (

        <div className="min-h-screen bg-[#f8faff] p-6">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="mb-5 flex items-center justify-between">

                <div>

                    <h1 className="text-[18px] font-bold text-[#17233c]">
                        Customers
                    </h1>

                    <p className="mt-1 text-[10px] text-[#7b8798]">
                        Manage customer accounts and view purchase history.
                    </p>

                </div>


                <div className="rounded-[7px] border border-[#dfe5ef] bg-white px-3 py-2">

                    <p className="text-[8px] uppercase tracking-[0.08em] text-[#98a2b3]">
                        Administrator
                    </p>

                    <p className="mt-0.5 text-[10px] font-semibold text-[#00549a]">
                        Customer Management
                    </p>

                </div>

            </div>


            {/* =================================================
                STATISTICS
            ================================================= */}

            <div className="mb-5 grid grid-cols-4 gap-3">

                <div className="rounded-[8px] border border-[#dfe5ef] bg-white p-4">

                    <p className="text-[9px] text-[#7b8798]">
                        Total Customers
                    </p>

                    <p className="mt-2 text-[20px] font-bold text-[#17233c]">
                        {totalCustomers}
                    </p>

                </div>


                <div className="rounded-[8px] border border-[#dfe5ef] bg-white p-4">

                    <p className="text-[9px] text-[#7b8798]">
                        Active Customers
                    </p>

                    <p className="mt-2 text-[20px] font-bold text-[#00549a]">
                        {activeCustomers}
                    </p>

                </div>


                <div className="rounded-[8px] border border-[#dfe5ef] bg-white p-4">

                    <p className="text-[9px] text-[#7b8798]">
                        Purchases
                    </p>

                    <p className="mt-2 text-[20px] font-bold text-[#17233c]">
                        {totalPurchases}
                    </p>

                </div>


                <div className="rounded-[8px] border border-[#dfe5ef] bg-white p-4">

                    <p className="text-[9px] text-[#7b8798]">
                        Customer Sales
                    </p>

                    <p className="mt-2 text-[20px] font-bold text-[#17233c]">
                        {formatCurrency(
                            totalRevenue
                        )}
                    </p>

                </div>

            </div>


            {/* =================================================
                CONTENT
            ================================================= */}

            <div className="flex gap-4">


                {/* =================================================
                    CUSTOMER TABLE
                ================================================= */}

                <div className="min-w-0 flex-1 rounded-[8px] border border-[#dfe5ef] bg-white">

                    <div className="flex items-center justify-between border-b border-[#e8edf3] px-4 py-3">

                        <div>

                            <h2 className="text-[12px] font-semibold text-[#17233c]">
                                Customer Database
                            </h2>

                            <p className="mt-0.5 text-[9px] text-[#98a2b3]">
                                Registered customer accounts
                            </p>

                        </div>


                        <div className="relative">

                            <svg
                                className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#98a2b3]"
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


                            <input
                                value={search}
                                onChange={(e) =>
                                    setSearch(
                                        e.target.value
                                    )
                                }
                                placeholder="Search customers..."
                                className="h-8 w-[220px] rounded-[6px] border border-[#dfe5ef] bg-white pl-8 pr-3 text-[10px] text-[#17233c] outline-none focus:border-[#00549a]"
                            />

                        </div>

                    </div>


                    {/* =================================================
                        ERROR
                    ================================================= */}

                    {error && (

                        <div className="m-4 rounded-[6px] border border-[#fecaca] bg-[#fff5f5] px-3 py-2 text-[10px] text-[#dc2626]">

                            {error}

                        </div>

                    )}


                    <div className="overflow-x-auto">

                        <table className="w-full border-collapse">

                            <thead>

                                <tr className="border-b border-[#e8edf3] bg-[#fbfcfe]">

                                    <th className="px-4 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        ID
                                    </th>

                                    <th className="px-4 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        Customer
                                    </th>

                                    <th className="px-4 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        Email
                                    </th>

                                    <th className="px-4 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        Phone
                                    </th>

                                    <th className="px-4 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        Purchases
                                    </th>

                                    <th className="px-4 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        Status
                                    </th>

                                    <th className="px-4 py-3 text-right text-[8px] font-semibold uppercase tracking-[0.06em] text-[#8994a6]">
                                        Action
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {loading ? (

                                    <tr>

                                        <td
                                            colSpan="7"
                                            className="px-4 py-12 text-center"
                                        >

                                            <div className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-[#dbe5f0] border-t-[#00549a]" />

                                            <p className="mt-2 text-[9px] text-[#8b95a7]">
                                                Loading customers...
                                            </p>

                                        </td>

                                    </tr>

                                ) : filteredCustomers.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan="7"
                                            className="px-4 py-12 text-center text-[10px] text-[#8b95a7]"
                                        >
                                            No customers found.
                                        </td>

                                    </tr>

                                ) : (

                                    filteredCustomers.map(
                                        customer => (

                                            <tr
                                                key={
                                                    customer.user_id
                                                }
                                                className="border-b border-[#eef1f5] transition hover:bg-[#fafcff]"
                                            >

                                                <td className="px-4 py-3 text-[10px] font-medium text-[#17233c]">

                                                    #
                                                    {customer.user_id}

                                                </td>


                                                <td className="px-4 py-3">

                                                    <p className="text-[10px] font-semibold text-[#17233c]">

                                                        {
                                                            customer.customer_name ||
                                                            `${customer.first_name || ""} ${customer.last_name || ""}`.trim() ||
                                                            "Unknown Customer"
                                                        }

                                                    </p>


                                                    <p className="mt-0.5 text-[8px] text-[#98a2b3]">

                                                        Registered{" "}

                                                        {
                                                            formatDate(
                                                                customer.created_at
                                                            )
                                                        }

                                                    </p>

                                                </td>


                                                <td className="px-4 py-3 text-[9px] text-[#596579]">

                                                    {
                                                        customer.email ||
                                                        "—"
                                                    }

                                                </td>


                                                <td className="px-4 py-3 text-[9px] text-[#596579]">

                                                    {
                                                        customer.phone ||
                                                        "—"
                                                    }

                                                </td>


                                                <td className="px-4 py-3">

                                                    <span className="text-[10px] font-semibold text-[#17233c]">

                                                        {
                                                            customer.purchase_count ||
                                                            0
                                                        }

                                                    </span>

                                                </td>


                                                <td className="px-4 py-3">

                                                    <span
                                                        className={`inline-flex rounded-full px-2 py-1 text-[8px] font-semibold ${
                                                            String(
                                                                customer.status || ""
                                                            ).toLowerCase() ===
                                                            "active"
                                                                ? "bg-[#eaf7ef] text-[#16834a]"
                                                                : "bg-[#fff1f2] text-[#dc2626]"
                                                        }`}
                                                    >

                                                        {
                                                            customer.status ||
                                                            "Unknown"
                                                        }

                                                    </span>

                                                </td>


                                                <td className="px-4 py-3 text-right">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            loadCustomerDetails(
                                                                customer.user_id
                                                            )
                                                        }
                                                        disabled={
                                                            detailsLoading
                                                        }
                                                        className="rounded-[5px] border border-[#d5e1ec] px-3 py-1.5 text-[9px] font-semibold text-[#00549a] transition hover:bg-[#eef6fc] disabled:cursor-not-allowed disabled:opacity-50"
                                                    >

                                                        {
                                                            detailsLoading
                                                                ? "Loading..."
                                                                : "View"
                                                        }

                                                    </button>

                                                </td>

                                            </tr>

                                        )
                                    )

                                )}

                            </tbody>

                        </table>

                    </div>

                </div>


                {/* =================================================
                    CUSTOMER DETAILS PANEL
                ================================================= */}

                {selectedCustomer && (

                    <div className="w-[340px] shrink-0 rounded-[8px] border border-[#dfe5ef] bg-white">

                        {/* HEADER */}

                        <div className="flex items-center justify-between border-b border-[#e8edf3] px-4 py-3">

                            <div>

                                <h2 className="text-[12px] font-semibold text-[#17233c]">
                                    Customer Details
                                </h2>

                                <p className="mt-0.5 text-[9px] text-[#98a2b3]">
                                    Account and purchase information
                                </p>

                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    setSelectedCustomer(
                                        null
                                    )
                                }
                                className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[#8b95a7] hover:bg-[#f3f5f8] hover:text-[#17233c]"
                            >
                                ×
                            </button>

                        </div>


                        {detailsLoading ? (

                            <div className="flex h-[400px] items-center justify-center">

                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#dbe5f0] border-t-[#00549a]" />

                            </div>

                        ) : (

                            <div className="max-h-[calc(100vh-180px)] overflow-y-auto p-4">

                                {/* CUSTOMER PROFILE */}

                                <div className="rounded-[7px] border border-[#e2e8f0] bg-[#fbfcfe] p-3">

                                    <div className="flex items-center gap-3">

                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8f1f8] text-[12px] font-bold text-[#00549a]">

                                            {
                                                selectedCustomer.customer?.first_name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() ||
                                                "C"
                                            }

                                        </div>


                                        <div className="min-w-0">

                                            <p className="truncate text-[11px] font-semibold text-[#17233c]">

                                                {
                                                    selectedCustomer.customer?.customer_name ||
                                                    `${selectedCustomer.customer?.first_name || ""} ${selectedCustomer.customer?.last_name || ""}`.trim() ||
                                                    "Unknown Customer"
                                                }

                                            </p>


                                            <p className="truncate text-[9px] text-[#8b95a7]">

                                                Customer #

                                                {
                                                    selectedCustomer.customer?.user_id ||
                                                    "—"
                                                }

                                            </p>

                                        </div>

                                    </div>

                                </div>


                                {/* DETAILS */}

                                <div className="mt-4 space-y-3">

                                    <DetailRow
                                        label="Email"
                                        value={
                                            selectedCustomer.customer?.email
                                        }
                                    />


                                    <DetailRow
                                        label="Phone"
                                        value={
                                            selectedCustomer.customer?.phone ||
                                            "—"
                                        }
                                    />


                                    <DetailRow
                                        label="Status"
                                        value={
                                            selectedCustomer.customer?.status
                                        }
                                    />


                                    <DetailRow
                                        label="Registered"
                                        value={
                                            formatDate(
                                                selectedCustomer.customer?.created_at
                                            )
                                        }
                                    />


                                    <DetailRow
                                        label="Last Login"
                                        value={
                                            formatDate(
                                                selectedCustomer.customer?.last_login
                                            )
                                        }
                                    />


                                    <DetailRow
                                        label="Last Purchase"
                                        value={
                                            formatDate(
                                                selectedCustomer.summary?.last_purchase_date
                                            )
                                        }
                                    />


                                    <DetailRow
                                        label="Wallet Balance"
                                        value={
                                            formatCurrency(
                                                selectedCustomer.wallet?.balance
                                            )
                                        }
                                    />

                                </div>


                                {/* SUMMARY */}

                                <div className="mt-5">

                                    <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#8994a6]">
                                        Purchase Summary
                                    </p>


                                    <div className="grid grid-cols-2 gap-2">

                                        <div className="rounded-[6px] border border-[#e1e7ef] p-3">

                                            <p className="text-[8px] text-[#8b95a7]">
                                                Purchases
                                            </p>


                                            <p className="mt-1 text-[15px] font-bold text-[#17233c]">

                                                {
                                                    selectedCustomer.summary?.purchase_count ||
                                                    0
                                                }

                                            </p>

                                        </div>


                                        <div className="rounded-[6px] border border-[#e1e7ef] p-3">

                                            <p className="text-[8px] text-[#8b95a7]">
                                                Items
                                            </p>


                                            <p className="mt-1 text-[15px] font-bold text-[#17233c]">

                                                {
                                                    selectedCustomer.summary?.total_items ||
                                                    0
                                                }

                                            </p>

                                        </div>


                                        <div className="col-span-2 rounded-[6px] border border-[#e1e7ef] p-3">

                                            <p className="text-[8px] text-[#8b95a7]">
                                                Total Spent
                                            </p>


                                            <p className="mt-1 text-[16px] font-bold text-[#00549a]">

                                                {
                                                    formatCurrency(
                                                        selectedCustomer.summary?.total_spent
                                                    )
                                                }

                                            </p>

                                        </div>

                                    </div>

                                </div>


                                {/* PURCHASE HISTORY */}

                                <div className="mt-5">

                                    <div className="mb-2 flex items-center justify-between">

                                        <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#8994a6]">
                                            Purchase History
                                        </p>


                                        <span className="text-[8px] text-[#98a2b3]">

                                            {
                                                selectedCustomer.purchases?.length ||
                                                0
                                            }{" "}

                                            records

                                        </span>

                                    </div>


                                    {
                                        !Array.isArray(
                                            selectedCustomer.purchases
                                        ) ||
                                        selectedCustomer.purchases.length === 0
                                            ? (

                                                <div className="rounded-[6px] border border-dashed border-[#dce3eb] p-5 text-center">

                                                    <p className="text-[9px] text-[#98a2b3]">
                                                        No purchases yet.
                                                    </p>

                                                </div>

                                            )
                                            : (

                                                <div className="space-y-2">

                                                    {
                                                        selectedCustomer.purchases.map(
                                                            purchase => (

                                                                <div
                                                                    key={
                                                                        purchase.transaction_id
                                                                    }
                                                                    className="rounded-[6px] border border-[#e1e7ef] p-3"
                                                                >

                                                                    <div className="flex items-center justify-between">

                                                                        <div>

                                                                            <p className="text-[9px] font-semibold text-[#17233c]">

                                                                                {
                                                                                    purchase.transaction_number ||
                                                                                    `Transaction #${purchase.transaction_id}`
                                                                                }

                                                                            </p>


                                                                            <p className="mt-0.5 text-[8px] text-[#98a2b3]">

                                                                                {
                                                                                    formatDate(
                                                                                        purchase.transaction_date
                                                                                    )
                                                                                }

                                                                            </p>

                                                                        </div>


                                                                        <p className="text-[10px] font-bold text-[#00549a]">

                                                                            {
                                                                                formatCurrency(
                                                                                    purchase.total_amount
                                                                                )
                                                                            }

                                                                        </p>

                                                                    </div>


                                                                    <p className="mt-2 line-clamp-2 text-[8px] leading-4 text-[#69758b]">

                                                                        {
                                                                            purchase.medicines ||
                                                                            "No medicine information"
                                                                        }

                                                                    </p>


                                                                    <div className="mt-2 flex items-center justify-between border-t border-[#eef1f5] pt-2">

                                                                        <span className="text-[8px] text-[#8b95a7]">

                                                                            Quantity:{" "}

                                                                            {
                                                                                purchase.total_quantity ||
                                                                                0
                                                                            }

                                                                        </span>


                                                                        <span className="text-[8px] font-medium text-[#16834a]">

                                                                            {
                                                                                purchase.status ||
                                                                                "Completed"
                                                                            }

                                                                        </span>

                                                                    </div>

                                                                </div>

                                                            )
                                                        )
                                                    }

                                                </div>

                                            )
                                    }

                                </div>

                            </div>

                        )}

                    </div>

                )}

            </div>

        </div>
    );
};


// =============================================================
// DETAIL ROW
// =============================================================

const DetailRow = ({
    label,
    value
}) => {

    return (

        <div className="flex items-start justify-between gap-4 border-b border-[#eef1f5] pb-2">

            <span className="text-[9px] text-[#8994a6]">
                {label}
            </span>


            <span className="max-w-[210px] text-right text-[9px] font-medium text-[#17233c]">

                {
                    value ||
                    "—"
                }

            </span>

        </div>
    );
};


export default AdminCustomers;