import React, {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../utils/api";

const API_URL =
    `${API_BASE_URL}/suppliers`;

const Suppliers = () => {
    const { user, token } = useAuth();

    const [suppliers, setSuppliers] = useState([]);
    const [selectedSupplier, setSelectedSupplier] =
        useState(null);
    const [showForm, setShowForm] =
        useState(false);
    const [editingId, setEditingId] =
        useState(null);
    const [search, setSearch] =
        useState("");
    const [currentPage, setCurrentPage] =
        useState(1);

    // =========================================================
    // FILTER / NOTIFICATIONS
    // =========================================================

    const [showFilters, setShowFilters] =
        useState(false);
    const [statusFilter, setStatusFilter] =
        useState("All");
    const [showNotifications, setShowNotifications] =
        useState(false);

    const notificationRef =
        useRef(null);

    const itemsPerPage = 4;

    // =========================================================
    // FORM
    // =========================================================

    const [form, setForm] = useState({
        supplier_name: "",
        contact_person: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        province: "",
        postal_code: "",
    });

    // =========================================================
    // USER INFORMATION
    // =========================================================

    const getUserName = () => {
        const firstName =
            user?.first_name ||
            user?.firstName ||
            "";

        const lastName =
            user?.last_name ||
            user?.lastName ||
            "";

        const fullName =
            `${firstName} ${lastName}`.trim();

        return (
            fullName ||
            user?.name ||
            user?.full_name ||
            user?.fullName ||
            "User"
        );
    };

    const getUserRole = () => {
        return (
            user?.role_name ||
            user?.roleName ||
            user?.role ||
            "User"
        );
    };

    const getInitials = () => {
        const name = getUserName();

        const parts = name
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (parts.length === 1) {
            return parts[0]
                .substring(0, 2)
                .toUpperCase();
        }

        return (
            parts[0][0] +
            parts[parts.length - 1][0]
        ).toUpperCase();
    };

    // =========================================================
    // AUTH HEADERS
    // =========================================================

    const authHeaders = () => ({
        ...(token
            ? {
                  Authorization: `Bearer ${token}`,
              }
            : {}),
    });

    // =========================================================
    // FETCH SUPPLIERS
    // =========================================================

    const fetchSuppliers = async () => {
        try {
            const response = await fetch(
                API_URL,
                {
                    headers: authHeaders(),
                    cache: "no-store",
                }
            );

            if (!response.ok) {
                throw new Error(
                    "Failed to fetch suppliers"
                );
            }

            const data =
                await response.json();

            if (Array.isArray(data)) {
                setSuppliers(data);
            } else if (
                Array.isArray(data.suppliers)
            ) {
                setSuppliers(data.suppliers);
            } else if (
                Array.isArray(data.data)
            ) {
                setSuppliers(data.data);
            } else {
                setSuppliers([]);
            }
        } catch (error) {
            console.error(
                "Error fetching suppliers:",
                error
            );
        }
    };

    useEffect(() => {
        fetchSuppliers();
    }, [token]);

    // =========================================================
    // LIVE DATA REFRESH
    // =========================================================

    useEffect(() => {
        const handleDataChanged = () => {
            fetchSuppliers();
        };

        window.addEventListener(
            "medistock:data-changed",
            handleDataChanged
        );

        return () => {
            window.removeEventListener(
                "medistock:data-changed",
                handleDataChanged
            );
        };
    }, [token]);

    // =========================================================
    // CLOSE NOTIFICATIONS WHEN CLICKING OUTSIDE
    // =========================================================

    useEffect(() => {
        const handleClickOutside = (
            event
        ) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(
                    event.target
                )
            ) {
                setShowNotifications(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    // =========================================================
    // FORM HANDLING
    // =========================================================

    const handleChange = (e) => {
        const {
            name,
            value,
        } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setEditingId(null);

        setForm({
            supplier_name: "",
            contact_person: "",
            email: "",
            phone: "",
            address: "",
            city: "",
            province: "",
            postal_code: "",
        });
    };

    // =========================================================
    // ADD
    // =========================================================

    const handleAdd = () => {
        resetForm();
        setSelectedSupplier(null);
        setShowForm(true);
    };

    // =========================================================
    // EDIT
    // =========================================================

    const handleEdit = (
        supplier
    ) => {
        setEditingId(
            supplier.supplier_id
        );

        setForm({
            supplier_name:
                supplier.supplier_name ||
                "",
            contact_person:
                supplier.contact_person ||
                "",
            email:
                supplier.email ||
                "",
            phone:
                supplier.phone ||
                "",
            address:
                supplier.address ||
                "",
            city:
                supplier.city ||
                "",
            province:
                supplier.province ||
                "",
            postal_code:
                supplier.postal_code ||
                "",
        });

        setSelectedSupplier(null);
        setShowForm(true);
    };

    // =========================================================
    // ADD / UPDATE
    // =========================================================

    const handleSubmit = async (
        e
    ) => {
        e.preventDefault();

        try {
            const url = editingId
                ? `${API_URL}/${editingId}`
                : API_URL;

            const method = editingId
                ? "PUT"
                : "POST";

            const response =
                await fetch(url, {
                    method,
                    headers: {
                        ...authHeaders(),
                        "Content-Type":
                            "application/json",
                    },
                    body: JSON.stringify(
                        form
                    ),
                });

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error ||
                        "Failed to save supplier"
                );
            }

            alert(
                editingId
                    ? "Supplier updated successfully."
                    : "Supplier added successfully."
            );

            await fetchSuppliers();

            window.dispatchEvent(
                new Event(
                    "medistock:data-changed"
                )
            );

            resetForm();
            setShowForm(false);
        } catch (error) {
            console.error(
                "Save supplier error:",
                error
            );

            alert(error.message);
        }
    };

    // =========================================================
    // DELETE
    // =========================================================

    const handleDelete = async (
        supplierId
    ) => {
        const confirmed =
            window.confirm(
                "Are you sure you want to delete this supplier?"
            );

        if (!confirmed) return;

        try {
            const response =
                await fetch(
                    `${API_URL}/${supplierId}`,
                    {
                        method: "DELETE",
                        headers:
                            authHeaders(),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error ||
                        "Failed to delete supplier"
                );
            }

            alert(
                "Supplier deleted successfully."
            );

            if (
                selectedSupplier?.supplier_id ===
                supplierId
            ) {
                setSelectedSupplier(null);
            }

            await fetchSuppliers();

            window.dispatchEvent(
                new Event(
                    "medistock:data-changed"
                )
            );
        } catch (error) {
            console.error(
                "Delete supplier error:",
                error
            );

            alert(error.message);
        }
    };

    // =========================================================
    // FILTERING
    // =========================================================

    const filteredSuppliers =
        useMemo(() => {
            const searchValue =
                search
                    .toLowerCase()
                    .trim();

            return suppliers.filter(
                (supplier) => {
                    const matchesSearch =
                        !searchValue ||
                        supplier
                            .supplier_name
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        supplier
                            .contact_person
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        supplier.email
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        supplier.phone
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        supplier.city
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        supplier.province
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            );

                    const supplierStatus =
                        supplier.status ||
                        "Active";

                    const matchesStatus =
                        statusFilter ===
                            "All" ||
                        supplierStatus ===
                            statusFilter;

                    return (
                        matchesSearch &&
                        matchesStatus
                    );
                }
            );
        }, [
            suppliers,
            search,
            statusFilter,
        ]);

    // =========================================================
    // PAGINATION
    // =========================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredSuppliers.length /
                    itemsPerPage
            )
        );

    const displayedSuppliers =
        filteredSuppliers.slice(
            (currentPage - 1) *
                itemsPerPage,
            currentPage *
                itemsPerPage
        );

    useEffect(() => {
        setCurrentPage(1);
    }, [
        search,
        statusFilter,
    ]);

    useEffect(() => {
        if (
            currentPage >
            totalPages
        ) {
            setCurrentPage(
                totalPages
            );
        }
    }, [
        currentPage,
        totalPages,
    ]);

    // =========================================================
    // EXPORT CSV
    // =========================================================

    const handleExport = () => {
        if (
            filteredSuppliers.length ===
            0
        ) {
            alert(
                "There are no suppliers to export."
            );

            return;
        }

        const headers = [
            "Supplier ID",
            "Supplier Name",
            "Contact Person",
            "Email",
            "Phone",
            "Address",
            "City",
            "Province",
            "Postal Code",
            "Status",
        ];

        const escapeCSV = (
            value
        ) => {
            const text =
                value === null ||
                value === undefined
                    ? ""
                    : String(value);

            return `"${text.replace(
                /"/g,
                '""'
            )}"`;
        };

        const rows =
            filteredSuppliers.map(
                (supplier) =>
                    [
                        supplier.supplier_id,
                        supplier.supplier_name,
                        supplier.contact_person,
                        supplier.email,
                        supplier.phone,
                        supplier.address,
                        supplier.city,
                        supplier.province,
                        supplier.postal_code,
                        supplier.status ||
                            "Active",
                    ]
                        .map(
                            escapeCSV
                        )
                        .join(",")
            );

        const csvContent = [
            headers
                .map(
                    escapeCSV
                )
                .join(","),
            ...rows,
        ].join("\n");

        const blob =
            new Blob(
                [csvContent],
                {
                    type: "text/csv;charset=utf-8;",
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

        link.href = url;

        const date =
            new Date()
                .toISOString()
                .split("T")[0];

        link.download =
            `suppliers-${date}.csv`;

        document.body.appendChild(
            link
        );

        link.click();

        document.body.removeChild(
            link
        );

        URL.revokeObjectURL(url);
    };

    // =========================================================
    // NOTIFICATIONS
    // =========================================================

    const notifications =
        useMemo(() => {
            const list = [];

            if (
                suppliers.length ===
                0
            ) {
                list.push({
                    id: "empty",
                    type: "info",
                    title:
                        "No suppliers available",
                    message:
                        "Add a supplier to begin managing your supplier network.",
                });
            }

            const inactiveSuppliers =
                suppliers.filter(
                    (supplier) =>
                        supplier.status &&
                        supplier.status !==
                            "Active"
                );

            if (
                inactiveSuppliers.length >
                0
            ) {
                list.push({
                    id: "inactive",
                    type: "warning",
                    title:
                        "Inactive suppliers",
                    message: `${inactiveSuppliers.length} supplier(s) are not active.`,
                });
            }

            if (
                suppliers.length >
                    0 &&
                inactiveSuppliers.length ===
                    0
            ) {
                list.push({
                    id: "active",
                    type: "success",
                    title:
                        "Supplier network healthy",
                    message:
                        "All suppliers currently shown are active.",
                });
            }

            return list;
        }, [suppliers]);

    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div className="min-h-screen bg-[#f7f8fc] text-[#17233c]">

            {/* =================================================
                MAIN AREA
            ================================================= */}

            <div
                className={`min-h-screen transition-all duration-200 ${
                    selectedSupplier ||
                    showForm
                        ? "mr-[340px]"
                        : ""
                }`}
            >

                {/* =================================================
                    TOP HEADER
                ================================================= */}

                <header className="flex h-[61px] items-center justify-between border-b border-[#e1e5ed] bg-white px-6">

                    <div className="relative w-[355px]">

                        <SearchIcon />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }
                            placeholder="Search suppliers, medicines, or orders..."
                            className="h-[31px] w-full rounded-full border-0 bg-[#f3f5fb] pl-8 pr-4 text-[11px] text-[#344054] outline-none placeholder:text-[#8c96a8] focus:ring-1 focus:ring-[#00549a]/10"
                        />

                    </div>

                    <div className="flex items-center gap-4">

                        {/* NOTIFICATION BUTTON */}

                        <div
                            ref={
                                notificationRef
                            }
                            className="relative"
                        >

                            <button
                                type="button"
                                onClick={() =>
                                    setShowNotifications(
                                        (previous) =>
                                            !previous
                                    )
                                }
                                className="relative text-[#5f6b7f] transition hover:text-[#00549a]"
                                aria-label="Notifications"
                            >

                                <BellIcon />

                                {notifications.length >
                                    0 && (
                                    <span className="absolute right-[-1px] top-0 flex h-[7px] min-w-[7px] items-center justify-center rounded-full bg-[#ef4444] px-[2px] text-[7px] font-bold text-white">
                                        {notifications.length >
                                        9
                                            ? "9+"
                                            : notifications.length}
                                    </span>
                                )}

                            </button>

                            {/* NOTIFICATION PANEL */}

                            {showNotifications && (
                                <div className="absolute right-0 top-7 z-[70] w-[280px] overflow-hidden rounded-[8px] border border-[#dfe5ee] bg-white shadow-[0_8px_25px_rgba(16,24,40,0.15)]">

                                    <div className="flex items-center justify-between border-b border-[#e6eaf0] px-3 py-3">

                                        <div>

                                            <div className="text-[11px] font-bold text-[#17233c]">
                                                Notifications
                                            </div>

                                            <div className="mt-0.5 text-[11px] text-[#8a94a5]">
                                                Supplier updates
                                            </div>

                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowNotifications(
                                                    false
                                                )
                                            }
                                            className="text-[11px] text-[#667085] hover:text-[#17233c]"
                                        >
                                            Close
                                        </button>

                                    </div>

                                    <div className="max-h-[250px] overflow-y-auto">

                                        {notifications.length ===
                                        0 ? (
                                            <div className="px-4 py-8 text-center">

                                                <div className="text-[11px] font-medium text-[#475467]">
                                                    No notifications
                                                </div>

                                            </div>
                                        ) : (
                                            notifications.map(
                                                (
                                                    notification
                                                ) => (
                                                    <div
                                                        key={
                                                            notification.id
                                                        }
                                                        className="flex gap-2 border-b border-[#edf0f4] px-3 py-3 last:border-b-0"
                                                    >

                                                        <div
                                                            className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${
                                                                notification.type ===
                                                                "warning"
                                                                    ? "bg-[#fff3cd] text-[#b7791f]"
                                                                    : notification.type ===
                                                                      "success"
                                                                    ? "bg-[#e8f8f0] text-[#178553]"
                                                                    : "bg-[#e8f1ff] text-[#00549a]"
                                                            }`}
                                                        >
                                                            <BellIcon />
                                                        </div>

                                                        <div className="min-w-0">

                                                            <div className="text-[11px] font-semibold text-[#344054]">
                                                                {
                                                                    notification.title
                                                                }
                                                            </div>

                                                            <div className="mt-1 text-[11px] leading-[15px] text-[#7b8799]">
                                                                {
                                                                    notification.message
                                                                }
                                                            </div>

                                                        </div>

                                                    </div>
                                                )
                                            )
                                        )}

                                    </div>

                                    <div className="border-t border-[#e6eaf0] bg-[#fafbfc] px-3 py-2">

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowNotifications(
                                                    false
                                                )
                                            }
                                            className="w-full text-center text-[11px] font-semibold text-[#00549a] hover:text-[#00447e]"
                                        >
                                            Clear View
                                        </button>

                                    </div>

                                </div>
                            )}

                        </div>

                        <div className="h-6 w-px bg-[#e2e6ee]" />

                        {/* ACTUAL LOGGED-IN USER */}

                        <div className="flex items-center gap-2">

                            <div className="flex h-[27px] w-[27px] items-center justify-center rounded-full bg-[#dce9f7] text-[11px] font-bold text-[#00549a]">
                                {getInitials()}
                            </div>

                            <div>

                                <div className="max-w-[150px] truncate text-[11px] font-semibold text-[#27344b]">
                                    {getUserName()}
                                </div>

                                <div className="max-w-[150px] truncate text-[11px] text-[#8994a6]">
                                    {getUserRole()}
                                </div>

                            </div>

                        </div>

                    </div>

                </header>

                {/* =================================================
                    PAGE CONTENT
                ================================================= */}

                <main className="px-5 pb-6 pt-5">

                    {/* PAGE HEADER */}

                    <div className="mb-5 flex items-start justify-between">

                        <div>

                            <h1 className="text-[18px] font-bold tracking-[-0.25px] text-[#17233c]">
                                Supplier Management
                            </h1>

                            <p className="mt-1 text-[11px] text-[#778398]">
                                Monitor and manage your network
                                of global medical distributors.
                            </p>

                        </div>

                        <button
                            onClick={handleAdd}
                            className="flex h-[30px] items-center gap-1.5 rounded-full bg-[#00549a] px-4 text-[11px] font-semibold text-white shadow-[0_3px_8px_rgba(0,84,154,0.18)] transition hover:bg-[#00447e]"
                        >
                            <span className="text-[14px] leading-none">
                                +
                            </span>

                            Add New Supplier
                        </button>

                    </div>

                    {/* =================================================
                        FEATURED SUPPLIERS
                    ================================================= */}

                    <div className="mb-5 grid grid-cols-4 gap-3">

                        {[
                            {
                                supplier:
                                    suppliers[0],
                                label:
                                    "Primary",
                                color:
                                    "green",
                                orders:
                                    "12",
                            },
                            {
                                supplier:
                                    suppliers[1],
                                label:
                                    "Secondary",
                                color:
                                    "blue",
                                orders:
                                    "05",
                            },
                            {
                                supplier:
                                    suppliers[2],
                                label:
                                    "Urgent",
                                color:
                                    "red",
                                orders:
                                    "02",
                            },
                        ].map(
                            (
                                item,
                                index
                            ) => (
                                <FeaturedSupplier
                                    key={
                                        index
                                    }
                                    supplier={
                                        item.supplier
                                    }
                                    label={
                                        item.label
                                    }
                                    color={
                                        item.color
                                    }
                                    orders={
                                        item.orders
                                    }
                                    onClick={() =>
                                        item.supplier &&
                                        setSelectedSupplier(
                                            item.supplier
                                        )
                                    }
                                />
                            )
                        )}

                        {/* ADD FEATURED */}

                        <button
                            onClick={
                                handleAdd
                            }
                            className="flex min-h-[108px] flex-col items-center justify-center rounded-[8px] border border-dashed border-[#d6deea] bg-white transition hover:border-[#00549a] hover:bg-[#fafcff]"
                        >

                            <div className="mb-2 flex h-[21px] w-[21px] items-center justify-center rounded-full bg-[#e7effc] text-[#00549a]">
                                +
                            </div>

                            <span className="text-[11px] font-semibold text-[#00549a]">
                                Add Featured Supplier
                            </span>

                        </button>

                    </div>

                    {/* =================================================
                        DIRECTORY HEADER
                    ================================================= */}

                    <div className="mb-2 flex items-center justify-between">

                        <h2 className="text-[12px] font-bold text-[#26344d]">
                            Supplier Directory
                        </h2>

                        <div className="flex items-center gap-2">

                            {/* FILTER */}

                            <div className="relative">

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowFilters(
                                            (previous) =>
                                                !previous
                                        )
                                    }
                                    className={`flex h-[24px] items-center gap-1.5 rounded-[5px] border bg-white px-2.5 text-[11px] font-medium transition ${
                                        statusFilter !==
                                        "All"
                                            ? "border-[#00549a] text-[#00549a]"
                                            : "border-[#ccd5e2] text-[#667085]"
                                    }`}
                                >

                                    <FilterIcon />

                                    Filter

                                    {statusFilter !==
                                        "All" && (
                                        <span className="rounded-full bg-[#00549a] px-1.5 text-[11px] text-white">
                                            1
                                        </span>
                                    )}

                                </button>

                                {showFilters && (
                                    <div className="absolute right-0 top-7 z-30 w-[180px] rounded-[7px] border border-[#dfe5ee] bg-white p-3 shadow-[0_6px_18px_rgba(16,24,40,0.12)]">

                                        <div className="mb-2 text-[11px] font-bold text-[#344054]">
                                            Filter Suppliers
                                        </div>

                                        <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                                            Status
                                        </label>

                                        <select
                                            value={
                                                statusFilter
                                            }
                                            onChange={(
                                                e
                                            ) =>
                                                setStatusFilter(
                                                    e
                                                        .target
                                                        .value
                                                )
                                            }
                                            className="h-[28px] w-full rounded-[4px] border border-[#d6deeb] bg-white px-2 text-[11px] text-[#475467] outline-none focus:border-[#00549a]"
                                        >

                                            <option value="All">
                                                All
                                            </option>

                                            <option value="Active">
                                                Active
                                            </option>

                                            <option value="Inactive">
                                                Inactive
                                            </option>

                                            <option value="Suspended">
                                                Suspended
                                            </option>

                                        </select>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStatusFilter(
                                                    "All"
                                                );

                                                setShowFilters(
                                                    false
                                                );
                                            }}
                                            className="mt-2 w-full rounded-[4px] bg-[#f1f4f8] py-1.5 text-[11px] font-semibold text-[#475467] hover:bg-[#e7ebf0]"
                                        >
                                            Clear Filter
                                        </button>

                                    </div>
                                )}

                            </div>

                            {/* EXPORT */}

                            <button
                                type="button"
                                onClick={
                                    handleExport
                                }
                                className="flex h-[24px] items-center gap-1.5 rounded-[5px] border border-[#ccd5e2] bg-white px-2.5 text-[11px] font-medium text-[#667085] transition hover:border-[#00549a] hover:text-[#00549a]"
                            >
                                <ExportIcon />
                                Export
                            </button>

                        </div>

                    </div>

                    {/* ACTIVE FILTER INDICATOR */}

                    {(search ||
                        statusFilter !==
                            "All") && (
                        <div className="mb-2 flex items-center gap-2">

                            <span className="text-[11px] text-[#7b8799]">
                                Showing filtered results
                            </span>

                            {search && (
                                <span className="rounded-full bg-[#e8f1ff] px-2 py-0.5 text-[11px] font-medium text-[#00549a]">
                                    Search:{" "}
                                    {search}
                                </span>
                            )}

                            {statusFilter !==
                                "All" && (
                                <span className="rounded-full bg-[#e8f1ff] px-2 py-0.5 text-[11px] font-medium text-[#00549a]">
                                    Status:{" "}
                                    {
                                        statusFilter
                                    }
                                </span>
                            )}

                            <button
                                type="button"
                                onClick={() => {
                                    setSearch(
                                        ""
                                    );

                                    setStatusFilter(
                                        "All"
                                    );
                                }}
                                className="text-[11px] font-semibold text-[#dc2626] hover:underline"
                            >
                                Clear all
                            </button>

                        </div>
                    )}

                    {/* =================================================
                        TABLE
                    ================================================= */}

                    <div className="overflow-hidden rounded-[8px] border border-[#e0e5ee] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.02)]">

                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[760px] border-collapse">

                                <thead>

                                    <tr className="border-b border-[#e2e7ef] bg-[#f5f7fb]">

                                        <th className="w-[22%] px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                            Supplier Name
                                        </th>

                                        <th className="w-[15%] px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                            Contact Person
                                        </th>

                                        <th className="w-[22%] px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                            Phone / Email
                                        </th>

                                        <th className="w-[12%] px-3 py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                            Medicines
                                        </th>

                                        <th className="w-[13%] px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                            Last Delivery
                                        </th>

                                        <th className="w-[10%] px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                            Status
                                        </th>

                                        <th className="w-[6%] px-2 py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.45px] text-[#657287]">
                                        </th>

                                    </tr>

                                </thead>

                                <tbody>

                                    {displayedSuppliers.length ===
                                    0 ? (

                                        <tr>

                                            <td
                                                colSpan="7"
                                                className="px-6 py-14 text-center"
                                            >

                                                <div className="text-[11px] font-medium text-[#475467]">
                                                    No suppliers found
                                                </div>

                                                <div className="mt-1 text-[11px] text-[#98a2b3]">
                                                    Try changing your
                                                    search or add a
                                                    new supplier.
                                                </div>

                                            </td>

                                        </tr>

                                    ) : (

                                        displayedSuppliers.map(
                                            (
                                                supplier
                                            ) => (

                                                <tr
                                                    key={
                                                        supplier.supplier_id
                                                    }
                                                    onClick={() =>
                                                        setSelectedSupplier(
                                                            supplier
                                                        )
                                                    }
                                                    className={`cursor-pointer border-b border-[#e7ebf1] transition hover:bg-[#f8fbff] ${
                                                        selectedSupplier?.supplier_id ===
                                                        supplier.supplier_id
                                                            ? "bg-[#f2f7fc]"
                                                            : ""
                                                    }`}
                                                >

                                                    {/* SUPPLIER */}

                                                    <td className="px-3 py-3">

                                                        <div className="flex items-center gap-2">

                                                            <div className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-[#e8f1ff] text-[#00549a]">
                                                                <SupplierIcon />
                                                            </div>

                                                            <div className="min-w-0">

                                                                <div className="max-w-[130px] truncate text-[11px] font-semibold leading-[14px] text-[#26344d]">
                                                                    {
                                                                        supplier.supplier_name
                                                                    }
                                                                </div>

                                                                <div className="text-[11px] text-[#8490a4]">
                                                                    Tier 1 Partner
                                                                </div>

                                                            </div>

                                                        </div>

                                                    </td>

                                                    {/* CONTACT */}

                                                    <td className="px-3 py-3">

                                                        <div className="text-[11px] font-medium text-[#475467]">
                                                            {
                                                                supplier.contact_person ||
                                                                "—"
                                                            }
                                                        </div>

                                                    </td>

                                                    {/* PHONE / EMAIL */}

                                                    <td className="px-3 py-3">

                                                        <div className="text-[11px] text-[#475467]">
                                                            {
                                                                supplier.phone ||
                                                                "—"
                                                            }
                                                        </div>

                                                        <div className="mt-0.5 max-w-[135px] truncate text-[11px] text-[#1474b8]">
                                                            {
                                                                supplier.email ||
                                                                "—"
                                                            }
                                                        </div>

                                                    </td>

                                                    {/* MEDICINES */}

                                                    <td className="px-3 py-3 text-center">

                                                        <span className="inline-flex rounded-full bg-[#dce8fc] px-2.5 py-1 text-[11px] font-semibold text-[#46628d]">

                                                            {Math.max(
                                                                1,
                                                                Math.min(
                                                                    999,
                                                                    (
                                                                        supplier.supplier_id ||
                                                                        1
                                                                    ) *
                                                                        7
                                                                )
                                                            )}{" "}
                                                            SKU

                                                        </span>

                                                    </td>

                                                    {/* LAST DELIVERY */}

                                                    <td className="px-3 py-3">

                                                        <div className="text-[11px] text-[#667085]">
                                                            Oct 24,
                                                        </div>

                                                        <div className="text-[11px] text-[#8b95a5]">
                                                            2026
                                                        </div>

                                                    </td>

                                                    {/* STATUS */}

                                                    <td className="px-3 py-3">

                                                        <div className="flex items-center gap-1.5">

                                                            <span
                                                                className={`h-[5px] w-[5px] rounded-full ${
                                                                    supplier.status ===
                                                                    "Inactive"
                                                                        ? "bg-[#f59e0b]"
                                                                        : supplier.status ===
                                                                          "Suspended"
                                                                        ? "bg-[#dc2626]"
                                                                        : "bg-[#20b26b]"
                                                                }`}
                                                            />

                                                            <span
                                                                className={`text-[11px] font-medium ${
                                                                    supplier.status ===
                                                                    "Inactive"
                                                                        ? "text-[#b7791f]"
                                                                        : supplier.status ===
                                                                          "Suspended"
                                                                        ? "text-[#dc4444]"
                                                                        : "text-[#3d8b66]"
                                                                }`}
                                                            >
                                                                {
                                                                    supplier.status ||
                                                                    "Active"
                                                                }
                                                            </span>

                                                        </div>

                                                    </td>

                                                    {/* ACTIONS */}

                                                    <td
                                                        className="px-2 py-3"
                                                        onClick={(
                                                            e
                                                        ) =>
                                                            e.stopPropagation()
                                                        }
                                                    >

                                                        <div className="flex items-center justify-center gap-2">

                                                            <button
                                                                title="Edit"
                                                                onClick={() =>
                                                                    handleEdit(
                                                                        supplier
                                                                    )
                                                                }
                                                                className="text-[#00549a] transition hover:text-[#003d70]"
                                                            >
                                                                <EditIcon />
                                                            </button>

                                                            <button
                                                                title="Delete"
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        supplier.supplier_id
                                                                    )
                                                                }
                                                                className="text-[#dc2626] transition hover:text-[#b91c1c]"
                                                            >
                                                                <DeleteIcon />
                                                            </button>

                                                            <button
                                                                title="View"
                                                                onClick={() =>
                                                                    setSelectedSupplier(
                                                                        supplier
                                                                    )
                                                                }
                                                                className="text-[#7d8798] transition hover:text-[#26344d]"
                                                            >
                                                                <MoreIcon />
                                                            </button>

                                                        </div>

                                                    </td>

                                                </tr>

                                            )
                                        )

                                    )}

                                </tbody>

                            </table>

                        </div>

                        {/* =================================================
                            TABLE FOOTER / PAGINATION
                        ================================================= */}

                        <div className="flex items-center justify-between border-t border-[#e7ebf1] px-3 py-2">

                            <div className="text-[11px] text-[#8a94a5]">

                                {filteredSuppliers.length ===
                                0
                                    ? "0 suppliers"
                                    : `Showing ${
                                          (currentPage -
                                              1) *
                                              itemsPerPage +
                                          1
                                      }–${Math.min(
                                          currentPage *
                                              itemsPerPage,
                                          filteredSuppliers.length
                                      )} of ${
                                          filteredSuppliers.length
                                      } suppliers`}

                            </div>

                            <div className="flex items-center gap-1">

                                <button
                                    type="button"
                                    disabled={
                                        currentPage ===
                                        1
                                    }
                                    onClick={() =>
                                        setCurrentPage(
                                            (page) =>
                                                Math.max(
                                                    1,
                                                    page -
                                                        1
                                                )
                                        )
                                    }
                                    className="flex h-[22px] w-[22px] items-center justify-center rounded border border-[#d9e0ea] text-[11px] text-[#667085] transition hover:bg-[#f5f8fc] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    ‹
                                </button>

                                <div className="flex items-center gap-1">

                                    {Array.from(
                                        {
                                            length: Math.min(
                                                3,
                                                totalPages
                                            ),
                                        },
                                        (
                                            _,
                                            index
                                        ) =>
                                            index +
                                            1
                                    ).map(
                                        (
                                            page
                                        ) => (
                                            <button
                                                key={
                                                    page
                                                }
                                                type="button"
                                                onClick={() =>
                                                    setCurrentPage(
                                                        page
                                                    )
                                                }
                                                className={`flex h-[22px] w-[22px] items-center justify-center rounded border text-[11px] font-medium transition ${
                                                    currentPage ===
                                                    page
                                                        ? "border-[#00549a] bg-[#00549a] text-white"
                                                        : "border-[#d9e0ea] bg-white text-[#667085] hover:bg-[#f5f8fc]"
                                                }`}
                                            >
                                                {
                                                    page
                                                }
                                            </button>
                                        )
                                    )}

                                    {totalPages >
                                        4 && (
                                        <>
                                            <span className="px-0.5 text-[11px] text-[#98a2b3]">
                                                …
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCurrentPage(
                                                        totalPages
                                                    )
                                                }
                                                className={`flex h-[22px] w-[22px] items-center justify-center rounded border text-[11px] font-medium transition ${
                                                    currentPage ===
                                                    totalPages
                                                        ? "border-[#00549a] bg-[#00549a] text-white"
                                                        : "border-[#d9e0ea] bg-white text-[#667085] hover:bg-[#f5f8fc]"
                                                }`}
                                            >
                                                {
                                                    totalPages
                                                }
                                            </button>
                                        </>
                                    )}

                                </div>

                                <button
                                    type="button"
                                    disabled={
                                        currentPage ===
                                        totalPages
                                    }
                                    onClick={() =>
                                        setCurrentPage(
                                            (page) =>
                                                Math.min(
                                                    totalPages,
                                                    page +
                                                        1
                                                )
                                        )
                                    }
                                    className="flex h-[22px] w-[22px] items-center justify-center rounded border border-[#d9e0ea] text-[11px] text-[#667085] transition hover:bg-[#f5f8fc] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    ›
                                </button>

                            </div>

                        </div>

                    </div>

                </main>

            </div>

            {/* =================================================
                SUPPLIER DETAILS PANEL
            ================================================= */}

            {selectedSupplier && (
                <aside className="fixed right-0 top-0 z-[60] h-screen w-[340px] overflow-y-auto border-l border-[#dfe5ee] bg-white shadow-[-8px_0_25px_rgba(16,24,40,0.08)]">

                    <div className="sticky top-0 z-10 flex h-[61px] items-center justify-between border-b border-[#e5e9ef] bg-white px-5">

                        <div>

                            <div className="text-[12px] font-bold text-[#17233c]">
                                Supplier Details
                            </div>

                            <div className="mt-0.5 text-[11px] text-[#8a94a5]">
                                Supplier information
                            </div>

                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setSelectedSupplier(
                                    null
                                )
                            }
                            className="text-[#7d8798] transition hover:text-[#17233c]"
                            aria-label="Close supplier details"
                        >
                            <CloseIcon />
                        </button>

                    </div>

                    <div className="p-5">

                        <div className="mb-5 flex items-center gap-3">

                            <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#e8f1ff] text-[#00549a]">
                                <SupplierIcon />
                            </div>

                            <div className="min-w-0">

                                <h2 className="truncate text-[14px] font-bold text-[#17233c]">
                                    {
                                        selectedSupplier.supplier_name
                                    }
                                </h2>

                                <div className="mt-1 flex items-center gap-1.5">

                                    <span
                                        className={`h-[6px] w-[6px] rounded-full ${
                                            selectedSupplier.status ===
                                            "Inactive"
                                                ? "bg-[#f59e0b]"
                                                : selectedSupplier.status ===
                                                  "Suspended"
                                                ? "bg-[#dc2626]"
                                                : "bg-[#20b26b]"
                                        }`}
                                    />

                                    <span className="text-[11px] text-[#667085]">
                                        {
                                            selectedSupplier.status ||
                                            "Active"
                                        }
                                    </span>

                                </div>

                            </div>

                        </div>

                        <div className="space-y-4">

                            <Detail
                                label="Contact Person"
                                value={
                                    selectedSupplier.contact_person
                                }
                            />

                            <Detail
                                label="Email"
                                value={
                                    selectedSupplier.email
                                }
                            />

                            <Detail
                                label="Phone"
                                value={
                                    selectedSupplier.phone
                                }
                            />

                            <Detail
                                label="Address"
                                value={
                                    selectedSupplier.address
                                }
                            />

                            <Detail
                                label="City"
                                value={
                                    selectedSupplier.city
                                }
                            />

                            <Detail
                                label="Province"
                                value={
                                    selectedSupplier.province
                                }
                            />

                            <Detail
                                label="Postal Code"
                                value={
                                    selectedSupplier.postal_code
                                }
                            />

                            <Detail
                                label="Supplier ID"
                                value={
                                    selectedSupplier.supplier_id
                                }
                            />

                        </div>

                        <div className="mt-6 flex gap-2">

                            <button
                                type="button"
                                onClick={() =>
                                    handleEdit(
                                        selectedSupplier
                                    )
                                }
                                className="flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-[5px] bg-[#00549a] text-[11px] font-semibold text-white transition hover:bg-[#00447e]"
                            >
                                <EditIcon />
                                Edit Supplier
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    handleDelete(
                                        selectedSupplier.supplier_id
                                    )
                                }
                                className="flex h-[30px] items-center justify-center gap-1.5 rounded-[5px] border border-[#f1c7c7] px-3 text-[11px] font-semibold text-[#dc2626] transition hover:bg-[#fff5f5]"
                            >
                                <DeleteIcon />
                                Delete
                            </button>

                        </div>

                    </div>

                </aside>
            )}

            {/* =================================================
                ADD / EDIT PANEL
            ================================================= */}

            {showForm && (
                <aside className="fixed right-0 top-0 z-[60] h-screen w-[340px] overflow-y-auto border-l border-[#dfe5ee] bg-white shadow-[-8px_0_25px_rgba(16,24,40,0.08)]">

                    <div className="sticky top-0 z-10 flex h-[61px] items-center justify-between border-b border-[#e5e9ef] bg-white px-5">

                        <div>

                            <div className="text-[12px] font-bold text-[#17233c]">
                                {editingId
                                    ? "Edit Supplier"
                                    : "Add New Supplier"}
                            </div>

                            <div className="mt-0.5 text-[11px] text-[#8a94a5]">
                                {editingId
                                    ? "Update supplier information"
                                    : "Enter supplier information"}
                            </div>

                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setShowForm(
                                    false
                                );
                                resetForm();
                            }}
                            className="text-[#7d8798] transition hover:text-[#17233c]"
                            aria-label="Close supplier form"
                        >
                            <CloseIcon />
                        </button>

                    </div>

                    <form
                        onSubmit={
                            handleSubmit
                        }
                        className="p-5"
                    >

                        <div className="space-y-3">

                            <Input
                                label="Supplier Name"
                                name="supplier_name"
                                value={
                                    form.supplier_name
                                }
                                onChange={
                                    handleChange
                                }
                                required
                            />

                            <Input
                                label="Contact Person"
                                name="contact_person"
                                value={
                                    form.contact_person
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            <Input
                                label="Email"
                                name="email"
                                type="email"
                                value={
                                    form.email
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            <Input
                                label="Phone"
                                name="phone"
                                value={
                                    form.phone
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            <Input
                                label="Address"
                                name="address"
                                value={
                                    form.address
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            <div className="grid grid-cols-2 gap-2">

                                <Input
                                    label="City"
                                    name="city"
                                    value={
                                        form.city
                                    }
                                    onChange={
                                        handleChange
                                    }
                                />

                                <Input
                                    label="Province"
                                    name="province"
                                    value={
                                        form.province
                                    }
                                    onChange={
                                        handleChange
                                    }
                                />

                            </div>

                            <Input
                                label="Postal Code"
                                name="postal_code"
                                value={
                                    form.postal_code
                                }
                                onChange={
                                    handleChange
                                }
                            />

                        </div>

                        <div className="mt-6 flex gap-2">

                            <button
                                type="submit"
                                className="flex h-[31px] flex-1 items-center justify-center rounded-[5px] bg-[#00549a] text-[11px] font-semibold text-white transition hover:bg-[#00447e]"
                            >
                                {editingId
                                    ? "Update Supplier"
                                    : "Save Supplier"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(
                                        false
                                    );
                                    resetForm();
                                }}
                                className="h-[31px] rounded-[5px] border border-[#d6deea] bg-white px-4 text-[11px] font-semibold text-[#667085] transition hover:bg-[#f6f8fb]"
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                </aside>
            )}

        </div>
    );
};

// =============================================================
// FEATURED SUPPLIER
// =============================================================

const FeaturedSupplier = ({
    supplier,
    label,
    color,
    orders,
    onClick,
}) => {
    if (!supplier) {
        return (
            <div className="min-h-[108px] rounded-[8px] border border-[#e2e7ef] bg-white p-4">

                <div className="mb-2 text-[11px] font-semibold text-[#98a2b3]">
                    {label}
                </div>

                <div className="text-[11px] text-[#a1aab8]">
                    No supplier available
                </div>

            </div>
        );
    }

    const badgeClass =
        color === "green"
            ? "bg-[#e8f8f0] text-[#178553]"
            : color === "blue"
            ? "bg-[#e8f1ff] text-[#00549a]"
            : "bg-[#fff0f0] text-[#dc4444]";

    return (
        <button
            type="button"
            onClick={onClick}
            className="min-h-[108px] rounded-[8px] border border-[#e2e7ef] bg-white p-3 text-left transition hover:border-[#c8d6e8] hover:shadow-[0_3px_10px_rgba(16,24,40,0.05)]"
        >

            <div className="mb-2 flex items-center justify-between">

                <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                >
                    {label}
                </span>

                <span className="text-[10px] text-[#98a2b3]">
                    {orders} orders
                </span>

            </div>

            <div className="flex items-center gap-2">

                <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#e8f1ff] text-[#00549a]">
                    <SupplierIcon />
                </div>

                <div className="min-w-0">

                    <div className="truncate text-[11px] font-bold text-[#26344d]">
                        {
                            supplier.supplier_name
                        }
                    </div>

                    <div className="mt-0.5 truncate text-[10px] text-[#8a94a5]">
                        {
                            supplier.contact_person ||
                            "Supplier"
                        }
                    </div>

                </div>

            </div>

        </button>
    );
};

// =============================================================
// INPUT
// =============================================================

const Input = ({
    label,
    name,
    value,
    onChange,
    type = "text",
    required = false,
}) => {
    return (
        <div>

            <label
                htmlFor={name}
                className="mb-1 block text-[11px] font-semibold text-[#475467]"
            >
                {label}

                {required && (
                    <span className="ml-0.5 text-[#dc2626]">
                        *
                    </span>
                )}
            </label>

            <input
                id={name}
                name={name}
                type={type}
                value={value}
                onChange={onChange}
                required={required}
                className="h-[30px] w-full rounded-[5px] border border-[#d6deeb] bg-white px-2.5 text-[11px] text-[#344054] outline-none transition focus:border-[#00549a] focus:ring-1 focus:ring-[#00549a]/10"
            />

        </div>
    );
};

// =============================================================
// DETAIL
// =============================================================

const Detail = ({
    label,
    value,
}) => {
    return (
        <div className="border-b border-[#edf0f4] pb-3 last:border-b-0">

            <div className="text-[10px] font-semibold uppercase tracking-[0.4px] text-[#98a2b3]">
                {label}
            </div>

            <div className="mt-1 break-words text-[11px] font-medium text-[#344054]">
                {value || "—"}
            </div>

        </div>
    );
};

// =============================================================
// ICONS
// =============================================================

const SearchIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        className="absolute left-2.5 top-[8px] text-[#8a94a5]"
    >
        <circle
            cx="11"
            cy="11"
            r="6.5"
            stroke="currentColor"
            strokeWidth="1.8"
        />

        <path
            d="M16 16L21 21"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
        />
    </svg>
);

const SupplierIcon = () => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M3 21V7L12 3L21 7V21"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
        />

        <path
            d="M7 21V11H17V21"
            stroke="currentColor"
            strokeWidth="1.7"
        />

        <path
            d="M9 14H15M9 17H15"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
        />
    </svg>
);

const BellIcon = () => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M18 9C18 5.7 15.8 3 12 3C8.2 3 6 5.7 6 9C6 14 4 16 4 17H20C20 16 18 14 18 9Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
        />

        <path
            d="M10 21H14"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
        />
    </svg>
);

const FilterIcon = () => (
    <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M4 6H20M7 12H17M10 18H14"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
        />
    </svg>
);

const ExportIcon = () => (
    <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M12 3V15"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
        />

        <path
            d="M8 11L12 15L16 11"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
        />

        <path
            d="M5 20H19"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
        />
    </svg>
);

const EditIcon = () => (
    <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M4 20H8L19 9C20.1 7.9 20.1 6.1 19 5C17.9 3.9 16.1 3.9 15 5L4 16V20Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
        />

        <path
            d="M13.5 6.5L17.5 10.5"
            stroke="currentColor"
            strokeWidth="1.7"
        />
    </svg>
);

const DeleteIcon = () => (
    <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M4 7H20"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
        />

        <path
            d="M9 7V4H15V7"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
        />

        <path
            d="M7 7L8 20H16L17 7"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
        />
    </svg>
);

const MoreIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
    >
        <circle
            cx="5"
            cy="12"
            r="1.5"
            fill="currentColor"
        />

        <circle
            cx="12"
            cy="12"
            r="1.5"
            fill="currentColor"
        />

        <circle
            cx="19"
            cy="12"
            r="1.5"
            fill="currentColor"
        />
    </svg>
);

const CloseIcon = () => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            d="M6 6L18 18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
        />

        <path
            d="M18 6L6 18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
        />
    </svg>
);

export default Suppliers;