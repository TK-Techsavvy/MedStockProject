import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const PAGE_PERMISSIONS = {

    Dashboard: {
        Administrator: "full",
        Pharmacist: "view",
        "Inventory Manager": "view",
        "Procurement Officer": "view",
        Auditor: "view",
        Customer: "none",
    },

    Medicines: {
        Administrator: "full",
        Pharmacist: "full",
        "Inventory Manager": "full",
        "Procurement Officer": "view",
        Auditor: "view",
        Customer: "none",
    },

    Suppliers: {
        Administrator: "full",
        Pharmacist: "view",
        "Inventory Manager": "view",
        "Procurement Officer": "full",
        Auditor: "view",
        Customer: "none",
    },

    Transactions: {
        Administrator: "full",
        Pharmacist: "full",
        "Inventory Manager": "full",
        "Procurement Officer": "view",
        Auditor: "view",
        Customer: "none",
    },

    Orders: {
        Administrator: "full",
        Pharmacist: "view",
        "Inventory Manager": "view",
        "Procurement Officer": "full",
        Auditor: "view",
        Customer: "none",
    },

    Reports: {
        Administrator: "full",
        Pharmacist: "view",
        "Inventory Manager": "view",
        "Procurement Officer": "view",
        Auditor: "full",
        Customer: "none",
    },

    Users: {
        Administrator: "full",
    },

    Customers: {
        Administrator: "full",
    },

    AuditLogs: {
        Administrator: "full",
        Auditor: "full",
    },

    Settings: {
        Administrator: "full",
        Pharmacist: "full",
        "Inventory Manager": "full",
        "Procurement Officer": "full",
        Auditor: "full",
        Customer: "full",
    },

    "Customer Store": {
        Customer: "full",
    }
};

const normalize = (value) =>
    String(value || "")
        .trim()
        .toLowerCase();

export const hasPagePermission = (role, page) => {

    const permissions = PAGE_PERMISSIONS[page];

    if (!permissions) return false;

    const match = Object.keys(permissions).find(
        r => normalize(r) === normalize(role)
    );

    return !!match;
};

const ProtectedRoutes = ({ children, page }) => {

    const location = useLocation();

    const { user, loading } = useAuth();

    const token = localStorage.getItem("token");

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                Loading...
            </div>
        );
    }

    if (!user || !token) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    if (page) {

        const allowed = hasPagePermission(
            user.role,
            page
        );

        if (!allowed) {

            return (
                <div className="flex items-center justify-center min-h-screen">
                    <div>
                        <h2 className="text-xl font-bold">
                            Access Denied
                        </h2>

                        <p>
                            You do not have permission to access this page.
                        </p>
                    </div>
                </div>
            );
        }
    }

    return children;
};

export default ProtectedRoutes;