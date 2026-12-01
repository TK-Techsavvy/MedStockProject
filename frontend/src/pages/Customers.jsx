import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    useLocation,
    useNavigate
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../utils/api";

const API_BASE = API_BASE_URL;

const Customers = () => {

    const { user, token, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const authToken =
        token ||
        localStorage.getItem("token") ||
        "";

    const customerId = Number(
        user?.user_id ||
        user?.userId ||
        user?.id ||
        localStorage.getItem("user_id") ||
        0
    );

    const isPurchasesPage =
        location.pathname === "/customer/purchases";

    const [medicines, setMedicines] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [cart, setCart] = useState([]);

    const [loading, setLoading] = useState(false);
    const [purchasesLoading, setPurchasesLoading] = useState(false);
    const [walletLoading, setWalletLoading] = useState(false);

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");

    // Customer medicine-store pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const [wallet, setWallet] = useState({
        balance: 0,
        currency: "ZAR",
        history: []
    });

    const [showCart, setShowCart] = useState(false);
    const [showWallet, setShowWallet] = useState(false);

    const [prescriptionMedicine, setPrescriptionMedicine] = useState(null);
    const [prescriptionCode, setPrescriptionCode] = useState("");
    const [prescriptionVerifying, setPrescriptionVerifying] = useState(false);
    const [prescriptionMessage, setPrescriptionMessage] = useState("");

    const [receipt, setReceipt] = useState(null);
    const [receiptLoading, setReceiptLoading] = useState(false);

    const [returnPurchase, setReturnPurchase] = useState(null);
    const [returnType, setReturnType] = useState("Damaged");
    const [returnReason, setReturnReason] = useState("");
    const [returnItems, setReturnItems] = useState([]);
    const [returnSubmitting, setReturnSubmitting] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");


    const getHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`
    });


    const formatMoney = (value) => {
        return `R ${Number(value || 0).toLocaleString("en-ZA", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };


    const formatDate = (value) => {
        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleDateString("en-ZA", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };


    const formatDateTime = (value) => {
        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleString("en-ZA", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };


    const getMedicineQuantity = (medicine) => {
        return Number(
            medicine.current_quantity ??
            medicine.quantity ??
            medicine.stock_quantity ??
            0
        );
    };


    const fetchMedicines = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_BASE}/customer/medicines`,
                {
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Failed to load medicines."
                );
            }

            setMedicines(
                Array.isArray(data)
                    ? data
                    : data.medicines || data.data || []
            );

        } catch (requestError) {
            console.error("Customer medicines error:", requestError);
            setError(requestError.message);
        } finally {
            setLoading(false);
        }
    };


    const fetchPurchases = async () => {
        if (!customerId) {
            return;
        }

        setPurchasesLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_BASE}/customer/purchases/${customerId}`,
                {
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Failed to load purchases."
                );
            }

            setPurchases(
                Array.isArray(data)
                    ? data
                    : data.purchases || data.data || []
            );

        } catch (requestError) {
            console.error("Customer purchases error:", requestError);
            setError(requestError.message);
        } finally {
            setPurchasesLoading(false);
        }
    };


    const fetchWallet = async () => {
        setWalletLoading(true);

        try {
            const response = await fetch(
                `${API_BASE}/customer/wallet`,
                {
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Failed to load wallet."
                );
            }

            setWallet({
                ...(data.wallet || {}),
                balance: Number(data.wallet?.balance || 0),
                history: data.history || data.wallet?.transactions || []
            });

        } catch (requestError) {
            console.error("Customer wallet error:", requestError);
            setError(requestError.message);
        } finally {
            setWalletLoading(false);
        }
    };


    useEffect(() => {
        if (!authToken || !customerId) {
            return;
        }

        fetchMedicines();
        fetchWallet();

        if (isPurchasesPage) {
            fetchPurchases();
        }
    }, [authToken, customerId, isPurchasesPage]);


    useEffect(() => {
        const savedCart = localStorage.getItem("medistock_customer_cart");

        if (!savedCart) {
            return;
        }

        try {
            const parsed = JSON.parse(savedCart);

            if (Array.isArray(parsed)) {
                setCart(parsed);
            }
        } catch (cartError) {
            console.warn("Unable to restore customer cart:", cartError);
        }
    }, []);


    useEffect(() => {
        localStorage.setItem(
            "medistock_customer_cart",
            JSON.stringify(cart)
        );
    }, [cart]);


    const categories = useMemo(() => {
        return [
            ...new Set(
                medicines
                    .map(medicine => medicine.category_name)
                    .filter(Boolean)
            )
        ].sort();
    }, [medicines]);


    const filteredMedicines = useMemo(() => {
        const value = search.trim().toLowerCase();

        return medicines.filter(medicine => {
            const matchesSearch = !value || [
                medicine.medicine_name,
                medicine.generic_name,
                medicine.brand_name,
                medicine.strength,
                medicine.dosage_form,
                medicine.sku,
                medicine.barcode
            ]
                .filter(Boolean)
                .some(item =>
                    String(item).toLowerCase().includes(value)
                );

            const matchesCategory =
                !categoryFilter ||
                medicine.category_name === categoryFilter;

            return matchesSearch && matchesCategory;
        });
    }, [medicines, search, categoryFilter]);


    // ============================================================
    // CUSTOMER MEDICINE STORE PAGINATION
    // ============================================================

    const totalPages = Math.max(
        1,
        Math.ceil(
            filteredMedicines.length /
            itemsPerPage
        )
    );


    const paginatedMedicines = useMemo(() => {
        const startIndex =
            (currentPage - 1) *
            itemsPerPage;

        return filteredMedicines.slice(
            startIndex,
            startIndex + itemsPerPage
        );
    }, [
        filteredMedicines,
        currentPage
    ]);


    const paginationStart =
        filteredMedicines.length === 0
            ? 0
            : ((currentPage - 1) * itemsPerPage) + 1;


    const paginationEnd =
        Math.min(
            currentPage * itemsPerPage,
            filteredMedicines.length
        );


    // Reset to the first page whenever the customer
    // changes the search or category filter.
    useEffect(() => {
        setCurrentPage(1);
    }, [search, categoryFilter]);


    // Keep the current page valid when medicines are
    // filtered or stock data changes.
    useEffect(() => {
        setCurrentPage(page =>
            Math.min(
                Math.max(1, page),
                totalPages
            )
        );
    }, [totalPages]);


    const cartTotal = useMemo(() => {
        return cart.reduce(
            (sum, item) =>
                sum +
                Number(item.unit_price || 0) *
                Number(item.quantity || 0),
            0
        );
    }, [cart]);


    const cartQuantity = useMemo(() => {
        return cart.reduce(
            (sum, item) => sum + Number(item.quantity || 0),
            0
        );
    }, [cart]);


    const addToCart = (medicine, code = null) => {
        const available = getMedicineQuantity(medicine);

        if (available <= 0) {
            setError(`${medicine.medicine_name} is out of stock.`);
            return;
        }

        setError("");
        setMessage("");

        setCart(current => {
            const existing = current.find(
                item =>
                    Number(item.medicine_id) ===
                    Number(medicine.medicine_id)
            );

            if (existing) {
                return current.map(item => {
                    if (
                        Number(item.medicine_id) !==
                        Number(medicine.medicine_id)
                    ) {
                        return item;
                    }

                    const nextQuantity = Math.min(
                        Number(item.quantity || 0) + 1,
                        available
                    );

                    return {
                        ...item,
                        quantity: nextQuantity,
                        prescription_code:
                            code ||
                            item.prescription_code ||
                            null
                    };
                });
            }

            return [
                ...current,
                {
                    ...medicine,
                    medicine_id: Number(medicine.medicine_id),
                    quantity: 1,
                    prescription_code: code || null
                }
            ];
        });

        setMessage(
            `${medicine.medicine_name} was added to your cart.`
        );
    };


    const openPrescriptionModal = (medicine) => {
        setPrescriptionMedicine(medicine);
        setPrescriptionCode("");
        setPrescriptionMessage("");
        setError("");
    };


    const closePrescriptionModal = () => {
        if (prescriptionVerifying) {
            return;
        }

        setPrescriptionMedicine(null);
        setPrescriptionCode("");
        setPrescriptionMessage("");
    };


    const verifyPrescriptionCode = async () => {
        if (!prescriptionMedicine) {
            return;
        }

        const code = prescriptionCode.trim().toUpperCase();

        if (!code) {
            setPrescriptionMessage("Enter the prescription code.");
            return;
        }

        setPrescriptionVerifying(true);
        setPrescriptionMessage("");
        setError("");

        try {
            const response = await fetch(
                `${API_BASE}/customer/prescriptions/verify`,
                {
                    method: "POST",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        medicine_id: prescriptionMedicine.medicine_id,
                        prescription_code: code
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Prescription code could not be verified."
                );
            }

            addToCart(
                prescriptionMedicine,
                data.prescription?.prescription_code || code
            );

            closePrescriptionModal();

        } catch (requestError) {
            console.error("Prescription verification error:", requestError);
            setPrescriptionMessage(requestError.message);
        } finally {
            setPrescriptionVerifying(false);
        }
    };


    const updateCartQuantity = (medicineId, quantity) => {
        const nextQuantity = Number(quantity);

        if (!Number.isInteger(nextQuantity) || nextQuantity < 1) {
            removeFromCart(medicineId);
            return;
        }

        setCart(current =>
            current.map(item => {
                if (Number(item.medicine_id) !== Number(medicineId)) {
                    return item;
                }

                const maxQuantity = getMedicineQuantity(item);

                return {
                    ...item,
                    quantity: Math.min(nextQuantity, maxQuantity)
                };
            })
        );
    };


    const removeFromCart = (medicineId) => {
        setCart(current =>
            current.filter(
                item =>
                    Number(item.medicine_id) !== Number(medicineId)
            )
        );
    };


    const checkout = () => {
        if (!cart.length) {
            setError("Your cart is empty.");
            return;
        }

        const paymentItems = cart.map(item => ({
            medicine_id: item.medicine_id,
            quantity: item.quantity,
            prescription_code: item.prescription_code ?? null
        }));

        navigate(
            "/customer/payment",
            {
                state: {
                    customerId,
                    items: paymentItems
                }
            }
        );
    };


    const loadReceipt = async (transactionId) => {
        setReceiptLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_BASE}/customer/purchases/${transactionId}/receipt`,
                {
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Failed to load receipt."
                );
            }

            setReceipt(data.receipt || data.transaction || null);

        } catch (requestError) {
            console.error("Receipt error:", requestError);
            setError(requestError.message);
        } finally {
            setReceiptLoading(false);
        }
    };


    const emailReceipt = async (transactionId) => {
        setMessage("");
        setError("");

        try {
            const response = await fetch(
                `${API_BASE}/customer/purchases/${transactionId}/email-receipt`,
                {
                    method: "POST",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Receipt email could not be sent."
                );
            }

            setMessage(
                data.message ||
                "Receipt email request completed."
            );

        } catch (requestError) {
            console.error("Email receipt error:", requestError);
            setError(requestError.message);
        }
    };


    const openReturnModal = async (purchase) => {
        setError("");
        setMessage("");

        try {
            let purchaseReceipt = purchase;

            if (!purchase.items) {
                const response = await fetch(
                    `${API_BASE}/customer/purchases/${purchase.transaction_id}/receipt`,
                    {
                        headers: getHeaders()
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        data.error ||
                        "Unable to load purchase items."
                    );
                }

                purchaseReceipt = data.receipt || data.transaction;
            }

            const availableItems = (purchaseReceipt?.items || [])
                .filter(item => Number(item.returnable_quantity || 0) > 0)
                .map(item => ({
                    transaction_item_id: Number(item.transaction_item_id),
                    medicine_id: Number(item.medicine_id),
                    medicine_name: item.medicine_name,
                    batch_id: item.batch_id,
                    quantity: 1,
                    max_quantity: Number(item.returnable_quantity || 0),
                    unit_cost: Number(item.unit_cost || 0)
                }));

            if (!availableItems.length) {
                setError("There are no remaining items that can be returned from this purchase.");
                return;
            }

            setReturnPurchase(purchaseReceipt);
            setReturnItems(availableItems);
            setReturnType("Damaged");
            setReturnReason("");

        } catch (requestError) {
            console.error("Open return error:", requestError);
            setError(requestError.message);
        }
    };


    const updateReturnQuantity = (transactionItemId, quantity) => {
        setReturnItems(current =>
            current.map(item => {
                if (
                    Number(item.transaction_item_id) !==
                    Number(transactionItemId)
                ) {
                    return item;
                }

                const next = Number(quantity);

                return {
                    ...item,
                    quantity:
                        Number.isInteger(next) && next > 0
                            ? Math.min(next, item.max_quantity)
                            : 0
                };
            })
        );
    };


    const submitReturn = async () => {
        if (!returnPurchase) {
            return;
        }

        const selected = returnItems
            .filter(item => Number(item.quantity) > 0)
            .map(item => ({
                transaction_item_id: item.transaction_item_id,
                medicine_id: item.medicine_id,
                batch_id: item.batch_id,
                quantity: item.quantity
            }));

        if (!selected.length) {
            setError("Select at least one medicine to return.");
            return;
        }

        setReturnSubmitting(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `${API_BASE}/customer/purchases/${returnPurchase.transaction_id || returnPurchase.transactionId}/return`,
                {
                    method: "POST",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        return_type: returnType,
                        reason: returnReason,
                        items: selected
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Return could not be completed."
                );
            }

            setMessage(
                data.message ||
                "Return completed successfully."
            );

            setReturnPurchase(null);
            setReturnItems([]);
            setReturnReason("");

            await fetchPurchases();
            await fetchWallet();

        } catch (requestError) {
            console.error("Return error:", requestError);
            setError(requestError.message);
        } finally {
            setReturnSubmitting(false);
        }
    };


    const openWallet = async () => {
        setShowWallet(true);
        await fetchWallet();
    };


    const goStore = () => {
        navigate("/customer/Dashboard");
    };


    const goPurchases = () => {
        navigate("/customer/purchases");
    };


    const logoutCustomer = () => {
        localStorage.removeItem("medistock_customer_cart");

        if (typeof logout === "function") {
            logout();
        }

        if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("medistock:data-changed"));
        }

        navigate("/login");
    };


    return (
        <div className="min-h-screen bg-[#f7f9fc] text-[#17233c] dark:bg-[#10151d] dark:text-[#f4f7fb]">

            <header className="sticky top-0 z-30 border-b border-[#e2e7ee] bg-white/95 px-6 py-3 backdrop-blur dark:border-[#273142] dark:bg-[#151b24]/95">

                <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">

                    <div>
                        <div className="text-[16px] font-bold text-[#17233c] dark:text-white">
                            MediStock
                        </div>
                        <div className="text-[8px] text-[#7c8797] dark:text-[#a8b2c2]">
                            Customer Medicine Store
                        </div>
                    </div>

                    <nav className="flex items-center gap-1 rounded-[7px] border border-[#e1e6ed] bg-[#f8fafc] p-1 dark:border-[#2b3544] dark:bg-[#1a222d]">
                        <button
                            type="button"
                            onClick={goStore}
                            className={`rounded-[5px] px-4 py-2 text-[9px] font-semibold ${!isPurchasesPage ? "bg-white text-[#00549a] shadow-sm dark:bg-[#273241] dark:text-[#65aef0]" : "text-[#667085] dark:text-[#a8b2c2]"}`}
                        >
                            Medicine Store
                        </button>

                        <button
                            type="button"
                            onClick={goPurchases}
                            className={`rounded-[5px] px-4 py-2 text-[9px] font-semibold ${isPurchasesPage ? "bg-white text-[#00549a] shadow-sm dark:bg-[#273241] dark:text-[#65aef0]" : "text-[#667085] dark:text-[#a8b2c2]"}`}
                        >
                            My Purchases
                        </button>
                    </nav>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={openWallet}
                            className="rounded-[6px] border border-[#dbe2ea] bg-white px-3 py-2 text-[9px] font-semibold text-[#344054] hover:bg-[#f7f9fc] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d7deea]"
                        >
                            Wallet {formatMoney(wallet.balance)}
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowCart(true)}
                            className="relative rounded-[6px] bg-[#00549a] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#00447e]"
                        >
                            Cart
                            {cartQuantity > 0 && (
                                <span className="ml-1 rounded-full bg-white px-1.5 py-0.5 text-[7px] text-[#00549a]">
                                    {cartQuantity}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={logoutCustomer}
                            className="rounded-[6px] border border-[#dbe2ea] bg-white px-3 py-2 text-[9px] font-semibold text-[#667085] hover:bg-[#f7f9fc] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#c0c8d5]"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </header>


            <main className="mx-auto max-w-[1400px] px-6 py-6">

                <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                        <h1 className="text-[20px] font-bold text-[#17233c] dark:text-white">
                            {isPurchasesPage ? "My Purchases" : "Medicine Store"}
                        </h1>
                        <p className="mt-1 text-[9px] text-[#7b8798] dark:text-[#9ba7b8]">
                            {isPurchasesPage
                                ? "View your purchase history, receipts, and returns."
                                : "Browse available medicine and add items to your cart."}
                        </p>
                    </div>

                    {!isPurchasesPage && (
                        <div className="text-right">
                            <div className="text-[8px] text-[#8b95a5] dark:text-[#9aa6b6]">
                                Available wallet credit
                            </div>
                            <div className="text-[14px] font-bold text-[#00549a] dark:text-[#65aef0]">
                                {formatMoney(wallet.balance)}
                            </div>
                        </div>
                    )}
                </div>

                {message && (
                    <div className="mb-4 rounded-[6px] border border-[#b7e4d1] bg-[#effbf5] px-3 py-2 text-[9px] text-[#147a50] dark:border-[#28553f] dark:bg-[#14271f] dark:text-[#79d6aa]">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-4 rounded-[6px] border border-[#f0c5c1] bg-[#fff6f5] px-3 py-2 text-[9px] text-[#c4322b] dark:border-[#5b3330] dark:bg-[#2a1716] dark:text-[#ff9c95]">
                        {error}
                    </div>
                )}


                {!isPurchasesPage ? (
                    <>
                        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px]">
                            <div className="flex h-[36px] items-center rounded-[6px] border border-[#dbe2ea] bg-white px-3 dark:border-[#303b4b] dark:bg-[#171e28]">
                                <span className="mr-2 text-[10px] text-[#8a95a5]">⌕</span>
                                <input
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                    placeholder="Search medicine, generic name, brand, SKU or barcode..."
                                    className="w-full bg-transparent text-[10px] text-[#344054] outline-none placeholder:text-[#a0a9b7] dark:text-[#e5eaf1] dark:placeholder:text-[#778396]"
                                />
                            </div>

                            <select
                                value={categoryFilter}
                                onChange={event => setCategoryFilter(event.target.value)}
                                className="h-[36px] rounded-[6px] border border-[#dbe2ea] bg-white px-3 text-[9px] text-[#344054] outline-none dark:border-[#303b4b] dark:bg-[#171e28] dark:text-[#e5eaf1]"
                            >
                                <option value="">All categories</option>
                                {categories.map(category => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {loading ? (
                            <div className="rounded-[8px] border border-[#e0e5ec] bg-white py-16 text-center text-[10px] text-[#7b8798] dark:border-[#2d3745] dark:bg-[#171e28] dark:text-[#9aa6b6]">
                                Loading medicines...
                            </div>
                        ) : filteredMedicines.length === 0 ? (
                            <div className="rounded-[8px] border border-[#e0e5ec] bg-white py-16 text-center text-[10px] text-[#7b8798] dark:border-[#2d3745] dark:bg-[#171e28] dark:text-[#9aa6b6]">
                                No medicines found.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {paginatedMedicines.map(medicine => {
                                    const quantity = getMedicineQuantity(medicine);
                                    const prescriptionRequired = Boolean(
                                        medicine.requires_prescription ??
                                        medicine.prescription_required ??
                                        medicine.prescription_code_required
                                    );

                                    return (
                                        <article
                                            key={medicine.medicine_id}
                                            className="overflow-hidden rounded-[8px] border border-[#e0e5ec] bg-white dark:border-[#2d3745] dark:bg-[#171e28]"
                                        >
                                            <div className="flex h-[135px] items-center justify-center bg-[#f7f9fc] dark:bg-[#1d2631]">
                                                {medicine.medicine_image ? (
                                                    <img
                                                        src={medicine.medicine_image}
                                                        alt={medicine.medicine_name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="text-[30px] text-[#aeb7c4]">✚</div>
                                                )}
                                            </div>

                                            <div className="p-3">
                                                <div className="mb-1 flex items-start justify-between gap-2">
                                                    <h2 className="text-[11px] font-semibold text-[#17233c] dark:text-white">
                                                        {medicine.medicine_name}
                                                    </h2>

                                                    {prescriptionRequired && (
                                                        <span className="shrink-0 rounded-full bg-[#fff0e6] px-2 py-1 text-[7px] font-semibold text-[#b54708] dark:bg-[#3a2618] dark:text-[#ffb77c]">
                                                            Prescription
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="min-h-[24px] text-[8px] text-[#7b8798] dark:text-[#9ba7b8]">
                                                    {[
                                                        medicine.generic_name,
                                                        medicine.strength,
                                                        medicine.dosage_form
                                                    ].filter(Boolean).join(" • ") || "Medicine"}
                                                </p>

                                                <div className="mt-3 flex items-end justify-between">
                                                    <div>
                                                        <div className="text-[13px] font-bold text-[#00549a] dark:text-[#65aef0]">
                                                            {formatMoney(medicine.unit_price)}
                                                        </div>
                                                        <div className={`mt-1 text-[7px] font-semibold ${quantity <= 50 ? "text-[#d92d20]" : quantity <= 100 ? "text-[#a16c00]" : "text-[#188b61]"}`}>
                                                            {quantity} unit{quantity === 1 ? "" : "s"} available
                                                        </div>
                                                    </div>

                                                    {prescriptionRequired ? (
                                                        <button
                                                            type="button"
                                                            disabled={quantity <= 0}
                                                            onClick={() => openPrescriptionModal(medicine)}
                                                            className="rounded-[5px] bg-[#00549a] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            Prescription Required
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={quantity <= 0}
                                                            onClick={() => addToCart(medicine)}
                                                            className="rounded-[5px] bg-[#00549a] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            Add to Cart
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}

                        {filteredMedicines.length > 0 && (
                            <div className="mt-5 flex flex-col gap-3 rounded-[8px] border border-[#e0e5ec] bg-white px-4 py-3 dark:border-[#2d3745] dark:bg-[#171e28] sm:flex-row sm:items-center sm:justify-between">
                                <div className="text-[8px] text-[#7b8798] dark:text-[#9aa6b6]">
                                    Showing{" "}
                                    <span className="font-semibold text-[#344054] dark:text-[#dbe2ec]">
                                        {paginationStart}-{paginationEnd}
                                    </span>{" "}
                                    of{" "}
                                    <span className="font-semibold text-[#344054] dark:text-[#dbe2ec]">
                                        {filteredMedicines.length}
                                    </span>{" "}
                                    medicines
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={currentPage === 1}
                                        onClick={() =>
                                            setCurrentPage(page =>
                                                Math.max(1, page - 1)
                                            )
                                        }
                                        className="rounded-[5px] border border-[#d6dee8] bg-white px-3 py-2 text-[8px] font-semibold text-[#475467] hover:bg-[#f7f9fc] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                    >
                                        Previous
                                    </button>

                                    <div className="flex max-w-[240px] items-center gap-1 overflow-x-auto">
                                        {Array.from(
                                            { length: totalPages },
                                            (_, index) => index + 1
                                        ).map(page => (
                                            <button
                                                key={page}
                                                type="button"
                                                onClick={() =>
                                                    setCurrentPage(page)
                                                }
                                                className={`min-w-[30px] rounded-[5px] px-2 py-2 text-[8px] font-semibold ${
                                                    currentPage === page
                                                        ? "bg-[#00549a] text-white"
                                                        : "border border-[#d6dee8] bg-white text-[#475467] hover:bg-[#f7f9fc] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                                }`}
                                            >
                                                {page}
                                            </button>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        disabled={currentPage === totalPages}
                                        onClick={() =>
                                            setCurrentPage(page =>
                                                Math.min(
                                                    totalPages,
                                                    page + 1
                                                )
                                            )
                                        }
                                        className="rounded-[5px] border border-[#d6dee8] bg-white px-3 py-2 text-[8px] font-semibold text-[#475467] hover:bg-[#f7f9fc] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <section className="rounded-[8px] border border-[#e0e5ec] bg-white dark:border-[#2d3745] dark:bg-[#171e28]">
                        <div className="border-b border-[#e5e9ef] px-4 py-3 dark:border-[#2d3745]">
                            <div className="text-[11px] font-semibold text-[#263348] dark:text-white">
                                Purchase History
                            </div>
                        </div>

                        {purchasesLoading ? (
                            <div className="py-16 text-center text-[10px] text-[#7b8798] dark:text-[#9aa6b6]">
                                Loading your purchases...
                            </div>
                        ) : purchases.length === 0 ? (
                            <div className="py-16 text-center text-[10px] text-[#7b8798] dark:text-[#9aa6b6]">
                                You have not made any purchases yet.
                            </div>
                        ) : (
                            <div className="divide-y divide-[#edf0f4] dark:divide-[#2b3542]">
                                {purchases.map(purchase => (
                                    <div
                                        key={purchase.transaction_id}
                                        className="px-4 py-4"
                                    >
                                        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                                            <div>
                                                <div className="text-[10px] font-semibold text-[#17233c] dark:text-white">
                                                    {purchase.transaction_number}
                                                </div>
                                                <div className="mt-1 text-[8px] text-[#7b8798] dark:text-[#9ba7b8]">
                                                    {formatDateTime(purchase.transaction_date)}
                                                </div>
                                                <div className="mt-2 text-[8px] text-[#4d596c] dark:text-[#c1cad6]">
                                                    {purchase.medicines || "No medicine information"}
                                                </div>
                                            </div>

                                            <div className="text-left md:text-right">
                                                <div className="text-[12px] font-bold text-[#17233c] dark:text-white">
                                                    {formatMoney(purchase.total_amount)}
                                                </div>
                                                <div className="mt-1 text-[7px] text-[#7b8798] dark:text-[#9ba7b8]">
                                                    {purchase.total_quantity || 0} item(s) • {purchase.payment_method || "Cash"}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => loadReceipt(purchase.transaction_id)}
                                                className="rounded-[5px] border border-[#d6dee8] bg-white px-3 py-2 text-[8px] font-semibold text-[#344054] hover:bg-[#f7f9fc] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                            >
                                                Receipt
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => emailReceipt(purchase.transaction_id)}
                                                className="rounded-[5px] border border-[#d6dee8] bg-white px-3 py-2 text-[8px] font-semibold text-[#344054] hover:bg-[#f7f9fc] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                            >
                                                Email Receipt
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => openReturnModal(purchase)}
                                                className="rounded-[5px] bg-[#00549a] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#00447e]"
                                            >
                                                Return Damaged / Expired
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}
            </main>


            {showCart && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
                    <aside className="h-full w-full max-w-[420px] overflow-y-auto border-l border-[#dfe5ec] bg-white p-5 shadow-2xl dark:border-[#303a49] dark:bg-[#151b24]">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-[14px] font-bold text-[#17233c] dark:text-white">
                                    Your Cart
                                </h2>
                                <p className="text-[8px] text-[#7b8798] dark:text-[#9aa6b6]">
                                    {cartQuantity} item(s)
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCart(false)}
                                className="text-[18px] text-[#7b8798] dark:text-[#a9b4c3]"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mt-5 space-y-3">
                            {cart.length === 0 ? (
                                <div className="rounded-[6px] border border-dashed border-[#d8dfe8] py-12 text-center text-[9px] text-[#7b8798] dark:border-[#344052] dark:text-[#9aa6b6]">
                                    Your cart is empty.
                                </div>
                            ) : (
                                cart.map(item => (
                                    <div
                                        key={item.medicine_id}
                                        className="rounded-[7px] border border-[#e1e6ed] p-3 dark:border-[#303a49]"
                                    >
                                        <div className="flex justify-between gap-3">
                                            <div>
                                                <div className="text-[10px] font-semibold text-[#17233c] dark:text-white">
                                                    {item.medicine_name}
                                                </div>
                                                {item.prescription_code && (
                                                    <div className="mt-1 text-[7px] text-[#188b61]">
                                                        Prescription code verified
                                                    </div>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(item.medicine_id)}
                                                className="text-[8px] font-semibold text-[#d92d20]"
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between">
                                            <div className="text-[10px] font-bold text-[#00549a] dark:text-[#65aef0]">
                                                {formatMoney(Number(item.unit_price) * Number(item.quantity))}
                                            </div>

                                            <div className="flex items-center rounded-[5px] border border-[#d8dfe8] dark:border-[#344052]">
                                                <button
                                                    type="button"
                                                    onClick={() => updateCartQuantity(item.medicine_id, Number(item.quantity) - 1)}
                                                    className="px-2 py-1 text-[10px] text-[#667085] dark:text-[#c0c8d5]"
                                                >
                                                    −
                                                </button>
                                                <span className="min-w-[24px] text-center text-[9px] text-[#344054] dark:text-[#e4e9f0]">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateCartQuantity(item.medicine_id, Number(item.quantity) + 1)}
                                                    className="px-2 py-1 text-[10px] text-[#667085] dark:text-[#c0c8d5]"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="mt-6 border-t border-[#e4e8ee] pt-4 dark:border-[#303a49]">
                            <div className="flex justify-between text-[11px] font-bold text-[#17233c] dark:text-white">
                                <span>Total</span>
                                <span>{formatMoney(cartTotal)}</span>
                            </div>

                            <button
                                type="button"
                                disabled={!cart.length}
                                onClick={checkout}
                                className="mt-3 w-full rounded-[6px] bg-[#00549a] py-3 text-[9px] font-semibold text-white hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Proceed to Payment
                            </button>
                        </div>
                    </aside>
                </div>
            )}


            {showWallet && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4">
                    <div className="max-h-[85vh] w-full max-w-[620px] overflow-y-auto rounded-[8px] border border-[#dfe5ec] bg-white p-5 shadow-2xl dark:border-[#303a49] dark:bg-[#151b24]">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-[14px] font-bold text-[#17233c] dark:text-white">
                                    Customer Wallet
                                </h2>
                                <p className="mt-1 text-[8px] text-[#7b8798] dark:text-[#9aa6b6]">
                                    Refunds from damaged or expired returns are credited here.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowWallet(false)}
                                className="text-[18px] text-[#7b8798] dark:text-[#a9b4c3]"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mt-5 rounded-[7px] bg-[#f2f7fb] p-4 dark:bg-[#1d2733]">
                            <div className="text-[8px] text-[#7b8798] dark:text-[#9aa6b6]">
                                Current Balance
                            </div>
                            <div className="mt-1 text-[22px] font-bold text-[#00549a] dark:text-[#65aef0]">
                                {walletLoading ? "Loading..." : formatMoney(wallet.balance)}
                            </div>
                        </div>

                        <div className="mt-5">
                            <div className="mb-2 text-[10px] font-semibold text-[#263348] dark:text-white">
                                Wallet History
                            </div>

                            {wallet.history?.length ? (
                                <div className="space-y-2">
                                    {wallet.history.map((item, index) => (
                                        <div
                                            key={item.wallet_transaction_id || index}
                                            className="flex items-center justify-between rounded-[6px] border border-[#e4e8ee] px-3 py-2 dark:border-[#303a49]"
                                        >
                                            <div>
                                                <div className="text-[8px] font-semibold text-[#344054] dark:text-[#dbe2ec]">
                                                    {item.description || item.transaction_type || "Wallet transaction"}
                                                </div>
                                                <div className="mt-1 text-[7px] text-[#8a94a3] dark:text-[#8f9bab]">
                                                    {formatDateTime(item.created_at)}
                                                </div>
                                            </div>
                                            <div className={`text-[9px] font-bold ${String(item.transaction_type || "").toLowerCase().includes("credit") ? "text-[#188b61]" : "text-[#d92d20]"}`}>
                                                {String(item.transaction_type || "").toLowerCase().includes("credit") ? "+" : "-"}
                                                {formatMoney(Math.abs(Number(item.amount || 0)))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-[6px] border border-dashed border-[#d8dfe8] py-8 text-center text-[8px] text-[#7b8798] dark:border-[#344052] dark:text-[#9aa6b6]">
                                    No wallet transactions yet.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}


            {prescriptionMedicine && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
                    <div className="w-full max-w-[420px] rounded-[8px] border border-[#dfe5ec] bg-white p-5 shadow-2xl dark:border-[#303a49] dark:bg-[#151b24]">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-[14px] font-bold text-[#17233c] dark:text-white">
                                    Prescription Required
                                </h2>
                                <p className="mt-1 text-[8px] text-[#7b8798] dark:text-[#9aa6b6]">
                                    Enter the prescription code for {prescriptionMedicine.medicine_name}.
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={prescriptionVerifying}
                                onClick={closePrescriptionModal}
                                className="text-[18px] text-[#7b8798] dark:text-[#a9b4c3]"
                            >
                                ×
                            </button>
                        </div>

                        <label className="mt-5 block text-[8px] font-semibold text-[#344054] dark:text-[#dbe2ec]">
                            Prescription Code
                        </label>
                        <input
                            value={prescriptionCode}
                            onChange={event => setPrescriptionCode(event.target.value.toUpperCase())}
                            onKeyDown={event => {
                                if (event.key === "Enter") {
                                    verifyPrescriptionCode();
                                }
                            }}
                            placeholder="RX-0012-A81F2C44"
                            maxLength={40}
                            autoFocus
                            className="mt-1 h-[38px] w-full rounded-[6px] border border-[#d6dee8] bg-white px-3 text-[11px] font-semibold tracking-[0.4px] text-[#17233c] outline-none focus:border-[#00549a] dark:border-[#344052] dark:bg-[#1b232e] dark:text-white"
                        />

                        {prescriptionMessage && (
                            <div className="mt-3 rounded-[5px] bg-[#fff6f5] px-3 py-2 text-[8px] text-[#c4322b] dark:bg-[#2a1716] dark:text-[#ff9c95]">
                                {prescriptionMessage}
                            </div>
                        )}

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={prescriptionVerifying}
                                onClick={closePrescriptionModal}
                                className="rounded-[6px] border border-[#d6dee8] bg-white px-4 py-2.5 text-[9px] font-semibold text-[#475467] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={prescriptionVerifying || !prescriptionCode.trim()}
                                onClick={verifyPrescriptionCode}
                                className="rounded-[6px] bg-[#00549a] px-4 py-2.5 text-[9px] font-semibold text-white hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {prescriptionVerifying ? "Verifying..." : "Verify Code"}
                            </button>
                        </div>
                    </div>
                </div>
            )}


            {receipt && (
                <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/40 px-4 print:static print:bg-white">
                    <div className="max-h-[90vh] w-full max-w-[760px] overflow-y-auto rounded-[8px] border border-[#dfe5ec] bg-white p-6 shadow-2xl print:max-h-none print:max-w-none print:border-0 print:shadow-none dark:border-[#303a49] dark:bg-[#151b24]">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-[17px] font-bold text-[#17233c] dark:text-white print:text-black">
                                    MediStock Receipt
                                </h2>
                                <p className="mt-1 text-[8px] text-[#7b8798] dark:text-[#9aa6b6] print:text-gray-600">
                                    {receipt.receiptNumber || receipt.transaction_number}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReceipt(null)}
                                className="text-[18px] text-[#7b8798] dark:text-[#a9b4c3] print:hidden"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3 text-[8px] sm:grid-cols-4">
                            <div>
                                <div className="text-[#8a94a3]">Date</div>
                                <div className="mt-1 font-semibold text-[#344054] dark:text-[#dbe2ec] print:text-black">
                                    {formatDateTime(receipt.createdAt || receipt.transaction_date)}
                                </div>
                            </div>
                            <div>
                                <div className="text-[#8a94a3]">Payment</div>
                                <div className="mt-1 font-semibold text-[#344054] dark:text-[#dbe2ec] print:text-black">
                                    {receipt.paymentMethod || receipt.payment_method || "Cash"}
                                </div>
                            </div>
                            <div>
                                <div className="text-[#8a94a3]">Total</div>
                                <div className="mt-1 font-semibold text-[#344054] dark:text-[#dbe2ec] print:text-black">
                                    {formatMoney(receipt.total ?? receipt.total_amount)}
                                </div>
                            </div>
                            <div>
                                <div className="text-[#8a94a3]">Status</div>
                                <div className="mt-1 font-semibold text-[#188b61]">
                                    {receipt.transaction?.status || receipt.status || "Completed"}
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 overflow-hidden rounded-[6px] border border-[#e1e6ed] dark:border-[#303a49] print:border-black">
                            <table className="w-full border-collapse text-left text-[8px]">
                                <thead className="bg-[#f7f9fc] dark:bg-[#1d2631] print:bg-gray-100">
                                    <tr>
                                        <th className="px-3 py-2 font-semibold">Medicine</th>
                                        <th className="px-3 py-2 text-center font-semibold">Qty</th>
                                        <th className="px-3 py-2 text-right font-semibold">Unit Price</th>
                                        <th className="px-3 py-2 text-right font-semibold">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(receipt.items || []).map(item => (
                                        <tr key={item.transaction_item_id || `${item.medicine_id}-${item.batch_id}`} className="border-t border-[#edf0f4] dark:border-[#303a49] print:border-gray-300">
                                            <td className="px-3 py-2 text-[#344054] dark:text-[#dbe2ec] print:text-black">
                                                {item.medicine_name}
                                            </td>
                                            <td className="px-3 py-2 text-center text-[#344054] dark:text-[#dbe2ec] print:text-black">
                                                {item.quantity}
                                            </td>
                                            <td className="px-3 py-2 text-right text-[#344054] dark:text-[#dbe2ec] print:text-black">
                                                {formatMoney(item.unit_cost ?? item.unit_price)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-semibold text-[#17233c] dark:text-white print:text-black">
                                                {formatMoney(item.total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-5 ml-auto max-w-[260px] space-y-2 text-[9px]">
                            <div className="flex justify-between">
                                <span className="text-[#7b8798]">Wallet used</span>
                                <span className="font-semibold">{formatMoney(receipt.walletApplied)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[#7b8798]">External payment</span>
                                <span className="font-semibold">{formatMoney(receipt.amountDue)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[#7b8798]">Amount paid</span>
                                <span className="font-semibold">{formatMoney(receipt.amountPaid)}</span>
                            </div>
                            <div className="flex justify-between border-t border-[#e1e6ed] pt-2 text-[11px] dark:border-[#303a49] print:border-black">
                                <span className="font-bold">Change</span>
                                <span className="font-bold">{formatMoney(receipt.change)}</span>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-2 print:hidden">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="rounded-[6px] border border-[#d6dee8] bg-white px-4 py-2.5 text-[9px] font-semibold text-[#344054] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                            >
                                Print Receipt
                            </button>
                            <button
                                type="button"
                                onClick={() => setReceipt(null)}
                                className="rounded-[6px] bg-[#00549a] px-4 py-2.5 text-[9px] font-semibold text-white"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}


            {receiptLoading && (
                <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/25">
                    <div className="rounded-[7px] bg-white px-5 py-4 text-[9px] font-semibold text-[#344054] shadow-xl dark:bg-[#1b232e] dark:text-white">
                        Loading receipt...
                    </div>
                </div>
            )}


            {returnPurchase && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
                    <div className="max-h-[90vh] w-full max-w-[650px] overflow-y-auto rounded-[8px] border border-[#dfe5ec] bg-white p-5 shadow-2xl dark:border-[#303a49] dark:bg-[#151b24]">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-[14px] font-bold text-[#17233c] dark:text-white">
                                    Return Medicine
                                </h2>
                                <p className="mt-1 text-[8px] text-[#7b8798] dark:text-[#9aa6b6]">
                                    Refunds are credited to your MediStock wallet.
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={returnSubmitting}
                                onClick={() => setReturnPurchase(null)}
                                className="text-[18px] text-[#7b8798] dark:text-[#a9b4c3]"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-[8px] font-semibold text-[#344054] dark:text-[#dbe2ec]">
                                    Return Type
                                </label>
                                <select
                                    value={returnType}
                                    onChange={event => setReturnType(event.target.value)}
                                    className="h-[34px] w-full rounded-[5px] border border-[#d6dee8] bg-white px-3 text-[9px] text-[#344054] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                >
                                    <option value="Damaged">Damaged</option>
                                    <option value="Expired">Expired</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-[8px] font-semibold text-[#344054] dark:text-[#dbe2ec]">
                                    Reason
                                </label>
                                <input
                                    value={returnReason}
                                    onChange={event => setReturnReason(event.target.value)}
                                    placeholder="Optional reason"
                                    className="h-[34px] w-full rounded-[5px] border border-[#d6dee8] bg-white px-3 text-[9px] text-[#344054] outline-none dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                                />
                            </div>
                        </div>

                        <div className="mt-5 space-y-2">
                            {returnItems.map(item => (
                                <div
                                    key={item.transaction_item_id}
                                    className="flex items-center justify-between gap-3 rounded-[6px] border border-[#e1e6ed] p-3 dark:border-[#303a49]"
                                >
                                    <div>
                                        <div className="text-[9px] font-semibold text-[#344054] dark:text-[#dbe2ec]">
                                            {item.medicine_name}
                                        </div>
                                        <div className="mt-1 text-[7px] text-[#8a94a3]">
                                            Maximum return: {item.max_quantity}
                                        </div>
                                    </div>

                                    <input
                                        type="number"
                                        min="0"
                                        max={item.max_quantity}
                                        value={item.quantity}
                                        onChange={event => updateReturnQuantity(item.transaction_item_id, event.target.value)}
                                        className="h-[32px] w-[75px] rounded-[5px] border border-[#d6dee8] px-2 text-center text-[9px] outline-none dark:border-[#344052] dark:bg-[#1b232e] dark:text-white"
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={returnSubmitting}
                                onClick={() => setReturnPurchase(null)}
                                className="rounded-[6px] border border-[#d6dee8] bg-white px-4 py-2.5 text-[9px] font-semibold text-[#475467] dark:border-[#344052] dark:bg-[#1b232e] dark:text-[#d8e0eb]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={returnSubmitting}
                                onClick={submitReturn}
                                className="rounded-[6px] bg-[#00549a] px-4 py-2.5 text-[9px] font-semibold text-white disabled:opacity-40"
                            >
                                {returnSubmitting ? "Processing..." : "Submit Return"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Customers;