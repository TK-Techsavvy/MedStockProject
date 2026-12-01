import { API_BASE_URL } from "../utils/api";
import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    useLocation,
    useNavigate
} from "react-router-dom";

const API_BASE = API_BASE_URL;

const Payment = () => {

    const location = useLocation();
    const navigate = useNavigate();

    // ============================================================
    // USER
    // ============================================================

    const storedUser = (() => {
        try {
            return JSON.parse(
                localStorage.getItem("user") || "null"
            );
        } catch {
            return null;
        }
    })();

    const customerId =
        location.state?.customerId ||
        storedUser?.customer_id ||
        storedUser?.customerId ||
        storedUser?.user_id ||
        storedUser?.userId ||
        null;

    // ============================================================
    // ITEMS FROM CUSTOMER STORE
    // ============================================================

    const items =
        location.state?.items ||
        location.state?.cart ||
        location.state?.purchaseItems ||
        [];

    // ============================================================
    // MEDICINE DETAILS
    // ============================================================

    /*
        The customer cart contains:

        medicine_id
        quantity
        prescription_code

        The database price is loaded again from:

        GET /api/customer/medicines

        This prevents the payment page from calculating
        the purchase total as R0.00 when the cart only
        contains medicine IDs and quantities.
    */

    const [medicineDetails, setMedicineDetails] =
        useState({});

    const [medicineLoading, setMedicineLoading] =
        useState(true);

    const [medicineLoadError, setMedicineLoadError] =
        useState("");

    // ============================================================
    // PRESCRIPTION STATE
    // ============================================================

    const statePrescriptionCodes =
        location.state?.prescriptionCodes ||
        location.state?.verifiedPrescriptionCodes ||
        location.state?.prescriptions ||
        {};

    const stateVerifiedPrescriptions =
        location.state?.verifiedPrescriptions ||
        location.state?.prescriptions ||
        {};

    // ============================================================
    // HELPERS
    // ============================================================

    const getMedicineId = (item) =>
        item?.medicine_id ??
        item?.medicineId ??
        item?.id ??
        null;

    const getMedicineName = (item) =>
        item?.medicine_name ||
        item?.medicineName ||
        item?.name ||
        "Medicine";

    const getMedicinePrice = (item) =>
        Number(
            item?.unit_price ??
            item?.unitPrice ??
            item?.price ??
            0
        );

    const getQuantity = (item) =>
        Number(item?.quantity || 1);

    const formatCurrency = (value) =>
        `R${Number(value || 0).toFixed(2)}`;

    const isPrescriptionRequired = (item) =>
        Boolean(
            item?.requires_prescription ??
            item?.requiresPrescription ??
            item?.prescription_code_required ??
            item?.prescriptionCodeRequired ??
            false
        );

    // ============================================================
    // GET PRESCRIPTION CODE
    // ============================================================

    const getPrescriptionCode = (item) => {

        const medicineId =
            getMedicineId(item);

        // ========================================================
        // 1. CODE DIRECTLY ON CART ITEM
        // ========================================================

        const directCode =
            item?.prescription_code ??
            item?.prescriptionCode ??
            item?.verified_prescription_code ??
            item?.verifiedPrescriptionCode ??
            item?.prescription?.prescription_code ??
            item?.prescription?.prescriptionCode ??
            item?.verifiedPrescription?.prescription_code ??
            item?.verifiedPrescription?.prescriptionCode ??
            null;

        if (
            directCode !== null &&
            directCode !== undefined &&
            String(directCode).trim()
        ) {

            return String(directCode)
                .trim()
                .toUpperCase();
        }

        // ========================================================
        // 2. LOCATION STATE PRESCRIPTION CODES
        // ========================================================

        if (
            medicineId !== null &&
            statePrescriptionCodes
        ) {

            const code =
                statePrescriptionCodes[medicineId] ??
                statePrescriptionCodes[
                    String(medicineId)
                ];

            if (
                code !== null &&
                code !== undefined
            ) {

                if (
                    typeof code === "object"
                ) {

                    const nestedCode =
                        code?.prescription_code ??
                        code?.prescriptionCode ??
                        code?.code ??
                        null;

                    if (
                        nestedCode !== null &&
                        nestedCode !== undefined &&
                        String(nestedCode).trim()
                    ) {

                        return String(nestedCode)
                            .trim()
                            .toUpperCase();
                    }

                } else if (
                    String(code).trim()
                ) {

                    return String(code)
                        .trim()
                        .toUpperCase();
                }
            }
        }

        // ========================================================
        // 3. VERIFIED PRESCRIPTIONS
        // ========================================================

        if (
            medicineId !== null &&
            stateVerifiedPrescriptions
        ) {

            const verified =
                stateVerifiedPrescriptions[
                    medicineId
                ] ??
                stateVerifiedPrescriptions[
                    String(medicineId)
                ];

            if (
                verified &&
                typeof verified === "object"
            ) {

                const verifiedCode =
                    verified?.prescription_code ??
                    verified?.prescriptionCode ??
                    verified?.code ??
                    null;

                if (
                    verifiedCode !== null &&
                    verifiedCode !== undefined &&
                    String(verifiedCode).trim()
                ) {

                    return String(verifiedCode)
                        .trim()
                        .toUpperCase();
                }

            } else if (
                verified &&
                String(verified).trim()
            ) {

                return String(verified)
                    .trim()
                    .toUpperCase();
            }
        }

        // ========================================================
        // 4. SINGLE STATE CODE
        // ========================================================

        const singleStateCode =
            location.state?.prescription_code ??
            location.state?.prescriptionCode ??
            location.state?.verifiedPrescriptionCode ??
            null;

        if (
            singleStateCode &&
            items.length === 1
        ) {

            return String(singleStateCode)
                .trim()
                .toUpperCase();
        }

        // ========================================================
        // 5. LOCAL STORAGE FALLBACK
        // ========================================================

        try {

            const storedCodes =
                JSON.parse(
                    localStorage.getItem(
                        "medistock:verifiedPrescriptionCodes"
                    ) || "{}"
                );

            if (
                medicineId !== null &&
                storedCodes
            ) {

                const storedCode =
                    storedCodes[medicineId] ??
                    storedCodes[
                        String(medicineId)
                    ];

                if (
                    storedCode !== null &&
                    storedCode !== undefined
                ) {

                    if (
                        typeof storedCode === "object"
                    ) {

                        const nestedCode =
                            storedCode?.prescription_code ??
                            storedCode?.prescriptionCode ??
                            storedCode?.code ??
                            null;

                        if (
                            nestedCode &&
                            String(nestedCode).trim()
                        ) {

                            return String(nestedCode)
                                .trim()
                                .toUpperCase();
                        }

                    } else if (
                        String(storedCode).trim()
                    ) {

                        return String(storedCode)
                            .trim()
                            .toUpperCase();
                    }
                }
            }

        } catch (storageError) {

            console.warn(
                "Could not read stored prescription codes:",
                storageError
            );
        }

        return null;
    };

    // ============================================================
    // LOAD MEDICINE PRICES
    // ============================================================

    useEffect(() => {

        const loadMedicineDetails = async () => {

            if (!items.length) {

                setMedicineDetails({});
                setMedicineLoading(false);

                return;
            }

            try {

                setMedicineLoading(true);
                setMedicineLoadError("");

                const token =
                    localStorage.getItem("token");

                const response = await fetch(
                    `${API_BASE}/customer/medicines`,
                    {
                        headers: {
                            ...(token
                                ? {
                                    Authorization:
                                        `Bearer ${token}`
                                }
                                : {})
                        }
                    }
                );

                const data =
                    await response.json();

                if (!response.ok) {

                    throw new Error(
                        data?.message ||
                        data?.error ||
                        "Unable to load medicine prices."
                    );
                }

                /*
                    GET /api/customer/medicines returns
                    the medicine array directly.
                */

                const medicines =
                    Array.isArray(data)
                        ? data
                        : Array.isArray(data?.medicines)
                            ? data.medicines
                            : Array.isArray(data?.data)
                                ? data.data
                                : [];

                const detailsMap = {};

                medicines.forEach(
                    (medicine) => {

                        const medicineId =
                            medicine?.medicine_id ??
                            medicine?.medicineId ??
                            medicine?.id;

                        if (
                            medicineId !== null &&
                            medicineId !== undefined
                        ) {

                            detailsMap[
                                String(medicineId)
                            ] = medicine;
                        }
                    }
                );

                setMedicineDetails(
                    detailsMap
                );

                // ==================================================
                // CHECK THAT CART MEDICINES WERE FOUND
                // ==================================================

                const missingMedicines =
                    items.filter(
                        (item) => {

                            const medicineId =
                                getMedicineId(item);

                            return (
                                medicineId === null ||
                                !detailsMap[
                                    String(medicineId)
                                ]
                            );
                        }
                    );

                if (
                    missingMedicines.length > 0
                ) {

                    console.warn(
                        "Some cart medicines were not found in the customer medicine list:",
                        missingMedicines
                    );
                }

            } catch (error) {

                console.error(
                    "Medicine Details Error:",
                    error
                );

                setMedicineLoadError(
                    error.message ||
                    "Unable to load medicine prices."
                );

            } finally {

                setMedicineLoading(false);
            }
        };

        loadMedicineDetails();

    }, [items]);

    // ============================================================
    // HYDRATED ITEMS
    // ============================================================

    /*
        Merge the cart item with the actual medicine record.

        Example:

        Cart:
        {
            medicine_id: 532,
            quantity: 1,
            prescription_code: "RX-..."
        }

        Database medicine:
        {
            medicine_id: 532,
            medicine_name: "Amoxicillin",
            unit_price: 85.00,
            requires_prescription: true
        }

        Result:
        {
            medicine_id: 532,
            quantity: 1,
            prescription_code: "RX-...",
            medicine_name: "Amoxicillin",
            unit_price: 85.00,
            requires_prescription: true
        }
    */

    const hydratedItems = useMemo(() => {

        return items.map((item) => {

            const medicineId =
                getMedicineId(item);

            const details =
                medicineDetails[
                    String(medicineId)
                ] || {};

            const itemPrice =
                item?.unit_price ??
                item?.unitPrice ??
                item?.price;

            const databasePrice =
                details?.unit_price ??
                details?.unitPrice ??
                details?.price ??
                0;

            const itemName =
                item?.medicine_name ??
                item?.medicineName ??
                item?.name;

            const databaseName =
                details?.medicine_name ??
                details?.medicineName ??
                details?.name ??
                "Medicine";

            const itemPrescription =
                item?.requires_prescription ??
                item?.requiresPrescription;

            const databasePrescription =
                details?.requires_prescription ??
                details?.requiresPrescription ??
                false;

            return {

                ...details,
                ...item,

                medicine_id:
                    medicineId,

                medicine_name:
                    itemName ||
                    databaseName,

                unit_price:
                    itemPrice !== null &&
                    itemPrice !== undefined
                        ? Number(itemPrice)
                        : Number(databasePrice),

                requires_prescription:
                    itemPrescription !== null &&
                    itemPrescription !== undefined
                        ? Boolean(itemPrescription)
                        : Boolean(
                            databasePrescription
                        )
            };
        });

    }, [
        items,
        medicineDetails
    ]);

    // ============================================================
    // PAYMENT
    // ============================================================

    const [paymentMethod, setPaymentMethod] =
        useState("cash");

    const [cashReceived, setCashReceived] =
        useState("");

    const [cardNumber, setCardNumber] =
        useState("");

    const [expiry, setExpiry] =
        useState("");

    const [cvv, setCvv] =
        useState("");

    const [cardholderName, setCardholderName] =
        useState("");

    // ============================================================
    // WALLET
    // ============================================================

    const [walletBalance, setWalletBalance] =
        useState(0);

    const [walletLoading, setWalletLoading] =
        useState(true);

    // ============================================================
    // PAGE
    // ============================================================

    const [processing, setProcessing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState(false);

    const [receipt, setReceipt] =
        useState(null);

    // ============================================================
    // LOAD WALLET
    // ============================================================

    useEffect(() => {

        const loadWallet = async () => {

            if (!customerId) {

                setWalletBalance(0);
                setWalletLoading(false);

                return;
            }

            try {

                setWalletLoading(true);

                const token =
                    localStorage.getItem("token");

                const response = await fetch(
                    `${API_BASE}/customer/wallet?customerId=${encodeURIComponent(
                        customerId
                    )}`,
                    {
                        headers: {
                            ...(token
                                ? {
                                    Authorization:
                                        `Bearer ${token}`
                                }
                                : {})
                        }
                    }
                );

                const data =
                    await response.json();

                if (!response.ok) {

                    throw new Error(
                        data?.message ||
                        "Unable to load wallet."
                    );
                }

                const balance = Number(
                    data?.wallet?.balance ??
                    data?.balance ??
                    0
                );

                setWalletBalance(
                    Number.isFinite(balance)
                        ? balance
                        : 0
                );

            } catch (err) {

                console.error(
                    "Wallet Error:",
                    err
                );

                setWalletBalance(0);

            } finally {

                setWalletLoading(false);
            }
        };

        loadWallet();

    }, [customerId]);

    // ============================================================
    // TOTAL
    // ============================================================

    const total = useMemo(() => {

        return hydratedItems.reduce(
            (sum, item) =>
                sum +
                getMedicinePrice(item) *
                getQuantity(item),
            0
        );

    }, [hydratedItems]);

    // ============================================================
    // WALLET AMOUNT
    // ============================================================

    const walletApplied = useMemo(() => {

        return Math.min(
            Math.max(walletBalance, 0),
            Math.max(total, 0)
        );

    }, [
        walletBalance,
        total
    ]);

    // ============================================================
    // AMOUNT STILL DUE
    // ============================================================

    const amountDue = useMemo(() => {

        return Math.max(
            total - walletApplied,
            0
        );

    }, [
        total,
        walletApplied
    ]);

    // ============================================================
    // CHANGE
    // ============================================================

    const change = useMemo(() => {

        const received =
            Number(cashReceived || 0);

        if (received <= amountDue) {
            return 0;
        }

        return received - amountDue;

    }, [
        cashReceived,
        amountDue
    ]);

    // ============================================================
    // PRESCRIPTION VALIDATION
    // ============================================================

    const prescriptionValidation = useMemo(() => {

        const missing = [];
        const codes = [];

        hydratedItems.forEach(
            (item) => {

                if (
                    !isPrescriptionRequired(item)
                ) {
                    return;
                }

                const medicineId =
                    getMedicineId(item);

                const medicineName =
                    getMedicineName(item);

                const code =
                    getPrescriptionCode(item);

                if (!code) {

                    missing.push({
                        medicine_id:
                            medicineId,

                        medicine_name:
                            medicineName
                    });

                } else {

                    codes.push({
                        medicine_id:
                            medicineId,

                        medicine_name:
                            medicineName,

                        prescription_code:
                            code
                    });
                }
            }
        );

        return {

            missing,

            codes,

            valid:
                missing.length === 0
        };

    }, [
        hydratedItems,
        statePrescriptionCodes,
        stateVerifiedPrescriptions,
        location.state
    ]);

    // ============================================================
    // FORMAT CARD NUMBER
    // ============================================================

    const formatCardNumber = (value) => {

        const digits = value
            .replace(/\D/g, "")
            .slice(0, 16);

        return digits
            .replace(/(.{4})/g, "$1 ")
            .trim();
    };

    // ============================================================
    // FORMAT EXPIRY
    // ============================================================

    const formatExpiry = (value) => {

        const digits = value
            .replace(/\D/g, "")
            .slice(0, 4);

        if (digits.length <= 2) {
            return digits;
        }

        return (
            digits.slice(0, 2) +
            "/" +
            digits.slice(2)
        );
    };

    // ============================================================
    // VALIDATE PAYMENT
    // ============================================================

    const validatePayment = () => {

        setError("");

        if (medicineLoading) {

            setError(
                "Medicine prices are still loading. Please wait a moment and try again."
            );

            return false;
        }

        if (medicineLoadError) {

            setError(
                "Medicine prices could not be loaded. Please return to the store and try again."
            );

            return false;
        }

        if (!customerId) {

            setError(
                "Customer account could not be identified. Please log in again."
            );

            return false;
        }

        if (!items.length) {

            setError(
                "There are no medicines in this purchase."
            );

            return false;
        }

        // ========================================================
        // PRESCRIPTION VALIDATION
        // ========================================================

        if (
            !prescriptionValidation.valid
        ) {

            const firstMissing =
                prescriptionValidation.missing[0];

            setError(
                `${firstMissing.medicine_name} requires a valid prescription code before it can be purchased. Please return to the medicine store, verify the prescription code, and add the medicine to the cart again.`
            );

            return false;
        }

        // ========================================================
        // TOTAL VALIDATION
        // ========================================================

        if (total <= 0) {

            setError(
                "The purchase total could not be calculated. Please return to the medicine store and try again."
            );

            return false;
        }

        // ========================================================
        // WALLET COVERS EVERYTHING
        // ========================================================

        if (amountDue <= 0) {
            return true;
        }

        // ========================================================
        // CASH
        // ========================================================

        if (paymentMethod === "cash") {

            const received =
                Number(cashReceived || 0);

            if (
                !cashReceived ||
                received <= 0
            ) {

                setError(
                    "Please enter the amount of cash received."
                );

                return false;
            }

            if (received < amountDue) {

                setError(
                    `Insufficient cash. The remaining amount due is ${formatCurrency(
                        amountDue
                    )}.`
                );

                return false;
            }
        }

        // ========================================================
        // CARD
        // ========================================================

        if (paymentMethod === "card") {

            const cleanCardNumber =
                cardNumber.replace(/\s/g, "");

            if (
                cleanCardNumber.length !== 16
            ) {

                setError(
                    "Please enter a valid 16-digit card number."
                );

                return false;
            }

            if (
                !/^\d{2}\/\d{2}$/.test(
                    expiry
                )
            ) {

                setError(
                    "Please enter the card expiry date in MM/YY format."
                );

                return false;
            }

            if (
                !/^\d{3,4}$/.test(cvv)
            ) {

                setError(
                    "Please enter a valid 3 or 4 digit CVV."
                );

                return false;
            }

            if (
                !cardholderName.trim()
            ) {

                setError(
                    "Please enter the cardholder name."
                );

                return false;
            }
        }

        return true;
    };

    // ============================================================
    // COMPLETE PURCHASE
    // ============================================================

    const completePurchase = async () => {

        if (!validatePayment()) {
            return;
        }

        setProcessing(true);
        setError("");

        try {

            const token =
                localStorage.getItem("token");

            // ====================================================
            // FINAL PAYMENT METHOD
            // ====================================================

            let finalPaymentMethod;

            if (amountDue <= 0) {

                finalPaymentMethod =
                    "Wallet";

            } else if (
                paymentMethod === "cash"
            ) {

                finalPaymentMethod =
                    "Cash";

            } else {

                finalPaymentMethod =
                    "Card";
            }

            // ====================================================
            // PURCHASE ITEMS
            // ====================================================

            const purchaseItems =
                hydratedItems.map(
                    item => {

                        const medicineId =
                            getMedicineId(item);

                        const quantity =
                            getQuantity(item);

                        const prescriptionCode =
                            getPrescriptionCode(item);

                        return {

                            medicine_id:
                                medicineId,

                            medicineId:
                                medicineId,

                            quantity:
                                quantity,

                            prescription_code:
                                prescriptionCode,

                            prescriptionCode:
                                prescriptionCode
                        };
                    }
                );

            // ====================================================
            // FINAL PRESCRIPTION SAFETY CHECK
            // ====================================================

            const missingPrescription =
                purchaseItems.find(
                    (purchaseItem, index) => {

                        const originalItem =
                            hydratedItems[index];

                        return (
                            isPrescriptionRequired(
                                originalItem
                            ) &&
                            !purchaseItem
                                .prescription_code
                        );
                    }
                );

            if (
                missingPrescription
            ) {

                const missingIndex =
                    purchaseItems.indexOf(
                        missingPrescription
                    );

                const missingMedicine =
                    hydratedItems[
                        missingIndex
                    ];

                throw new Error(
                    `${getMedicineName(
                        missingMedicine
                    )} requires a valid prescription code before it can be purchased.`
                );
            }

            // ====================================================
            // PAYLOAD
            // ====================================================

            const payload = {

                customer_id:
                    customerId,

                customerId:
                    customerId,

                items:
                    purchaseItems,

                payment_method:
                    finalPaymentMethod,

                paymentMethod:
                    finalPaymentMethod,

                wallet_amount:
                    walletApplied,

                walletAmount:
                    walletApplied,

                amount_paid:
                    amountDue <= 0
                        ? 0
                        : paymentMethod === "cash"
                            ? Number(
                                cashReceived
                            )
                            : Number(
                                amountDue
                            ),

                amountPaid:
                    amountDue <= 0
                        ? 0
                        : paymentMethod === "cash"
                            ? Number(
                                cashReceived
                            )
                            : Number(
                                amountDue
                            )
            };

            // ====================================================
            // CARD
            // ====================================================

            if (
                amountDue > 0 &&
                paymentMethod === "card"
            ) {

                const cleanCardNumber =
                    cardNumber.replace(
                        /\s/g,
                        ""
                    );

                payload.card_number =
                    cleanCardNumber;

                payload.cardNumber =
                    cleanCardNumber;

                payload.card_expiry =
                    expiry;

                payload.cardExpiry =
                    expiry;

                payload.card_cvv =
                    cvv;

                payload.cardCvv =
                    cvv;

                payload.card_name =
                    cardholderName.trim();

                payload.cardName =
                    cardholderName.trim();
            }

            // ====================================================
            // DEBUG
            // ====================================================

            console.log(
                "Customer payment:",
                {
                    customer_id:
                        customerId,

                    payment_method:
                        finalPaymentMethod,

                    purchase_total:
                        total,

                    wallet_balance:
                        walletBalance,

                    wallet_amount:
                        walletApplied,

                    amount_due:
                        amountDue,

                    items:
                        purchaseItems.map(
                            item => ({
                                medicine_id:
                                    item.medicine_id,

                                quantity:
                                    item.quantity,

                                prescription_code:
                                    item.prescription_code
                            })
                        )
                }
            );

            // ====================================================
            // API
            // ====================================================

            const response = await fetch(
                `${API_BASE}/customer/purchase`,
                {
                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        ...(token
                            ? {
                                Authorization:
                                    `Bearer ${token}`
                            }
                            : {})
                    },

                    body:
                        JSON.stringify(
                            payload
                        )
                }
            );

            const data =
                await response.json();

            if (!response.ok) {

                throw new Error(
                    data?.message ||
                    data?.error ||
                    "Payment could not be completed."
                );
            }

            // ====================================================
            // RECEIPT
            // ====================================================

            const transaction =
                data?.transaction ||
                {};

            const receiptData = {

                transactionId:
                    transaction.transaction_id ??
                    data.transaction_id ??
                    data.transactionId ??
                    null,

                receiptNumber:
                    transaction.receipt_number ??
                    data.receipt_number ??
                    data.receiptNumber ??
                    transaction.transaction_number ??
                    data.transaction_number ??
                    null,

                customerId:
                    customerId,

                paymentMethod:
                    transaction.payment_method ??
                    data.payment_method ??
                    finalPaymentMethod,

                total:
                    Number(
                        transaction.total_amount ??
                        data.total ??
                        total
                    ),

                walletApplied:
                    Number(
                        transaction.wallet_applied ??
                        data.wallet_applied ??
                        walletApplied
                    ),

                amountDue:
                    Number(
                        transaction.amount_due_after_wallet ??
                        data.amount_due_after_wallet ??
                        amountDue
                    ),

                amountPaid:
                    Number(
                        transaction.amount_paid ??
                        data.amount_paid ??
                        0
                    ),

                change:
                    Number(
                        transaction.change ??
                        data.change ??
                        0
                    ),

                walletBalanceAfter:
                    Number(
                        transaction.wallet_balance_after ??
                        data.wallet_balance_after ??
                        Math.max(
                            walletBalance -
                            walletApplied,
                            0
                        )
                    ),

                items:
                    transaction.items ||
                    data.items ||
                    hydratedItems.map(
                        item => ({

                            medicine_id:
                                getMedicineId(
                                    item
                                ),

                            medicine_name:
                                getMedicineName(
                                    item
                                ),

                            quantity:
                                getQuantity(
                                    item
                                ),

                            unit_price:
                                getMedicinePrice(
                                    item
                                ),

                            total:
                                getMedicinePrice(
                                    item
                                ) *
                                getQuantity(
                                    item
                                ),

                            prescription_code:
                                getPrescriptionCode(
                                    item
                                )
                        })
                    ),

                createdAt:
                    transaction.transaction_date ||
                    transaction.created_at ||
                    data.created_at ||
                    new Date().toISOString()
            };

            // ====================================================
            // SAVE RECEIPT
            // ====================================================

            localStorage.setItem(
                "lastPurchaseReceipt",
                JSON.stringify(
                    receiptData
                )
            );

            // ====================================================
            // CLEAR TEMPORARY PRESCRIPTION CODES
            // ====================================================

            try {

                const storedCodes =
                    JSON.parse(
                        localStorage.getItem(
                            "medistock:verifiedPrescriptionCodes"
                        ) || "{}"
                    );

                prescriptionValidation.codes.forEach(
                    verified => {

                        delete storedCodes[
                            verified.medicine_id
                        ];
                    }
                );

                localStorage.setItem(
                    "medistock:verifiedPrescriptionCodes",
                    JSON.stringify(
                        storedCodes
                    )
                );

            } catch (storageError) {

                console.warn(
                    "Could not clear stored prescription codes:",
                    storageError
                );
            }

            setReceipt(
                receiptData
            );

            setWalletBalance(
                receiptData.walletBalanceAfter
            );

            setSuccess(true);

        } catch (err) {

            console.error(
                "Payment Error:",
                err
            );

            setError(
                err.message ||
                "Payment failed."
            );

        } finally {

            setProcessing(false);
        }
    };

    // ============================================================
    // PRINT RECEIPT
    // ============================================================

    const printReceipt = () => {

        if (!receipt) {
            return;
        }

        const rows =
            (receipt.items || [])
                .map(item => {

                    const quantity =
                        Number(
                            item.quantity || 1
                        );

                    const price =
                        Number(
                            item.unit_price ??
                            item.price ??
                            0
                        );

                    const lineTotal =
                        Number(
                            item.total ??
                            price * quantity
                        );

                    return `
                        <tr>
                            <td>
                                ${getMedicineName(item)}
                            </td>
                            <td>
                                ${quantity}
                            </td>
                            <td>
                                R${price.toFixed(2)}
                            </td>
                            <td>
                                R${lineTotal.toFixed(2)}
                            </td>
                        </tr>
                    `;
                })
                .join("");

        const printWindow =
            window.open(
                "",
                "_blank",
                "width=800,height=700"
            );

        if (!printWindow) {

            alert(
                "Please allow pop-ups to print the receipt."
            );

            return;
        }

        printWindow.document.write(`
            <!DOCTYPE html>

            <html>

            <head>

                <title>
                    MediStock Receipt
                </title>

                <style>

                    body {
                        font-family: Arial, sans-serif;
                        padding: 30px;
                        color: #17233c;
                    }

                    .receipt {
                        max-width: 700px;
                        margin: auto;
                    }

                    h1 {
                        text-align: center;
                    }

                    .info {
                        font-size: 12px;
                        margin-bottom: 20px;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                    }

                    th,
                    td {
                        border: 1px solid #ddd;
                        padding: 8px;
                        font-size: 12px;
                    }

                    th {
                        background: #f4f7fa;
                    }

                    .summary {
                        width: 300px;
                        margin-left: auto;
                        margin-top: 20px;
                    }

                    .row {
                        display: flex;
                        justify-content: space-between;
                        padding: 5px 0;
                        font-size: 12px;
                    }

                    .wallet {
                        color: #087443;
                    }

                    .total {
                        border-top: 1px solid #ddd;
                        font-weight: bold;
                        font-size: 16px;
                    }

                    .footer {
                        text-align: center;
                        margin-top: 30px;
                        font-size: 11px;
                        color: #777;
                    }

                </style>

            </head>

            <body>

                <div class="receipt">

                    <h1>
                        MediStock
                    </h1>

                    <div class="info">

                        <strong>
                            Receipt:
                        </strong>
                        ${receipt.receiptNumber || "N/A"}

                        <br />

                        <strong>
                            Transaction:
                        </strong>
                        ${receipt.transactionId || "N/A"}

                        <br />

                        <strong>
                            Payment:
                        </strong>
                        ${receipt.paymentMethod}

                        <br />

                        <strong>
                            Date:
                        </strong>
                        ${new Date(
                            receipt.createdAt
                        ).toLocaleString()}

                    </div>

                    <table>

                        <thead>

                            <tr>

                                <th>
                                    Medicine
                                </th>

                                <th>
                                    Qty
                                </th>

                                <th>
                                    Unit Price
                                </th>

                                <th>
                                    Total
                                </th>

                            </tr>

                        </thead>

                        <tbody>

                            ${rows}

                        </tbody>

                    </table>

                    <div class="summary">

                        <div class="row">

                            <span>
                                Purchase Total
                            </span>

                            <span>
                                R${Number(
                                    receipt.total
                                ).toFixed(2)}
                            </span>

                        </div>

                        <div class="row wallet">

                            <span>
                                Wallet Used
                            </span>

                            <span>
                                -R${Number(
                                    receipt.walletApplied
                                ).toFixed(2)}
                            </span>

                        </div>

                        <div class="row">

                            <span>
                                Amount Due
                            </span>

                            <span>
                                R${Number(
                                    receipt.amountDue
                                ).toFixed(2)}
                            </span>

                        </div>

                        ${
                            receipt.paymentMethod === "Cash"
                                ? `
                                    <div class="row">
                                        <span>
                                            Cash Received
                                        </span>
                                        <span>
                                            R${Number(
                                                receipt.amountPaid
                                            ).toFixed(2)}
                                        </span>
                                    </div>

                                    <div class="row">
                                        <span>
                                            Change
                                        </span>
                                        <span>
                                            R${Number(
                                                receipt.change
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                `
                                : ""
                        }

                        <div class="row">

                            <span>
                                Wallet Balance
                            </span>

                            <span>
                                R${Number(
                                    receipt.walletBalanceAfter
                                ).toFixed(2)}
                            </span>

                        </div>

                    </div>

                    <div class="footer">

                        Thank you for shopping with MediStock.

                        <br />

                        Please keep this receipt for your records.

                    </div>

                </div>

            </body>

            </html>
        `);

        printWindow.document.close();

        printWindow.focus();

        setTimeout(() => {
            printWindow.print();
        }, 300);
    };

    // ============================================================
    // EMPTY
    // ============================================================

    if (
        !items.length &&
        !success
    ) {

        return (

            <div className="min-h-screen bg-[#f6f8fb] p-6">

                <div className="max-w-4xl mx-auto">

                    <div className="bg-white border border-[#dfe5ec] rounded-lg p-8 text-center">

                        <h2 className="text-[16px] font-semibold text-[#17233c]">
                            No items to purchase
                        </h2>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/customer/dashboard"
                                )
                            }
                            className="mt-5 px-5 py-2 bg-[#00549a] text-white rounded-md text-[11px]"
                        >
                            Back to Medicine Store
                        </button>

                    </div>

                </div>

            </div>
        );
    }

    // ============================================================
    // SUCCESS
    // ============================================================

    if (
        success &&
        receipt
    ) {

        return (

            <div className="min-h-screen bg-[#f6f8fb] p-6">

                <div className="max-w-4xl mx-auto">

                    <div className="bg-white border border-[#dfe5ec] rounded-lg">

                        <div className="p-6 border-b border-[#e5e9ef]">

                            <h1 className="text-[18px] font-semibold text-[#17233c]">
                                Payment Successful
                            </h1>

                            <p className="text-[10px] text-[#6b7280] mt-1">
                                Your purchase has been completed successfully.
                            </p>

                        </div>

                        <div className="p-6">

                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">

                                <div className="border border-[#e1e6ec] rounded-md p-3">

                                    <p className="text-[9px] text-[#7a8494]">
                                        Receipt
                                    </p>

                                    <p className="text-[10px] font-semibold text-[#17233c]">
                                        {receipt.receiptNumber || "N/A"}
                                    </p>

                                </div>

                                <div className="border border-[#e1e6ec] rounded-md p-3">

                                    <p className="text-[9px] text-[#7a8494]">
                                        Payment
                                    </p>

                                    <p className="text-[10px] font-semibold text-[#17233c]">
                                        {receipt.paymentMethod}
                                    </p>

                                </div>

                                <div className="border border-[#e1e6ec] rounded-md p-3">

                                    <p className="text-[9px] text-[#7a8494]">
                                        Total
                                    </p>

                                    <p className="text-[10px] font-semibold text-[#17233c]">
                                        {formatCurrency(
                                            receipt.total
                                        )}
                                    </p>

                                </div>

                                <div className="border border-[#e1e6ec] rounded-md p-3">

                                    <p className="text-[9px] text-green-700">
                                        Wallet Used
                                    </p>

                                    <p className="text-[10px] font-semibold text-green-700">
                                        {formatCurrency(
                                            receipt.walletApplied
                                        )}
                                    </p>

                                </div>

                                <div className="border border-[#e1e6ec] rounded-md p-3">

                                    <p className="text-[9px] text-[#7a8494]">
                                        Wallet Balance
                                    </p>

                                    <p className="text-[10px] font-semibold text-[#00549a]">
                                        {formatCurrency(
                                            receipt.walletBalanceAfter
                                        )}
                                    </p>

                                </div>

                            </div>

                            <div className="border border-[#e1e6ec] rounded-md overflow-hidden mt-5">

                                <table className="w-full">

                                    <thead className="bg-[#f7f9fb]">

                                        <tr>

                                            <th className="text-left px-3 py-2 text-[9px]">
                                                Medicine
                                            </th>

                                            <th className="text-center px-3 py-2 text-[9px]">
                                                Quantity
                                            </th>

                                            <th className="text-right px-3 py-2 text-[9px]">
                                                Unit Price
                                            </th>

                                            <th className="text-right px-3 py-2 text-[9px]">
                                                Total
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {receipt.items.map(
                                            (item, index) => {

                                                const quantity =
                                                    Number(
                                                        item.quantity || 1
                                                    );

                                                const price =
                                                    Number(
                                                        item.unit_price ??
                                                        item.price ??
                                                        0
                                                    );

                                                const lineTotal =
                                                    Number(
                                                        item.total ??
                                                        price *
                                                        quantity
                                                    );

                                                return (

                                                    <tr
                                                        key={index}
                                                        className="border-t border-[#edf0f4]"
                                                    >

                                                        <td className="px-3 py-2 text-[10px]">
                                                            {getMedicineName(item)}
                                                        </td>

                                                        <td className="px-3 py-2 text-[10px] text-center">
                                                            {quantity}
                                                        </td>

                                                        <td className="px-3 py-2 text-[10px] text-right">
                                                            {formatCurrency(price)}
                                                        </td>

                                                        <td className="px-3 py-2 text-[10px] text-right font-medium">
                                                            {formatCurrency(lineTotal)}
                                                        </td>

                                                    </tr>
                                                );
                                            }
                                        )}

                                    </tbody>

                                </table>

                            </div>

                            <div className="flex justify-end mt-5">

                                <div className="w-full md:w-72">

                                    <div className="flex justify-between py-1">

                                        <span className="text-[10px]">
                                            Purchase Total
                                        </span>

                                        <span className="text-[10px] font-semibold">
                                            {formatCurrency(
                                                receipt.total
                                            )}
                                        </span>

                                    </div>

                                    <div className="flex justify-between py-1 text-green-700">

                                        <span className="text-[10px]">
                                            Wallet Used
                                        </span>

                                        <span className="text-[10px] font-semibold">
                                            -{formatCurrency(
                                                receipt.walletApplied
                                            )}
                                        </span>

                                    </div>

                                    <div className="flex justify-between border-t border-[#e5e9ef] pt-2 mt-1">

                                        <span className="text-[10px] font-semibold">
                                            Amount Due
                                        </span>

                                        <span className="text-[11px] font-bold text-[#00549a]">
                                            {formatCurrency(
                                                receipt.amountDue
                                            )}
                                        </span>

                                    </div>

                                    {receipt.paymentMethod === "Cash" && (

                                        <>

                                            <div className="flex justify-between py-1">

                                                <span className="text-[10px]">
                                                    Cash Received
                                                </span>

                                                <span className="text-[10px]">
                                                    {formatCurrency(
                                                        receipt.amountPaid
                                                    )}
                                                </span>

                                            </div>

                                            <div className="flex justify-between py-1">

                                                <span className="text-[10px]">
                                                    Change
                                                </span>

                                                <span className="text-[10px] font-semibold text-green-700">
                                                    {formatCurrency(
                                                        receipt.change
                                                    )}
                                                </span>

                                            </div>

                                        </>

                                    )}

                                </div>

                            </div>

                            <div className="flex gap-2 mt-6">

                                <button
                                    type="button"
                                    onClick={printReceipt}
                                    className="px-4 py-2 bg-[#00549a] text-white rounded-md text-[10px] font-medium"
                                >
                                    Print Receipt
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            "/customer/purchases"
                                        )
                                    }
                                    className="px-4 py-2 bg-white border border-[#ccd4de] rounded-md text-[10px]"
                                >
                                    My Purchases
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            "/customer/dashboard"
                                        )
                                    }
                                    className="px-4 py-2 bg-white border border-[#ccd4de] rounded-md text-[10px]"
                                >
                                    Continue Shopping
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            </div>
        );
    }

    // ============================================================
    // PAYMENT PAGE
    // ============================================================

    return (

        <div className="min-h-screen bg-[#f6f8fb] p-6">

            <div className="max-w-6xl mx-auto">

                <div className="mb-5">

                    <h1 className="text-[18px] font-semibold text-[#17233c]">
                        Payment
                    </h1>

                    <p className="text-[10px] text-[#6b7280] mt-1">
                        Your wallet balance is automatically applied first.
                    </p>

                </div>

                {error && (

                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-[10px]">

                        <strong>
                            Payment Error:
                        </strong>{" "}

                        {error}

                    </div>

                )}

                {medicineLoading && (

                    <div className="mb-4 bg-blue-50 border border-blue-200 text-blue-700 rounded-md px-4 py-3 text-[10px]">

                        Loading current medicine prices...

                    </div>

                )}

                {medicineLoadError && (

                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-[10px]">

                        Unable to load the current medicine prices.

                    </div>

                )}

                {/* ====================================================
                    PRESCRIPTION STATUS
                ===================================================== */}

                {prescriptionValidation.codes.length > 0 && (

                    <div className="mb-5 bg-green-50 border border-green-200 rounded-lg">

                        <div className="px-4 py-3">

                            <p className="text-[10px] font-semibold text-green-700">
                                Prescription verification
                            </p>

                            {prescriptionValidation.codes.map(
                                (prescription, index) => (

                                    <div
                                        key={`${prescription.medicine_id}-${index}`}
                                        className="flex flex-col md:flex-row md:justify-between md:items-center mt-2"
                                    >

                                        <span className="text-[10px] text-green-700">
                                            ✓ {prescription.medicine_name}
                                        </span>

                                        <span className="text-[9px] font-mono text-green-700">
                                            Code verified
                                        </span>

                                    </div>
                                )
                            )}

                        </div>

                    </div>
                )}

                {/* ====================================================
                    MISSING PRESCRIPTION WARNING
                ===================================================== */}

                {prescriptionValidation.missing.length > 0 && (

                    <div className="mb-5 bg-red-50 border border-red-200 rounded-lg">

                        <div className="px-4 py-3">

                            <p className="text-[10px] font-semibold text-red-700">
                                Prescription verification required
                            </p>

                            {prescriptionValidation.missing.map(
                                (prescription, index) => (

                                    <div
                                        key={`${prescription.medicine_id}-${index}`}
                                        className="mt-1"
                                    >

                                        <p className="text-[10px] text-red-700">
                                            {prescription.medicine_name}
                                            {" "}
                                            requires a valid prescription code.
                                        </p>

                                    </div>
                                )
                            )}

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/customer/dashboard"
                                    )
                                }
                                className="mt-3 px-3 py-1.5 bg-white border border-red-300 text-red-700 rounded-md text-[9px]"
                            >
                                Return to Medicine Store
                            </button>

                        </div>

                    </div>
                )}

                {/* ====================================================
                    WALLET
                ===================================================== */}

                <div className="bg-white border border-[#dfe5ec] rounded-lg mb-5">

                    <div className="p-5">

                        <div className="flex flex-col md:flex-row md:justify-between gap-5">

                            <div>

                                <p className="text-[9px] uppercase text-[#7a8494]">
                                    Wallet Balance
                                </p>

                                <p className="text-[20px] font-bold text-[#00549a] mt-1">

                                    {walletLoading
                                        ? "Loading..."
                                        : formatCurrency(
                                            walletBalance
                                        )}

                                </p>

                            </div>

                            <div className="w-full md:w-[420px]">

                                <div className="flex justify-between text-[10px]">

                                    <span>
                                        Purchase Total
                                    </span>

                                    <span className="font-semibold">
                                        {medicineLoading
                                            ? "Loading..."
                                            : formatCurrency(
                                                total
                                            )}
                                    </span>

                                </div>

                                <div className="flex justify-between text-[10px] text-green-700 mt-1">

                                    <span>
                                        Wallet Applied
                                    </span>

                                    <span className="font-semibold">
                                        {medicineLoading
                                            ? "Loading..."
                                            : `-${formatCurrency(
                                                walletApplied
                                            )}`}
                                    </span>

                                </div>

                                <div className="border-t border-[#e5e9ef] mt-2 pt-2 flex justify-between">

                                    <span className="text-[10px] font-semibold">
                                        Amount Still Due
                                    </span>

                                    <span className="text-[12px] font-bold text-[#00549a]">
                                        {medicineLoading
                                            ? "Loading..."
                                            : formatCurrency(
                                                amountDue
                                            )}
                                    </span>

                                </div>

                            </div>

                        </div>

                        {walletBalance > 0 && (

                            <div className="mt-4 bg-green-50 border border-green-200 rounded-md px-3 py-2">

                                <p className="text-[10px] text-green-700">

                                    ✓ Wallet funds will be used first for this purchase.

                                </p>

                            </div>

                        )}

                    </div>

                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                    {/* ==================================================
                        PAYMENT METHOD
                    =================================================== */}

                    <div className="lg:col-span-2">

                        <div className="bg-white border border-[#dfe5ec] rounded-lg">

                            <div className="px-5 py-4 border-b border-[#e5e9ef]">

                                <h2 className="text-[12px] font-semibold text-[#17233c]">
                                    {amountDue <= 0
                                        ? "Wallet Payment"
                                        : "Select Payment Method"}
                                </h2>

                            </div>

                            <div className="p-5">

                                {amountDue <= 0 ? (

                                    <div className="bg-green-50 border border-green-200 rounded-md p-5">

                                        <p className="text-[12px] font-semibold text-green-700">
                                            Wallet covers the entire purchase
                                        </p>

                                        <p className="text-[10px] text-green-700 mt-1">

                                            {formatCurrency(
                                                walletApplied
                                            )}{" "}
                                            will be deducted from your wallet.

                                        </p>

                                    </div>

                                ) : (

                                    <>

                                        <div className="grid grid-cols-2 gap-3">

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setPaymentMethod("cash");
                                                    setError("");
                                                }}
                                                className={`border rounded-md p-4 text-left ${
                                                    paymentMethod === "cash"
                                                        ? "border-[#00549a] bg-[#f1f7fc]"
                                                        : "border-[#dfe5ec]"
                                                }`}
                                            >

                                                <p className="text-[13px] font-semibold text-[#17233c]">
                                                    Cash
                                                </p>

                                                <p className="text-[9px] text-[#7a8494] mt-1">
                                                    Pay remaining balance with cash
                                                </p>

                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setPaymentMethod("card");
                                                    setError("");
                                                }}
                                                className={`border rounded-md p-4 text-left ${
                                                    paymentMethod === "card"
                                                        ? "border-[#00549a] bg-[#f1f7fc]"
                                                        : "border-[#dfe5ec]"
                                                }`}
                                            >

                                                <p className="text-[13px] font-semibold text-[#17233c]">
                                                    Card
                                                </p>

                                                <p className="text-[9px] text-[#7a8494] mt-1">
                                                    Pay remaining balance with card
                                                </p>

                                            </button>

                                        </div>

                                        {/* ==================================================
                                            CASH
                                        =================================================== */}

                                        {paymentMethod === "cash" && (

                                            <div className="mt-5">

                                                <label className="block text-[10px] font-medium mb-1">
                                                    Cash Received
                                                </label>

                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={cashReceived}
                                                    onChange={(e) =>
                                                        setCashReceived(
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Enter cash amount"
                                                    className="w-full border border-[#ccd4de] rounded-md px-3 py-2 text-[11px]"
                                                />

                                                <div className="flex justify-between mt-3 text-[10px]">

                                                    <span>
                                                        Remaining Due
                                                    </span>

                                                    <span className="font-semibold">
                                                        {formatCurrency(
                                                            amountDue
                                                        )}
                                                    </span>

                                                </div>

                                                <div className="flex justify-between mt-1 text-[10px]">

                                                    <span>
                                                        Change
                                                    </span>

                                                    <span className="font-semibold text-green-700">
                                                        {formatCurrency(
                                                            change
                                                        )}
                                                    </span>

                                                </div>

                                            </div>

                                        )}

                                        {/* ==================================================
                                            CARD
                                        =================================================== */}

                                        {paymentMethod === "card" && (

                                            <div className="mt-5">

                                                <div className="mb-4 bg-[#f5f8fb] border border-[#dfe5ec] rounded-md p-3">

                                                    <p className="text-[9px] font-semibold">
                                                        Test Card
                                                    </p>

                                                    <p className="text-[9px] text-[#687386] mt-1">
                                                        Card: 4111 1111 1111 1111
                                                    </p>

                                                    <p className="text-[9px] text-[#687386]">
                                                        Expiry: 12/30
                                                    </p>

                                                    <p className="text-[9px] text-[#687386]">
                                                        CVV: 123
                                                    </p>

                                                    <p className="text-[9px] text-[#687386]">
                                                        Name: MediStock Test Customer
                                                    </p>

                                                </div>

                                                <div className="grid grid-cols-2 gap-4">

                                                    <div className="col-span-2">

                                                        <label className="block text-[10px] font-medium mb-1">
                                                            Card Number
                                                        </label>

                                                        <input
                                                            type="text"
                                                            value={cardNumber}
                                                            onChange={(e) =>
                                                                setCardNumber(
                                                                    formatCardNumber(
                                                                        e.target.value
                                                                    )
                                                                )
                                                            }
                                                            placeholder="4111 1111 1111 1111"
                                                            className="w-full border border-[#ccd4de] rounded-md px-3 py-2 text-[11px]"
                                                        />

                                                    </div>

                                                    <div>

                                                        <label className="block text-[10px] font-medium mb-1">
                                                            Expiry
                                                        </label>

                                                        <input
                                                            type="text"
                                                            value={expiry}
                                                            onChange={(e) =>
                                                                setExpiry(
                                                                    formatExpiry(
                                                                        e.target.value
                                                                    )
                                                                )
                                                            }
                                                            placeholder="MM/YY"
                                                            className="w-full border border-[#ccd4de] rounded-md px-3 py-2 text-[11px]"
                                                        />

                                                    </div>

                                                    <div>

                                                        <label className="block text-[10px] font-medium mb-1">
                                                            CVV
                                                        </label>

                                                        <input
                                                            type="password"
                                                            value={cvv}
                                                            maxLength={4}
                                                            onChange={(e) =>
                                                                setCvv(
                                                                    e.target.value
                                                                        .replace(
                                                                            /\D/g,
                                                                            ""
                                                                        )
                                                                        .slice(
                                                                            0,
                                                                            4
                                                                        )
                                                                )
                                                            }
                                                            placeholder="123"
                                                            className="w-full border border-[#ccd4de] rounded-md px-3 py-2 text-[11px]"
                                                        />

                                                    </div>

                                                    <div className="col-span-2">

                                                        <label className="block text-[10px] font-medium mb-1">
                                                            Cardholder Name
                                                        </label>

                                                        <input
                                                            type="text"
                                                            value={cardholderName}
                                                            onChange={(e) =>
                                                                setCardholderName(
                                                                    e.target.value
                                                                )
                                                            }
                                                            placeholder="MediStock Test Customer"
                                                            className="w-full border border-[#ccd4de] rounded-md px-3 py-2 text-[11px]"
                                                        />

                                                    </div>

                                                </div>

                                            </div>

                                        )}

                                    </>
                                )}

                            </div>

                        </div>

                    </div>

                    {/* ==================================================
                        SUMMARY
                    =================================================== */}

                    <div>

                        <div className="bg-white border border-[#dfe5ec] rounded-lg">

                            <div className="px-5 py-4 border-b border-[#e5e9ef]">

                                <h2 className="text-[12px] font-semibold">
                                    Order Summary
                                </h2>

                            </div>

                            <div className="p-5">

                                {hydratedItems.map(
                                    (item, index) => {

                                        const prescriptionCode =
                                            getPrescriptionCode(
                                                item
                                            );

                                        return (

                                            <div
                                                key={index}
                                                className="py-2 border-b border-[#edf0f4] last:border-b-0"
                                            >

                                                <div className="flex justify-between">

                                                    <div>

                                                        <p className="text-[10px] font-medium">
                                                            {getMedicineName(item)}
                                                        </p>

                                                        <p className="text-[9px] text-[#7a8494]">
                                                            Qty: {getQuantity(item)}
                                                        </p>

                                                        <p className="text-[9px] text-[#7a8494]">
                                                            Unit Price:{" "}
                                                            {formatCurrency(
                                                                getMedicinePrice(
                                                                    item
                                                                )
                                                            )}
                                                        </p>

                                                    </div>

                                                    <p className="text-[10px] font-medium">
                                                        {formatCurrency(
                                                            getMedicinePrice(
                                                                item
                                                            ) *
                                                            getQuantity(
                                                                item
                                                            )
                                                        )}
                                                    </p>

                                                </div>

                                                {isPrescriptionRequired(
                                                    item
                                                ) && (

                                                    <div className="mt-1">

                                                        {prescriptionCode ? (

                                                            <p className="text-[8px] text-green-700">
                                                                ✓ Prescription code verified
                                                            </p>

                                                        ) : (

                                                            <p className="text-[8px] text-red-600">
                                                                ⚠ Prescription code required
                                                            </p>

                                                        )}

                                                    </div>
                                                )}

                                            </div>
                                        );
                                    }
                                )}

                                <div className="border-t border-[#e5e9ef] mt-3 pt-3">

                                    <div className="flex justify-between py-1">

                                        <span className="text-[10px]">
                                            Total
                                        </span>

                                        <span className="text-[10px] font-semibold">
                                            {medicineLoading
                                                ? "Loading..."
                                                : formatCurrency(
                                                    total
                                                )}
                                        </span>

                                    </div>

                                    <div className="flex justify-between py-1 text-green-700">

                                        <span className="text-[10px]">
                                            Wallet
                                        </span>

                                        <span className="text-[10px] font-semibold">
                                            {medicineLoading
                                                ? "Loading..."
                                                : `-${formatCurrency(
                                                    walletApplied
                                                )}`}
                                        </span>

                                    </div>

                                    <div className="border-t border-[#e5e9ef] mt-2 pt-2 flex justify-between">

                                        <span className="text-[11px] font-semibold">
                                            Amount Due
                                        </span>

                                        <span className="text-[13px] font-bold text-[#00549a]">
                                            {medicineLoading
                                                ? "Loading..."
                                                : formatCurrency(
                                                    amountDue
                                                )}
                                        </span>

                                    </div>

                                </div>

                                <button
                                    type="button"
                                    onClick={
                                        completePurchase
                                    }
                                    disabled={
                                        processing ||
                                        walletLoading ||
                                        medicineLoading ||
                                        Boolean(
                                            medicineLoadError
                                        ) ||
                                        !prescriptionValidation.valid
                                    }
                                    className="w-full mt-5 py-2.5 bg-[#00549a] text-white rounded-md text-[11px] font-semibold disabled:opacity-60"
                                >

                                    {processing
                                        ? "Processing Payment..."
                                        : medicineLoading
                                            ? "Loading Prices..."
                                            : amountDue <= 0
                                                ? "Pay Using Wallet"
                                                : "Complete Purchase"}

                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            "/customer/dashboard"
                                        )
                                    }
                                    disabled={
                                        processing
                                    }
                                    className="w-full mt-2 py-2.5 bg-white border border-[#ccd4de] rounded-md text-[10px]"
                                >
                                    Back to Store
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default Payment;