import {
    getPermission
} from "../Permissions.js";

// ==========================================
// PROCUREMENT OPERATIONS
// ==========================================

export const PROCUREMENT_OPERATIONS = Object.freeze({
    VIEW: "view",
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    RECEIVE: "receive",
    RETURN: "return"
});

// ==========================================
// CHECK MODULE ACCESS
// ==========================================

function canView(role, module) {
    const permission =
        getPermission(role, module);

    return (
        permission === "view" ||
        permission === "full"
    );
}

function canModify(role, module) {
    return (
        getPermission(role, module) === "full"
    );
}

// ==========================================
// CHECK PROCUREMENT OPERATION
// ==========================================

export function canPerformProcurementOperation(
    role,
    operation
) {
    if (!role) {
        return false;
    }

    switch (operation) {
        case "view":
            return canView(
                role,
                "purchaseOrders"
            );

        case "create":
        case "update":
        case "delete":
            return canModify(
                role,
                "purchaseOrders"
            );

        case "receive":
        case "return":
            return (
                canView(
                    role,
                    "purchaseOrders"
                ) &&
                canModify(
                    role,
                    "medicineStock"
                ) &&
                canModify(
                    role,
                    "transactions"
                )
            );

        default:
            return false;
    }
}

// ==========================================
// PROCUREMENT MIDDLEWARE
// ==========================================

export function requireProcurementAccess(
    operation
) {
    return (req, res, next) => {
        if (!req.auth) {
            return res.status(401).json({
                success: false,
                code: "AUTH_REQUIRED",
                message:
                    "Authentication required."
            });
        }

        const allowed =
            canPerformProcurementOperation(
                req.auth.role,
                operation
            );

        if (!allowed) {
            return res.status(403).json({
                success: false,
                code: "PROCUREMENT_ACCESS_DENIED",
                message:
                    "You are not authorised to perform this procurement operation."
            });
        }

        return next();
    };
}

// ==========================================
// ASSIGN TRUSTED OPERATION IDENTITY
// ==========================================

export function assignProcurementIdentity(
    req,
    res,
    next
) {
    if (!req.auth) {
        return res.status(401).json({
            success: false,
            code: "AUTH_REQUIRED",
            message:
                "Authentication required."
        });
    }

    if (
        req.body != null &&
        (
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        )
    ) {
        return res.status(400).json({
            success: false,
            code: "INVALID_REQUEST_BODY",
            message:
                "A valid request body is required."
        });
    }

    req.body = {
        ...(req.body || {}),

        ordered_by: req.auth.userId,

        performed_by: req.auth.userId
    };

    return next();
}