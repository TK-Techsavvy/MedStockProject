// ============================================================
// MEDISTOCK ROLE PERMISSIONS
// ============================================================
//
// full = full access
// view = read-only access
// none = no access
// ============================================================

export const ROLE_PERMISSIONS = {

    Administrator: {
        dashboard: "full",
        medicines: "full",
        categories: "full",
        medicineBatches: "full",
        medicineLocations: "full",
        medicineStock: "full",
        inventoryAdjustments: "full",
        suppliers: "full",
        supplierContacts: "full",
        purchaseOrders: "full",
        transactions: "full",
        transactionItems: "full",
        inventoryReports: "full",
        notifications: "full",
        users: "full",
        userSessions: "full",
        userSettings: "full",
        permissions: "full",
        rolePermissions: "full",
        auditLogs: "full"
    },

    Pharmacist: {
        dashboard: "full",
        medicines: "full",
        categories: "full",
        medicineBatches: "full",
        medicineLocations: "full",
        medicineStock: "full",
        inventoryAdjustments: "full",
        suppliers: "view",
        supplierContacts: "view",
        purchaseOrders: "view",
        transactions: "full",
        transactionItems: "full",
        inventoryReports: "full",
        notifications: "full",
        users: "none",
        userSessions: "none",
        userSettings: "full",
        permissions: "none",
        rolePermissions: "none",
        auditLogs: "none"
    },

    "Inventory Manager": {
        dashboard: "full",
        medicines: "view",
        categories: "view",
        medicineBatches: "full",
        medicineLocations: "full",
        medicineStock: "full",
        inventoryAdjustments: "full",
        suppliers: "view",
        supplierContacts: "view",
        purchaseOrders: "view",
        transactions: "full",
        transactionItems: "full",
        inventoryReports: "full",
        notifications: "full",
        users: "none",
        userSessions: "none",
        userSettings: "full",
        permissions: "none",
        rolePermissions: "none",
        auditLogs: "none"
    },

    "Procurement Officer": {
        dashboard: "full",
        medicines: "view",
        categories: "none",
        medicineBatches: "view",
        medicineLocations: "view",
        medicineStock: "view",
        inventoryAdjustments: "none",
        suppliers: "full",
        supplierContacts: "full",
        purchaseOrders: "full",
        transactions: "view",
        transactionItems: "view",
        inventoryReports: "view",
        notifications: "full",
        users: "none",
        userSessions: "none",
        userSettings: "full",
        permissions: "none",
        rolePermissions: "none",
        auditLogs: "none"
    },

    Auditor: {
        dashboard: "full",
        medicines: "view",
        categories: "view",
        medicineBatches: "view",
        medicineLocations: "view",
        medicineStock: "view",
        inventoryAdjustments: "view",
        suppliers: "view",
        supplierContacts: "view",
        purchaseOrders: "view",
        transactions: "view",
        transactionItems: "view",
        inventoryReports: "full",
        notifications: "full",
        users: "none",
        userSessions: "view",
        userSettings: "full",
        permissions: "view",
        rolePermissions: "view",
        auditLogs: "full"
    }

};


// ============================================================
// GET PERMISSION FOR USER
// ============================================================

export const getPermission = (
    role,
    module
) => {

    if (!role) {
        return "none";
    }

    const normalizedRole =
        String(role)
            .trim();

    return (
        ROLE_PERMISSIONS[
            normalizedRole
        ]?.[module] || "none"
    );
};


// ============================================================
// CHECK FULL ACCESS
// ============================================================

export const hasFullAccess = (
    role,
    module
) => {

    return (
        getPermission(
            role,
            module
        ) === "full"
    );
};


// ============================================================
// CHECK VIEW ACCESS
// ============================================================

export const hasViewAccess = (
    role,
    module
) => {

    const permission =
        getPermission(
            role,
            module
        );

    return (
        permission === "full" ||
        permission === "view"
    );
};


// ============================================================
// CHECK ANY ACCESS
// ============================================================

export const hasAccess = (
    role,
    module
) => {

    return hasViewAccess(
        role,
        module
    );
};