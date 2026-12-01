import React from "react";
import {
    NavLink,
    useNavigate,
} from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const Sidebar = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const userRole = String(
        user?.role || ""
    )
        .trim()
        .toLowerCase();

    const isAdmin =
        userRole === "administrator";

    const isCustomer =
        userRole === "customer";

    // ============================================================
    // STAFF NAVIGATION
    // ============================================================

const staffNavigation = [

    {
        name: "Dashboard",
        path: "/admin/dashboard",
        icon: "▦",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "procurement officer",
            "auditor"
        ]
    },

    {
        name: "Medicines",
        path: "/admin/medicines",
        icon: "▣",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "procurement officer",
            "auditor"
        ]
    },

    {
        name: "Suppliers",
        path: "/admin/suppliers",
        icon: "▤",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "procurement officer",
            "auditor"
        ]
    },

    {
        name: "Transactions",
        path: "/admin/transactions",
        icon: "↔",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "auditor"
        ]
    },

    {
        name: "Orders",
        path: "/admin/orders",
        icon: "▱",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "procurement officer",
            "auditor"
        ]
    },

    {
        name: "Reports",
        path: "/admin/reports",
        icon: "▥",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "procurement officer",
            "auditor"
        ]
    },

    {
        name: "Users",
        path: "/admin/users",
        icon: "♙",
        roles: [
            "administrator"
        ]
    },

    {
        name: "Customers",
        path: "/admin/customers",
        icon: "👥",
        roles: [
            "administrator"
        ]
    },

    {
        name: "Audit Logs",
        path: "/admin/audit-logs",
        icon: "◷",
        roles: [
            "administrator",
            "auditor"
        ]
    },

    {
        name: "Settings",
        path: "/admin/settings",
        icon: "⚙",
        roles: [
            "administrator",
            "pharmacist",
            "inventory manager",
            "procurement officer",
            "auditor"
        ]
    }
];

    // ============================================================
    // CUSTOMER NAVIGATION
    // ============================================================

    const customerNavigation = [
        {
            name: "Store",
            path: "/customer/Dashboard",
            icon: "▦",
            roles: [
                "customer",
            ],
        },

        {
            name: "Purchases",
            path: "/customer/purchases",
            icon: "▱",
            roles: [
                "customer",
            ],
        },

        {
            name: "Settings",
            path: "/customer/settings",
            icon: "⚙",
            roles: [
                "customer",
            ],
        },
    ];

    // ============================================================
    // SELECT NAVIGATION BASED ON ROLE
    // ============================================================

    const navigation = isCustomer
        ? customerNavigation
        : staffNavigation;

    const visibleNavigation =
        navigation.filter((item) =>
            item.roles.includes(userRole)
        );

    // ============================================================
    // LOGOUT
    // ============================================================

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login");
    };

    return (
        <aside className="fixed left-0 top-0 z-50 flex h-screen w-[230px] flex-col border-r border-[#e3e8ef] bg-white text-[#17233c]">

            {/* ==================================================
                LOGO
                ================================================== */}

            <div className="flex h-[68px] items-center border-b border-[#e5e9ef] px-5">

                <div className="flex items-center gap-2">

                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#00549a] text-[14px] font-bold text-white">
                        M
                    </div>

                    <div>

                        <h1 className="text-[14px] font-semibold tracking-tight">
                            MediStock
                        </h1>

                        <p className="text-[8px] text-[#8a96a8]">
                            Medical Inventory
                        </p>

                    </div>

                </div>

            </div>


            {/* ==================================================
                USER
                ================================================== */}

            <div className="border-b border-[#e5e9ef] px-4 py-3">

                <div className="flex items-center gap-2">

                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eef6fc] text-[10px] font-semibold text-[#00549a]">

                        {user?.firstName?.charAt(0) || "U"}

                    </div>

                    <div className="min-w-0 flex-1">

                        <p className="truncate text-[10px] font-semibold text-[#17233c]">

                            {user?.firstName || ""}{" "}
                            {user?.lastName || ""}

                        </p>

                        <p className="truncate text-[8px] text-[#8a96a8]">

                            {user?.role || "User"}

                        </p>

                    </div>

                </div>

            </div>


            {/* ==================================================
                NAVIGATION
                ================================================== */}

            <nav className="flex-1 overflow-y-auto px-3 py-4">

                <p className="mb-2 px-2 text-[8px] font-semibold uppercase tracking-[0.08em] text-[#9aa5b5]">

                    {isCustomer
                        ? "Customer Menu"
                        : "Main Menu"}

                </p>

                <div className="space-y-1">

                    {visibleNavigation.map(
                        (item) => (

                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 rounded-md px-3 py-2 text-[10px] font-medium transition ${
                                        isActive
                                            ? "bg-[#eef6fc] text-[#00549a]"
                                            : "text-[#59677c] hover:bg-[#f6f8fb] hover:text-[#17233c]"
                                    }`
                                }
                            >

                                <span className="flex w-4 justify-center text-[12px]">
                                    {item.icon}
                                </span>

                                <span>
                                    {item.name}
                                </span>

                            </NavLink>

                        )
                    )}

                </div>

            </nav>


            {/* ==================================================
                ADMIN INDICATOR
                ================================================== */}

            {isAdmin && (

                <div className="mx-3 mb-3 rounded-md border border-[#e3eaf2] bg-[#f8faff] px-3 py-2">

                    <p className="text-[8px] font-semibold uppercase tracking-wide text-[#8a96a8]">
                        Access
                    </p>

                    <p className="mt-0.5 text-[9px] font-medium text-[#00549a]">
                        Administrator
                    </p>

                </div>

            )}


            {/* ==================================================
                CUSTOMER INDICATOR
                ================================================== */}

            {isCustomer && (

                <div className="mx-3 mb-3 rounded-md border border-[#e3eaf2] bg-[#f8faff] px-3 py-2">

                    <p className="text-[8px] font-semibold uppercase tracking-wide text-[#8a96a8]">
                        Access
                    </p>

                    <p className="mt-0.5 text-[9px] font-medium text-[#00549a]">
                        Customer Portal
                    </p>

                </div>

            )}


            {/* ==================================================
                LOGOUT
                ================================================== */}

            <div className="border-t border-[#e5e9ef] p-3">

                <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-[10px] font-medium text-[#59677c] hover:bg-red-50 hover:text-red-600"
                >

                    <span className="text-[12px]">
                        ↪
                    </span>

                    Sign Out

                </button>

            </div>

        </aside>
    );
};

export default Sidebar;