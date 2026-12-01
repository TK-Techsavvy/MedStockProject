import React, {
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    useLocation,
    useNavigate,
} from "react-router-dom";
import { apiFetch } from "../utils/api";

const Orders = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // =========================================================
    // DATA
    // =========================================================

    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [medicines, setMedicines] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showReturnForm, setShowReturnForm] =
        useState(false);
    const [returnType, setReturnType] =
        useState("Return");
    const [returnReason, setReturnReason] =
        useState("");
    const [returnItems, setReturnItems] =
        useState([]);

    // =========================================================
    // PANELS
    // =========================================================

    const [showForm, setShowForm] = useState(false);
    const [selectedOrder, setSelectedOrder] =
        useState(null);
    const [selectedOrderDetails, setSelectedOrderDetails] =
        useState(null);

    // =========================================================
    // FILTERS
    // =========================================================

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] =
        useState("");
    const [supplierFilter, setSupplierFilter] =
        useState("");

    // =========================================================
    // ORDER FORM
    // =========================================================

    const [form, setForm] = useState({
        supplier_id: "",
        ordered_by: "",
        order_number: "",
        order_date: "",
        expected_delivery: "",
        notes: "",
    });

    const [items, setItems] = useState([]);

    // =========================================================
    // PAGINATION
    // =========================================================

    const [currentPage, setCurrentPage] =
        useState(1);

    const itemsPerPage = 5;

    // =========================================================
    // GET LOGGED-IN USER
    // =========================================================

    const getLoggedInUserId = () => {
        try {
            const storedUser =
                localStorage.getItem("user");

            if (!storedUser) {
                return "";
            }

            const user = JSON.parse(storedUser);

            return (
                user.user_id ||
                user.id ||
                user.userId ||
                ""
            );
        } catch (error) {
            console.error(
                "Unable to read logged-in user:",
                error
            );

            return "";
        }
    };

    // =========================================================
    // FETCH ORDERS
    // =========================================================

    const fetchOrders = async () => {
        try {
            setLoading(true);

            const data =
                await apiFetch("/orders");

            setOrders(
                Array.isArray(data)
                    ? data
                    : Array.isArray(data?.orders)
                        ? data.orders
                        : []
            );
        } catch (error) {
            console.error(
                "Error fetching orders:",
                error
            );

            alert(
                error?.message ||
                "Unable to load orders. Please make sure the backend is running."
            );
        } finally {
            setLoading(false);
        }
    };

    // =========================================================
    // FETCH SUPPLIERS
    //
    // IMPORTANT:
    // Backend route is /api/suppliers
    // NOT /api/medicine/suppliers
    // =========================================================

    const fetchSuppliers = async () => {
        try {
            const data =
                await apiFetch("/suppliers");

            const supplierList =
                Array.isArray(data)
                    ? data
                    : Array.isArray(
                        data?.suppliers
                    )
                        ? data.suppliers
                        : [];

            console.log(
                "Suppliers loaded:",
                supplierList
            );

            setSuppliers(supplierList);
        } catch (error) {
            console.error(
                "Error fetching suppliers:",
                error
            );

            setSuppliers([]);
        }
    };

    // =========================================================
    // FETCH MEDICINES
    // =========================================================

    const fetchMedicines = async () => {
        try {
            const data =
                await apiFetch("/medicine");

            setMedicines(
                Array.isArray(data)
                    ? data
                    : Array.isArray(
                        data?.medicines
                    )
                        ? data.medicines
                        : []
            );
        } catch (error) {
            console.error(
                "Error fetching medicines:",
                error
            );

            setMedicines([]);
        }
    };

    // =========================================================
    // INITIAL LOAD
    // =========================================================

    useEffect(() => {
        fetchOrders();
        fetchSuppliers();
        fetchMedicines();
    }, []);

    // =========================================================
    // GENERATE ORDER NUMBER
    // =========================================================

    const generateOrderNumber = () => {
        const now = new Date();

        const year =
            now.getFullYear();

        const month = String(
            now.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            now.getDate()
        ).padStart(2, "0");

        const random =
            Math.floor(
                1000 +
                Math.random() * 9000
            );

        return `PO-${year}${month}${day}-${random}`;
    };

    // =========================================================
    // TODAY
    // =========================================================

    const getToday = () => {
        const date = new Date();

        const year =
            date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // =========================================================
    // RESET FORM
    // =========================================================

    const resetForm = () => {
        setForm({
            supplier_id: "",
            ordered_by:
                getLoggedInUserId(),
            order_number:
                generateOrderNumber(),
            order_date: getToday(),
            expected_delivery: "",
            notes: "",
        });

        setItems([]);
    };

    // =========================================================
    // OPEN NORMAL ORDER FORM
    // =========================================================

    const handleAddOrder = () => {
        setSelectedOrder(null);
        setSelectedOrderDetails(null);

        resetForm();

        setShowForm(true);
    };

    // =========================================================
    // OPEN FROM MEDICINE RESTOCK
    // =========================================================

    useEffect(() => {
        const restockMedicine =
            location.state?.restockMedicine;

        if (!restockMedicine) {
            return;
        }

        const medicineId =
            restockMedicine.medicine_id;

        const supplierId =
            restockMedicine.supplier_id ||
            "";

        const unitPrice = Number(
            restockMedicine.unit_price || 0
        );

        const existingItem = {
            purchase_order_item_id:
                null,
            medicine_id:
                medicineId,
            medicine_name:
                restockMedicine.medicine_name ||
                "Selected Medicine",
            quantity: 1,
            unit_price: unitPrice,
            total_price: unitPrice,
            quantity_received: 0,
        };

        setForm({
            supplier_id: supplierId,
            ordered_by:
                getLoggedInUserId(),
            order_number:
                generateOrderNumber(),
            order_date: getToday(),
            expected_delivery: "",
            notes: `Restock request for ${
                restockMedicine.medicine_name ||
                "medicine"
            }`,
        });

        setItems([existingItem]);

        setSelectedOrder(null);
        setSelectedOrderDetails(null);

        setShowForm(true);

        navigate(location.pathname, {
            replace: true,
            state: {},
        });
    }, [
        location.state,
        location.pathname,
        navigate,
    ]);

    // =========================================================
    // FORM CHANGE
    // =========================================================

    const handleFormChange = (e) => {
        const {
            name,
            value,
        } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // =========================================================
    // ADD MEDICINE
    // =========================================================

    const handleAddItem = () => {
        setItems((previous) => [
            ...previous,
            {
                purchase_order_item_id:
                    null,
                medicine_id: "",
                medicine_name: "",
                quantity: 1,
                unit_price: 0,
                total_price: 0,
                quantity_received: 0,
            },
        ]);
    };

    // =========================================================
    // CHANGE ORDER ITEM
    // =========================================================

    const handleItemChange = (
        index,
        field,
        value
    ) => {
        setItems((previous) => {
            const updated = [
                ...previous,
            ];

            const item = {
                ...updated[index],
            };

            if (
                field ===
                "medicine_id"
            ) {
                const medicine =
                    medicines.find(
                        (med) =>
                            String(
                                med.medicine_id
                            ) ===
                            String(value)
                    );

                item.medicine_id =
                    value;

                item.medicine_name =
                    medicine?.medicine_name ||
                    "";

                item.unit_price =
                    Number(
                        medicine?.unit_price ||
                        0
                    );

                item.quantity =
                    Number(
                        item.quantity || 1
                    );

                item.total_price =
                    item.quantity *
                    item.unit_price;
            }

            if (
                field ===
                "quantity"
            ) {
                item.quantity =
                    Number(value);

                item.total_price =
                    Number(
                        value || 0
                    ) *
                    Number(
                        item.unit_price ||
                        0
                    );
            }

            if (
                field ===
                "unit_price"
            ) {
                item.unit_price =
                    Number(value);

                item.total_price =
                    Number(
                        item.quantity ||
                        0
                    ) *
                    Number(
                        value || 0
                    );
            }

            updated[index] =
                item;

            return updated;
        });
    };

    // =========================================================
    // REMOVE ITEM
    // =========================================================

    const handleRemoveItem = (
        index
    ) => {
        setItems((previous) =>
            previous.filter(
                (_, itemIndex) =>
                    itemIndex !== index
            )
        );
    };

    // =========================================================
    // TOTAL
    // =========================================================

    const totalAmount = useMemo(() => {
        return items.reduce(
            (
                total,
                item
            ) =>
                total +
                Number(
                    item.quantity ||
                    0
                ) *
                Number(
                    item.unit_price ||
                    0
                ),
            0
        );
    }, [items]);

    // =========================================================
    // CREATE ORDER
    // =========================================================

    const handleSubmit = async (
        e
    ) => {
        e.preventDefault();

        if (!form.supplier_id) {
            alert(
                "Please select a supplier."
            );
            return;
        }

        if (!form.ordered_by) {
            alert(
                "No logged-in user was found. Please log in again."
            );
            return;
        }

        if (
            !form.order_number.trim()
        ) {
            alert(
                "Order number is required."
            );
            return;
        }

        if (!items.length) {
            alert(
                "Please add at least one medicine."
            );
            return;
        }

        for (const item of items) {
            if (!item.medicine_id) {
                alert(
                    "Please select a medicine for every order item."
                );
                return;
            }

            if (
                !item.quantity ||
                Number(item.quantity) <=
                0
            ) {
                alert(
                    "Every medicine must have a quantity greater than zero."
                );
                return;
            }

            if (
                item.unit_price ===
                    undefined ||
                Number(
                    item.unit_price
                ) < 0
            ) {
                alert(
                    "Every medicine must have a valid unit price."
                );
                return;
            }
        }

        try {
            setSaving(true);

            const payload = {
                supplier_id:
                    Number(
                        form.supplier_id
                    ),

                ordered_by:
                    Number(
                        form.ordered_by
                    ),

                order_number:
                    form.order_number.trim(),

                order_date:
                    form.order_date ||
                    null,

                expected_delivery:
                    form.expected_delivery ||
                    null,

                notes:
                    form.notes.trim() ||
                    null,

                items: items.map(
                    (item) => ({
                        medicine_id:
                            Number(
                                item.medicine_id
                            ),

                        quantity:
                            Number(
                                item.quantity
                            ),

                        unit_price:
                            Number(
                                item.unit_price
                            ),
                    })
                ),
            };

            await apiFetch(
                "/orders",
                {
                    method: "POST",
                    body:
                        JSON.stringify(
                            payload
                        ),
                }
            );

            alert(
                "Purchase order created successfully."
            );

            setShowForm(false);

            resetForm();

            await fetchOrders();

            window.dispatchEvent(
                new Event(
                    "medistock:data-changed"
                )
            );
        } catch (error) {
            console.error(
                "Create order error:",
                error
            );

            alert(
                error?.message ||
                "Failed to create purchase order."
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================================
    // VIEW ORDER
    // =========================================================

    const handleViewOrder = async (
        order
    ) => {
        try {
            setSelectedOrder(
                order
            );

            setSelectedOrderDetails(
                null
            );

            const data =
                await apiFetch(
                    `/orders/${order.purchase_order_id}`
                );

            setSelectedOrderDetails(
                data
            );
        } catch (error) {
            console.error(
                "View order error:",
                error
            );

            alert(
                error?.message ||
                "Failed to fetch order details."
            );
        }
    };

    // =========================================================
    // CLOSE DETAILS
    // =========================================================

    const handleCloseDetails = () => {
        setSelectedOrder(null);
        setSelectedOrderDetails(
            null
        );
        setShowReturnForm(false);
        setReturnItems([]);
    };

    // =========================================================
    // OPEN RETURN FORM
    // =========================================================

    const handleOpenReturnForm =
        () => {
            if (
                !selectedOrderDetails
            ) {
                return;
            }

            const availableItems =
                (
                    selectedOrderDetails.items ||
                    []
                )
                    .map((item) => {
                        const received =
                            Number(
                                item.quantity_received ||
                                0
                            );

                        const removed =
                            Number(
                                item.quantity_returned_total ||
                                0
                            );

                        const available =
                            Math.max(
                                0,
                                received -
                                    removed
                            );

                        return {
                            purchase_order_item_id:
                                item.purchase_order_item_id,

                            medicine_id:
                                item.medicine_id,

                            medicine_name:
                                item.medicine_name,

                            unit_price:
                                Number(
                                    item.unit_price ||
                                    0
                                ),

                            available,

                            quantity:
                                available >
                                0
                                    ? 1
                                    : 0,
                        };
                    })
                    .filter(
                        (item) =>
                            item.available >
                            0
                    );

            if (
                !availableItems.length
            ) {
                alert(
                    "There are no received units available to return, mark as damaged, or mark as expired."
                );
                return;
            }

            setReturnItems(
                availableItems
            );

            setReturnType("Return");
            setReturnReason("");
            setShowReturnForm(
                true
            );
        };

    // =========================================================
    // RETURN ITEM CHANGE
    // =========================================================

    const handleReturnItemChange =
        (
            index,
            value
        ) => {
            setReturnItems(
                (previous) => {
                    const updated =
                        [
                            ...previous,
                        ];

                    const max =
                        Number(
                            updated[
                                index
                            ].available ||
                                0
                        );

                    const quantity =
                        Math.max(
                            0,
                            Math.min(
                                Number(
                                    value ||
                                        0
                                ),
                                max
                            )
                        );

                    updated[
                        index
                    ] = {
                        ...updated[
                            index
                        ],
                        quantity,
                    };

                    return updated;
                }
            );
        };

    // =========================================================
    // RETURN TOTAL
    // =========================================================

    const returnTotal =
        useMemo(
            () =>
                returnItems.reduce(
                    (
                        total,
                        item
                    ) =>
                        total +
                        Number(
                            item.quantity ||
                            0
                        ) *
                        Number(
                            item.unit_price ||
                            0
                        ),
                    0
                ),
            [returnItems]
        );

    // =========================================================
    // SUBMIT RETURN / DAMAGE / EXPIRED
    // =========================================================

    const handleSubmitReturn =
        async (e) => {
            e.preventDefault();

            const performedBy =
                getLoggedInUserId();

            if (!performedBy) {
                alert(
                    "No logged-in user was found. Please log in again."
                );
                return;
            }

            const selectedItems =
                returnItems
                    .filter(
                        (item) =>
                            Number(
                                item.quantity
                            ) > 0
                    )
                    .map(
                        (item) => ({
                            purchase_order_item_id:
                                Number(
                                    item.purchase_order_item_id
                                ),

                            quantity:
                                Number(
                                    item.quantity
                                ),
                        })
                    );

            if (
                !selectedItems.length
            ) {
                alert(
                    "Enter a quantity for at least one medicine."
                );
                return;
            }

            if (
                !returnReason.trim()
            ) {
                alert(
                    "Please enter a reason for this action."
                );
                return;
            }

            const totalUnits =
                selectedItems.reduce(
                    (
                        sum,
                        item
                    ) =>
                        sum +
                        item.quantity,
                    0
                );

            if (
                !window.confirm(
                    `${returnType} ${totalUnits} unit(s) with a value of ${formatMoney(
                        returnTotal
                    )}?`
                )
            ) {
                return;
            }

            try {
                setSaving(true);

                const orderId =
                    (
                        selectedOrderDetails.order ||
                        selectedOrderDetails
                    )
                        .purchase_order_id;

                const data =
                    await apiFetch(
                        `/orders/${orderId}/return`,
                        {
                            method:
                                "POST",

                            body:
                                JSON.stringify(
                                    {
                                        performed_by:
                                            Number(
                                                performedBy
                                            ),

                                        return_type:
                                            returnType,

                                        reason:
                                            returnReason.trim(),

                                        items:
                                            selectedItems,
                                    }
                                ),
                        }
                    );

                alert(
                    `${
                        returnType
                    } recorded successfully. Inventory value reduced by ${formatMoney(
                        data?.total_value
                    )}.`
                );

                setShowReturnForm(
                    false
                );

                setReturnItems([]);
                setReturnReason("");

                await fetchOrders();

                await handleViewOrder(
                    selectedOrderDetails.order ||
                        selectedOrderDetails
                );

                window.dispatchEvent(
                    new Event(
                        "medistock:data-changed"
                    )
                );
            } catch (error) {
                console.error(
                    "Return order error:",
                    error
                );

                alert(
                    error?.message ||
                    "Failed to process inventory action."
                );
            } finally {
                setSaving(false);
            }
        };

    // =========================================================
    // RECEIVE ORDER
    // =========================================================

    const handleReceiveOrder =
        async () => {
            if (
                !selectedOrderDetails
            ) {
                alert(
                    "Please select an order first."
                );
                return;
            }

            const order =
                selectedOrderDetails.order ||
                selectedOrderDetails;

            const status =
                String(
                    order.order_status ||
                    order.status ||
                    ""
                )
                    .trim()
                    .toLowerCase();

            const expectedDelivery =
                order.expected_delivery;

            // -----------------------------------------------------
            // BLOCK INVALID STATUSES
            // -----------------------------------------------------

            if (
                status ===
                "returned"
            ) {
                alert(
                    "This order has been returned and cannot be received."
                );
                return;
            }

            if (
                status ===
                    "received" ||
                status ===
                    "completed"
            ) {
                alert(
                    "This order has already been fully received and cannot be processed again."
                );
                return;
            }

            if (
                status !==
                    "pending" &&
                status !==
                    "partially received"
            ) {
                alert(
                    `This order cannot be received because its current status is "${
                        order.order_status ||
                        order.status ||
                        "Unknown"
                    }".`
                );
                return;
            }

            // -----------------------------------------------------
            // BLOCK OVERDUE
            // -----------------------------------------------------

            if (
                expectedDelivery
            ) {
                const deliveryDate =
                    String(
                        expectedDelivery
                    ).slice(
                        0,
                        10
                    );

                const today =
                    getToday();

                if (
                    deliveryDate <
                    today
                ) {
                    alert(
                        `This order is overdue and cannot be received. Expected delivery was ${formatDate(
                            expectedDelivery
                        )}.`
                    );
                    return;
                }
            }

            // -----------------------------------------------------
            // GET ITEMS
            // -----------------------------------------------------

            const orderItems =
                Array.isArray(
                    selectedOrderDetails.items
                )
                    ? selectedOrderDetails.items
                    : Array.isArray(
                        selectedOrderDetails.order_items
                    )
                        ? selectedOrderDetails.order_items
                        : Array.isArray(
                            selectedOrderDetails.purchase_order_items
                        )
                            ? selectedOrderDetails.purchase_order_items
                            : [];

            if (
                orderItems.length ===
                0
            ) {
                alert(
                    "No order items were found for this purchase order."
                );
                return;
            }

            // -----------------------------------------------------
            // NORMALIZE ITEMS
            // -----------------------------------------------------

            const receiveItems =
                orderItems
                    .map(
                        (item) => {
                            const itemId =
                                item.purchase_order_item_id ??
                                item.purchaseOrderItemId ??
                                item.item_id ??
                                item.id;

                            const ordered =
                                Number(
                                    item.quantity ??
                                    item.quantity_ordered ??
                                    item.ordered_quantity ??
                                    0
                                );

                            const received =
                                Number(
                                    item.quantity_received ??
                                    item.quantityReceived ??
                                    0
                                );

                            return {
                                ...item,

                                itemId,

                                medicineId:
                                    item.medicine_id ??
                                    item.medicineId,

                                medicineName:
                                    item.medicine_name ||
                                    item.medicineName ||
                                    item.name ||
                                    "Medicine",

                                ordered,

                                received,

                                remaining:
                                    Math.max(
                                        0,
                                        ordered -
                                            received
                                    ),
                            };
                        }
                    )
                    .filter(
                        (item) =>
                            item.itemId &&
                            item.remaining >
                                0
                    );

            if (
                receiveItems.length ===
                0
            ) {
                alert(
                    "There are no remaining quantities to receive for this order."
                );
                return;
            }

            // -----------------------------------------------------
            // ASK QUANTITIES
            // -----------------------------------------------------

            const quantities = {};

            for (
                const item of receiveItems
            ) {
                const answer =
                    window.prompt(
                        `Enter quantity received for ${item.medicineName} (remaining: ${item.remaining}):`,
                        String(
                            item.remaining
                        )
                    );

                if (
                    answer === null
                ) {
                    return;
                }

                const cleanedAnswer =
                    String(
                        answer
                    ).trim();

                if (
                    cleanedAnswer ===
                    ""
                ) {
                    alert(
                        `Please enter a quantity for ${item.medicineName}.`
                    );
                    return;
                }

                const quantity =
                    Number(
                        cleanedAnswer
                    );

                if (
                    !Number.isInteger(
                        quantity
                    )
                ) {
                    alert(
                        `Invalid quantity for ${item.medicineName}. Please enter a whole number.`
                    );
                    return;
                }

                if (
                    quantity < 0
                ) {
                    alert(
                        `Quantity for ${item.medicineName} cannot be negative.`
                    );
                    return;
                }

                if (
                    quantity >
                    item.remaining
                ) {
                    alert(
                        `${item.medicineName}: quantity received cannot exceed the remaining quantity of ${item.remaining}.`
                    );
                    return;
                }

                quantities[
                    item.itemId
                ] = quantity;
            }

            // -----------------------------------------------------
            // BUILD PAYLOAD
            // -----------------------------------------------------

            const itemsToReceive =
                receiveItems
                    .map(
                        (item) => ({
                            purchase_order_item_id:
                                Number(
                                    item.itemId
                                ),

                            quantity_received:
                                Number(
                                    quantities[
                                        item.itemId
                                    ] || 0
                                ),
                        })
                    )
                    .filter(
                        (item) =>
                            item.quantity_received >
                            0
                    );

            if (
                itemsToReceive.length ===
                0
            ) {
                alert(
                    "Enter at least one quantity greater than zero to receive."
                );
                return;
            }

            const performedBy =
                getLoggedInUserId();

            const payload = {
                items:
                    itemsToReceive,
            };

            if (
                performedBy &&
                Number.isInteger(
                    Number(
                        performedBy
                    )
                ) &&
                Number(
                    performedBy
                ) > 0
            ) {
                payload.performed_by =
                    Number(
                        performedBy
                    );
            }

            if (
                !window.confirm(
                    "Are you sure you want to receive the selected quantities?"
                )
            ) {
                return;
            }

            try {
                setSaving(true);

                const orderId =
                    order.purchase_order_id ||
                    order.purchaseOrderId ||
                    order.id;

                if (!orderId) {
                    throw new Error(
                        "The purchase order ID could not be determined."
                    );
                }

                const data =
                    await apiFetch(
                        `/orders/${orderId}/receive`,
                        {
                            method:
                                "POST",

                            body:
                                JSON.stringify(
                                    payload
                                ),
                        }
                    );

                alert(
                    data?.message ||
                    "Purchase order received successfully."
                );

                await fetchOrders();

                const refreshedOrder =
                    {
                        ...order,
                        purchase_order_id:
                            orderId,
                        order_status:
                            data?.order_status ||
                            order.order_status,
                    };

                await handleViewOrder(
                    refreshedOrder
                );

                window.dispatchEvent(
                    new Event(
                        "medistock:data-changed"
                    )
                );
            } catch (error) {
                console.error(
                    "RECEIVE ORDER ERROR:",
                    error
                );

                alert(
                    error?.message ||
                    "Failed to receive order."
                );
            } finally {
                setSaving(false);
            }
        };

    // =========================================================
    // DELETE ORDER
    // =========================================================

    const handleDeleteOrder =
        async (order) => {
            const confirmed =
                window.confirm(
                    `Are you sure you want to delete order ${order.order_number}?`
                );

            if (!confirmed) {
                return;
            }

            try {
                setSaving(true);

                await apiFetch(
                    `/orders/${order.purchase_order_id}`,
                    {
                        method:
                            "DELETE",
                    }
                );

                alert(
                    "Order deleted successfully."
                );

                if (
                    selectedOrder?.purchase_order_id ===
                    order.purchase_order_id
                ) {
                    handleCloseDetails();
                }

                await fetchOrders();

                window.dispatchEvent(
                    new Event(
                        "medistock:data-changed"
                    )
                );
            } catch (error) {
                console.error(
                    "Delete order error:",
                    error
                );

                alert(
                    error?.message ||
                    "Failed to delete order."
                );
            } finally {
                setSaving(false);
            }
        };

    // =========================================================
    // STATUS CLASS
    // =========================================================

    const getStatusClass = (
        status
    ) => {
        switch (status) {
            case "Received":
            case "Completed":
                return "bg-emerald-100 text-emerald-700";

            case "Partially Received":
                return "bg-yellow-100 text-yellow-700";

            case "Cancelled":
                return "bg-red-100 text-red-700";

            case "Pending":
            default:
                return "bg-blue-100 text-blue-700";
        }
    };

    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (
        date
    ) => {
        if (!date) {
            return "—";
        }

        const parsed =
            new Date(date);

        if (
            Number.isNaN(
                parsed.getTime()
            )
        ) {
            return date;
        }

        return parsed.toLocaleDateString(
            "en-GB",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
            }
        );
    };

    // =========================================================
    // FORMAT MONEY
    // =========================================================

    const formatMoney = (
        value
    ) => {
        return `R ${Number(
            value || 0
        ).toLocaleString(
            "en-ZA",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }
        )}`;
    };

    // =========================================================
    // FILTER ORDERS
    // =========================================================

    const filteredOrders =
        useMemo(() => {
            const searchValue =
                search
                    .toLowerCase()
                    .trim();

            return orders.filter(
                (order) => {
                    const matchesSearch =
                        !searchValue ||
                        order.order_number
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        order.supplier_name
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||
                        order.ordered_by_name
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            );

                    const matchesStatus =
                        !statusFilter ||
                        order.order_status ===
                            statusFilter;

                    const matchesSupplier =
                        !supplierFilter ||
                        String(
                            order.supplier_id
                        ) ===
                            String(
                                supplierFilter
                            );

                    return (
                        matchesSearch &&
                        matchesStatus &&
                        matchesSupplier
                    );
                }
            );
        }, [
            orders,
            search,
            statusFilter,
            supplierFilter,
        ]);

    // =========================================================
    // PAGINATION
    // =========================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredOrders.length /
                    itemsPerPage
            )
        );

    const displayedOrders =
        filteredOrders.slice(
            (currentPage - 1) *
                itemsPerPage,
            currentPage *
                itemsPerPage
        );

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

    useEffect(() => {
        setCurrentPage(1);
    }, [
        search,
        statusFilter,
        supplierFilter,
    ]);

    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div className="min-h-screen bg-[#f8faff] text-[#17233c]">
            <div
                className={`min-h-screen transition-all duration-200 ${
                    selectedOrder ||
                    showForm
                        ? "pr-[390px]"
                        : ""
                }`}
            >
                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="px-7 pt-7">
                    <div className="mb-5 flex items-start justify-between">
                        <div>
                            <h1 className="text-[20px] font-bold tracking-[-0.2px]">
                                Purchase Orders
                            </h1>

                            <p className="mt-1 text-[11px] text-[#69758b]">
                                Create, manage and receive medicine purchase orders.
                            </p>
                        </div>

                        <button
                            onClick={
                                handleAddOrder
                            }
                            className="flex items-center gap-2 rounded-[7px] bg-[#00549a] px-4 py-2 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#00447e]"
                        >
                            <span className="text-[16px] leading-none">
                                +
                            </span>

                            New Order
                        </button>
                    </div>

                    {/* =================================================
                        FILTERS
                    ================================================= */}

                    <div className="rounded-[8px] border border-[#dfe5ef] bg-white px-3 py-3">
                        <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-2">
                            <div className="relative">
                                <SearchIcon />

                                <input
                                    value={
                                        search
                                    }
                                    onChange={(
                                        e
                                    ) =>
                                        setSearch(
                                            e
                                                .target
                                                .value
                                        )
                                    }
                                    placeholder="Search order number, supplier..."
                                    className="h-[34px] w-full rounded-[5px] border border-[#d6deeb] pl-8 pr-3 text-[11px] outline-none focus:border-[#00549a]"
                                />
                            </div>

                            <div className="relative">
                                <select
                                    value={
                                        supplierFilter
                                    }
                                    onChange={(
                                        e
                                    ) =>
                                        setSupplierFilter(
                                            e
                                                .target
                                                .value
                                        )
                                    }
                                    className="h-[34px] w-full appearance-none rounded-[5px] border border-[#d6deeb] bg-white px-3 text-[11px] outline-none focus:border-[#00549a]"
                                >
                                    <option value="">
                                        All Suppliers
                                    </option>

                                    {suppliers.map(
                                        (
                                            supplier
                                        ) => (
                                            <option
                                                key={
                                                    supplier.supplier_id
                                                }
                                                value={
                                                    supplier.supplier_id
                                                }
                                            >
                                                {
                                                    supplier.supplier_name
                                                }
                                            </option>
                                        )
                                    )}
                                </select>

                                <ChevronDown />
                            </div>

                            <div className="relative">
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
                                    className="h-[34px] w-full appearance-none rounded-[5px] border border-[#d6deeb] bg-white px-3 text-[11px] outline-none focus:border-[#00549a]"
                                >
                                    <option value="">
                                        All Statuses
                                    </option>

                                    <option value="Pending">
                                        Pending
                                    </option>

                                    <option value="Partially Received">
                                        Partially Received
                                    </option>

                                    <option value="Received">
                                        Received
                                    </option>

                                    <option value="Completed">
                                        Completed
                                    </option>

                                    <option value="Cancelled">
                                        Cancelled
                                    </option>
                                </select>

                                <ChevronDown />
                            </div>
                        </div>
                    </div>
                </div>

                {/* =================================================
                    TABLE
                ================================================= */}

                <div className="px-7 pt-4">
                    <div className="overflow-hidden rounded-[8px] border border-[#dce3ee] bg-white">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] border-collapse">
                                <thead>
                                    <tr className="border-b border-[#e2e7ef] bg-[#f8faff]">
                                        <th className="px-3 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Order Number
                                        </th>

                                        <th className="px-3 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Supplier
                                        </th>

                                        <th className="px-3 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Order Date
                                        </th>

                                        <th className="px-3 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Expected Delivery
                                        </th>

                                        <th className="px-3 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Total
                                        </th>

                                        <th className="px-3 py-3 text-left text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Status
                                        </th>

                                        <th className="px-3 py-3 text-center text-[8px] font-semibold uppercase tracking-[0.5px] text-[#68758a]">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td
                                                colSpan="7"
                                                className="px-6 py-16 text-center text-[11px] text-[#7b8799]"
                                            >
                                                Loading orders...
                                            </td>
                                        </tr>
                                    ) : displayedOrders.length ===
                                      0 ? (
                                        <tr>
                                            <td
                                                colSpan="7"
                                                className="px-6 py-16 text-center"
                                            >
                                                <div className="text-[13px] font-medium text-[#475467]">
                                                    No orders found
                                                </div>

                                                <div className="mt-1 text-[11px] text-[#98a2b3]">
                                                    Create a new purchase order to get started.
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        displayedOrders.map(
                                            (
                                                order
                                            ) => (
                                                <tr
                                                    key={
                                                        order.purchase_order_id
                                                    }
                                                    onClick={() =>
                                                        handleViewOrder(
                                                            order
                                                        )
                                                    }
                                                    className="cursor-pointer border-b border-[#e7ebf1] transition hover:bg-[#f8fbff]"
                                                >
                                                    <td className="px-3 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <div className="flex h-[27px] w-[27px] items-center justify-center rounded-[5px] bg-[#eaf3ff] text-[#00549a]">
                                                                <OrderIcon />
                                                            </div>

                                                            <span className="text-[10px] font-semibold text-[#26344d]">
                                                                {
                                                                    order.order_number
                                                                }
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="px-3 py-3 text-[9px] text-[#5f6b7f]">
                                                        {
                                                            order.supplier_name ||
                                                            "—"
                                                        }
                                                    </td>

                                                    <td className="px-3 py-3 text-[9px] text-[#5f6b7f]">
                                                        {formatDate(
                                                            order.order_date
                                                        )}
                                                    </td>

                                                    <td className="px-3 py-3 text-[9px] text-[#5f6b7f]">
                                                        {formatDate(
                                                            order.expected_delivery
                                                        )}
                                                    </td>

                                                    <td className="px-3 py-3 text-[9px] font-semibold text-[#344054]">
                                                        {formatMoney(
                                                            order.total_amount
                                                        )}
                                                    </td>

                                                    <td className="px-3 py-3">
                                                        <span
                                                            className={`inline-flex rounded-full px-2 py-1 text-[8px] font-semibold ${getStatusClass(
                                                                order.order_status
                                                            )}`}
                                                        >
                                                            {
                                                                order.order_status
                                                            }
                                                        </span>
                                                    </td>

                                                    <td
                                                        className="px-3 py-3"
                                                        onClick={(
                                                            e
                                                        ) =>
                                                            e.stopPropagation()
                                                        }
                                                    >
                                                        <div className="flex items-center justify-center gap-3">
                                                            <button
                                                                title="View Order"
                                                                onClick={() =>
                                                                    handleViewOrder(
                                                                        order
                                                                    )
                                                                }
                                                                className="text-[#00549a] hover:text-[#003d70]"
                                                            >
                                                                <EyeIcon />
                                                            </button>

                                                            <button
                                                                title="Delete Order"
                                                                onClick={() =>
                                                                    handleDeleteOrder(
                                                                        order
                                                                    )
                                                                }
                                                                className="text-[#ef4444] hover:text-[#b91c1c]"
                                                            >
                                                                <TrashIcon />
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
                            PAGINATION
                        ================================================= */}

                        <div className="flex items-center justify-between border-t border-[#e3e8ef] px-3 py-2.5">
                            <span className="text-[9px] text-[#68758a]">
                                Showing{" "}
                                {filteredOrders.length ===
                                0
                                    ? 0
                                    : (currentPage -
                                          1) *
                                          itemsPerPage +
                                      1}{" "}
                                to{" "}
                                {Math.min(
                                    currentPage *
                                        itemsPerPage,
                                    filteredOrders.length
                                )}{" "}
                                of{" "}
                                {
                                    filteredOrders.length
                                }{" "}
                                entries
                            </span>

                            <div className="flex items-center gap-1">
                                <button
                                    disabled={
                                        currentPage ===
                                        1
                                    }
                                    onClick={() =>
                                        setCurrentPage(
                                            (
                                                page
                                            ) =>
                                                Math.max(
                                                    1,
                                                    page -
                                                        1
                                                )
                                        )
                                    }
                                    className="flex h-[24px] w-[24px] items-center justify-center rounded border border-[#e1e6ed] text-[#667085] disabled:opacity-40"
                                >
                                    ‹
                                </button>

                                {Array.from(
                                    {
                                        length:
                                            Math.min(
                                                totalPages,
                                                3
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
                                            onClick={() =>
                                                setCurrentPage(
                                                    page
                                                )
                                            }
                                            className={`flex h-[24px] w-[24px] items-center justify-center rounded text-[9px] ${
                                                currentPage ===
                                                page
                                                    ? "bg-[#00549a] text-white"
                                                    : "border border-[#e1e6ed] bg-white text-[#667085]"
                                            }`}
                                        >
                                            {
                                                page
                                            }
                                        </button>
                                    )
                                )}

                                <button
                                    disabled={
                                        currentPage ===
                                        totalPages
                                    }
                                    onClick={() =>
                                        setCurrentPage(
                                            (
                                                page
                                            ) =>
                                                Math.min(
                                                    totalPages,
                                                    page +
                                                        1
                                                )
                                        )
                                    }
                                    className="flex h-[24px] w-[24px] items-center justify-center rounded border border-[#e1e6ed] text-[#667085] disabled:opacity-40"
                                >
                                    ›
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* =================================================
                    RETURN / DAMAGE / EXPIRED PANEL
                ================================================= */}

                {showReturnForm &&
                    selectedOrderDetails && (
                        <div className="fixed right-0 top-0 z-[60] flex h-screen w-[390px] flex-col border-l border-[#dfe5ee] bg-white shadow-[-5px_0_20px_rgba(0,0,0,0.08)]">
                            <div className="flex items-center justify-between border-b border-[#e3e8ef] px-5 py-4">
                                <div>
                                    <h2 className="text-[13px] font-bold text-[#17233c]">
                                        Return / Inventory Adjustment
                                    </h2>

                                    <p className="mt-1 text-[9px] text-[#7b8799]">
                                        {
                                            selectedOrder?.order_number
                                        }
                                    </p>
                                </div>

                                <button
                                    onClick={() =>
                                        setShowReturnForm(
                                            false
                                        )
                                    }
                                    className="text-[#667085] hover:text-[#17233c]"
                                >
                                    <CloseIcon />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto px-5 py-4">
                                <form
                                    onSubmit={
                                        handleSubmitReturn
                                    }
                                    className="space-y-3"
                                >
                                    <div>
                                        <label className="mb-1 block text-[10px] font-semibold text-[#344054]">
                                            Action
                                        </label>

                                        <select
                                            value={
                                                returnType
                                            }
                                            onChange={(
                                                e
                                            ) =>
                                                setReturnType(
                                                    e
                                                        .target
                                                        .value
                                                )
                                            }
                                            className="h-[34px] w-full rounded-[5px] border border-[#d6deeb] bg-white px-3 text-[10px] outline-none focus:border-[#00549a]"
                                        >
                                            <option value="Return">
                                                Return to Supplier
                                            </option>

                                            <option value="Damaged">
                                                Damaged
                                            </option>

                                            <option value="Expired">
                                                Expired
                                            </option>
                                        </select>
                                    </div>

                                    <div className="rounded-[6px] bg-[#edf4ff] px-3 py-2.5 text-[8px] leading-[14px] text-[#475467]">
                                        Only received units that have not already been removed can be selected.
                                    </div>

                                    <div>
                                        <div className="mb-2 flex items-center justify-between">
                                            <label className="text-[10px] font-semibold text-[#344054]">
                                                Medicines
                                            </label>

                                            <span className="text-[8px] text-[#7b8799]">
                                                Available
                                            </span>
                                        </div>

                                        <div className="space-y-2">
                                            {returnItems.map(
                                                (
                                                    item,
                                                    index
                                                ) => (
                                                    <div
                                                        key={
                                                            item.purchase_order_item_id
                                                        }
                                                        className="rounded-[6px] border border-[#dfe5ef] bg-[#f9fbfe] p-3"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div>
                                                                <p className="text-[9px] font-semibold text-[#344054]">
                                                                    {
                                                                        item.medicine_name
                                                                    }
                                                                </p>

                                                                <p className="mt-1 text-[7px] text-[#7b8799]">
                                                                    Available:{" "}
                                                                    {
                                                                        item.available
                                                                    }{" "}
                                                                    ×{" "}
                                                                    {formatMoney(
                                                                        item.unit_price
                                                                    )}
                                                                </p>
                                                            </div>

                                                            <div className="w-[75px]">
                                                                <label className="mb-1 block text-[7px] font-semibold text-[#667085]">
                                                                    Quantity
                                                                </label>

                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    max={
                                                                        item.available
                                                                    }
                                                                    value={
                                                                        item.quantity
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleReturnItemChange(
                                                                            index,
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className="h-[29px] w-full rounded-[5px] border border-[#d6deeb] px-2 text-[9px] outline-none focus:border-[#00549a]"
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="mt-2 flex justify-between border-t border-[#e7ebf1] pt-2">
                                                            <span className="text-[8px] text-[#7b8799]">
                                                                Value affected
                                                            </span>

                                                            <span className="text-[9px] font-semibold text-[#344054]">
                                                                {formatMoney(
                                                                    Number(
                                                                        item.quantity ||
                                                                            0
                                                                    ) *
                                                                        Number(
                                                                            item.unit_price ||
                                                                                0
                                                                        )
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-[10px] font-semibold text-[#344054]">
                                            Reason
                                        </label>

                                        <textarea
                                            value={
                                                returnReason
                                            }
                                            onChange={(
                                                e
                                            ) =>
                                                setReturnReason(
                                                    e
                                                        .target
                                                        .value
                                                )
                                            }
                                            rows="3"
                                            placeholder="Enter the reason..."
                                            className="w-full resize-none rounded-[5px] border border-[#d6deeb] px-3 py-2 text-[10px] outline-none focus:border-[#00549a]"
                                        />
                                    </div>

                                    <div className="rounded-[6px] bg-[#fff7e6] px-3 py-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[9px] font-semibold text-[#475467]">
                                                Money Difference
                                            </span>

                                            <span className="text-[13px] font-bold text-[#a16c00]">
                                                {formatMoney(
                                                    returnTotal
                                                )}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-[7px] text-[#8a94a5]">
                                            This amount is deducted from the received inventory value.
                                        </p>
                                    </div>

                                    <div className="flex gap-2 pt-2">
                                        <button
                                            type="submit"
                                            disabled={
                                                saving
                                            }
                                            className="flex-1 rounded-[6px] bg-[#00549a] py-2.5 text-[10px] font-semibold text-white hover:bg-[#00447e] disabled:opacity-50"
                                        >
                                            {saving
                                                ? "Processing..."
                                                : `Confirm ${returnType}`}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowReturnForm(
                                                    false
                                                )
                                            }
                                            className="rounded-[6px] bg-[#eef1f5] px-5 py-2.5 text-[10px] font-semibold text-[#475467]"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                {/* =================================================
                    CREATE ORDER PANEL
                ================================================= */}

                {showForm && (
                    <div className="fixed right-0 top-0 z-50 flex h-screen w-[390px] flex-col border-l border-[#dfe5ee] bg-white shadow-[-5px_0_20px_rgba(0,0,0,0.08)]">
                        <div className="flex items-center justify-between border-b border-[#e3e8ef] px-5 py-4">
                            <div>
                                <h2 className="text-[13px] font-bold text-[#17233c]">
                                    Create Purchase Order
                                </h2>

                                <p className="mt-1 text-[9px] text-[#7b8799]">
                                    Add supplier and medicines to create a purchase order.
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setShowForm(
                                        false
                                    );
                                    resetForm();
                                }}
                                className="text-[#667085] hover:text-[#17233c]"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-5 py-4">
                            <form
                                onSubmit={
                                    handleSubmit
                                }
                                className="space-y-4"
                            >
                                <div className="grid grid-cols-2 gap-2">
                                    <Select
                                        label="Supplier"
                                        name="supplier_id"
                                        value={
                                            form.supplier_id
                                        }
                                        onChange={
                                            handleFormChange
                                        }
                                        options={suppliers.map(
                                            (
                                                supplier
                                            ) => ({
                                                value:
                                                    supplier.supplier_id,
                                                label:
                                                    supplier.supplier_name,
                                            })
                                        )}
                                    />

                                    <Input
                                        label="Order Number"
                                        name="order_number"
                                        value={
                                            form.order_number
                                        }
                                        onChange={
                                            handleFormChange
                                        }
                                    />

                                    <Input
                                        label="Order Date"
                                        name="order_date"
                                        type="date"
                                        value={
                                            form.order_date
                                        }
                                        onChange={
                                            handleFormChange
                                        }
                                    />

                                    <Input
                                        label="Expected Delivery"
                                        name="expected_delivery"
                                        type="date"
                                        value={
                                            form.expected_delivery
                                        }
                                        onChange={
                                            handleFormChange
                                        }
                                    />
                                </div>

                                <div>
                                    <div className="mb-2 flex items-center justify-between">
                                        <label className="text-[10px] font-semibold text-[#344054]">
                                            Order Items
                                        </label>

                                        <button
                                            type="button"
                                            onClick={
                                                handleAddItem
                                            }
                                            className="rounded-[5px] bg-[#eaf3ff] px-2.5 py-1.5 text-[9px] font-semibold text-[#00549a] hover:bg-[#dcecff]"
                                        >
                                            + Add Medicine
                                        </button>
                                    </div>

                                    {items.length ===
                                    0 ? (
                                        <div className="rounded-[6px] border border-dashed border-[#ccd5e3] bg-[#f9fbfe] px-3 py-6 text-center">
                                            <p className="text-[9px] text-[#7b8799]">
                                                No medicines added.
                                            </p>

                                            <button
                                                type="button"
                                                onClick={
                                                    handleAddItem
                                                }
                                                className="mt-2 text-[9px] font-semibold text-[#00549a]"
                                            >
                                                Add a medicine
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {items.map(
                                                (
                                                    item,
                                                    index
                                                ) => (
                                                    <div
                                                        key={
                                                            index
                                                        }
                                                        className="rounded-[6px] border border-[#dfe5ef] bg-[#f9fbfe] p-3"
                                                    >
                                                        <div className="mb-2 flex items-center justify-between">
                                                            <span className="text-[8px] font-semibold text-[#667085]">
                                                                Medicine{" "}
                                                                {index +
                                                                    1}
                                                            </span>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleRemoveItem(
                                                                        index
                                                                    )
                                                                }
                                                                className="text-[8px] font-semibold text-[#ef4444]"
                                                            >
                                                                Remove
                                                            </button>
                                                        </div>

                                                        <div>
                                                            <label className="mb-1 block text-[9px] font-semibold text-[#344054]">
                                                                Medicine
                                                            </label>

                                                            <select
                                                                value={
                                                                    item.medicine_id
                                                                }
                                                                onChange={(
                                                                    e
                                                                ) =>
                                                                    handleItemChange(
                                                                        index,
                                                                        "medicine_id",
                                                                        e
                                                                            .target
                                                                            .value
                                                                    )
                                                                }
                                                                className="h-[32px] w-full rounded-[5px] border border-[#d6deeb] bg-white px-2.5 text-[9px] outline-none focus:border-[#00549a]"
                                                            >
                                                                <option value="">
                                                                    Select Medicine
                                                                </option>

                                                                {medicines.map(
                                                                    (
                                                                        medicine
                                                                    ) => (
                                                                        <option
                                                                            key={
                                                                                medicine.medicine_id
                                                                            }
                                                                            value={
                                                                                medicine.medicine_id
                                                                            }
                                                                        >
                                                                            {
                                                                                medicine.medicine_name
                                                                            }
                                                                        </option>
                                                                    )
                                                                )}
                                                            </select>
                                                        </div>

                                                        <div className="mt-2 grid grid-cols-2 gap-2">
                                                            <div>
                                                                <label className="mb-1 block text-[9px] font-semibold text-[#344054]">
                                                                    Quantity
                                                                </label>

                                                                <input
                                                                    type="number"
                                                                    min="1"
                                                                    value={
                                                                        item.quantity
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleItemChange(
                                                                            index,
                                                                            "quantity",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className="h-[32px] w-full rounded-[5px] border border-[#d6deeb] px-2.5 text-[9px] outline-none focus:border-[#00549a]"
                                                                />
                                                            </div>

                                                            <div>
                                                                <label className="mb-1 block text-[9px] font-semibold text-[#344054]">
                                                                    Unit Price
                                                                </label>

                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    step="0.01"
                                                                    value={
                                                                        item.unit_price
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleItemChange(
                                                                            index,
                                                                            "unit_price",
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className="h-[32px] w-full rounded-[5px] border border-[#d6deeb] px-2.5 text-[9px] outline-none focus:border-[#00549a]"
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="mt-2 flex items-center justify-between border-t border-[#e4e9f0] pt-2">
                                                            <span className="text-[8px] text-[#7b8799]">
                                                                Item Total
                                                            </span>

                                                            <span className="text-[10px] font-bold text-[#344054]">
                                                                {formatMoney(
                                                                    Number(
                                                                        item.quantity ||
                                                                            0
                                                                    ) *
                                                                        Number(
                                                                            item.unit_price ||
                                                                                0
                                                                        )
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-[#344054]">
                                        Notes
                                    </label>

                                    <textarea
                                        name="notes"
                                        value={
                                            form.notes
                                        }
                                        onChange={
                                            handleFormChange
                                        }
                                        rows="3"
                                        placeholder="Optional order notes..."
                                        className="w-full resize-none rounded-[5px] border border-[#d6deeb] px-3 py-2 text-[10px] outline-none focus:border-[#00549a]"
                                    />
                                </div>

                                <div className="rounded-[7px] bg-[#edf4ff] px-3 py-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] font-semibold text-[#475467]">
                                            Order Total
                                        </span>

                                        <span className="text-[15px] font-bold text-[#00549a]">
                                            {formatMoney(
                                                totalAmount
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-1">
                                    <button
                                        type="submit"
                                        disabled={
                                            saving
                                        }
                                        className="flex-1 rounded-[6px] bg-[#00549a] py-2.5 text-[10px] font-semibold text-white hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {saving
                                            ? "Creating..."
                                            : "Create Purchase Order"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(
                                                false
                                            );
                                            resetForm();
                                        }}
                                        className="rounded-[6px] bg-[#eef1f5] px-5 py-2.5 text-[10px] font-semibold text-[#475467]"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* =================================================
                    FOOTER
                ================================================= */}

                <div className="flex items-center justify-between px-7 py-5 text-[8px] text-[#8a94a5]">
                    <span>
                        © 2026 MediStock IMS v2.4.1
                    </span>

                    <div className="flex gap-5">
                        <span>
                            Support Center
                        </span>

                        <span>
                            Privacy Policy
                        </span>

                        <span>
                            Terms of Service
                        </span>
                    </div>
                </div>
            </div>

            {/* =====================================================
                ORDER DETAILS PANEL
            ===================================================== */}

            {selectedOrder &&
                !showForm &&
                !showReturnForm && (
                    <div className="fixed right-0 top-0 z-40 flex h-screen w-[390px] flex-col border-l border-[#dfe5ee] bg-white shadow-[-5px_0_20px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center justify-between border-b border-[#e3e8ef] px-4 py-4">
                            <div>
                                <h2 className="text-[13px] font-bold text-[#17233c]">
                                    Order Details
                                </h2>

                                <p className="mt-1 text-[9px] text-[#7b8799]">
                                    {
                                        selectedOrder.order_number
                                    }
                                </p>
                            </div>

                            <button
                                onClick={
                                    handleCloseDetails
                                }
                                className="text-[#667085] hover:text-[#17233c]"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-4 py-4">
                            <div className="grid grid-cols-2 gap-2">
                                <InfoBox
                                    label="ORDER NUMBER"
                                    value={
                                        selectedOrder.order_number
                                    }
                                />

                                <InfoBox
                                    label="STATUS"
                                    value={
                                        selectedOrder.order_status
                                    }
                                />

                                <InfoBox
                                    label="SUPPLIER"
                                    value={
                                        selectedOrder.supplier_name ||
                                        "—"
                                    }
                                />

                                <InfoBox
                                    label="ORDERED BY"
                                    value={
                                        selectedOrder.ordered_by_name ||
                                        "—"
                                    }
                                />

                                <InfoBox
                                    label="ORDER DATE"
                                    value={formatDate(
                                        selectedOrder.order_date
                                    )}
                                />

                                <InfoBox
                                    label="EXPECTED"
                                    value={formatDate(
                                        selectedOrder.expected_delivery
                                    )}
                                />

                                <InfoBox
                                    label="TOTAL"
                                    value={formatMoney(
                                        selectedOrder.total_amount
                                    )}
                                />

                                <InfoBox
                                    label="DELIVERED"
                                    value={formatDate(
                                        selectedOrder.actual_delivery_date
                                    )}
                                />
                            </div>

                            <div className="mt-5">
                                <div className="mb-3 flex items-center">
                                    <h3 className="text-[11px] font-bold text-[#26344d]">
                                        Order Items
                                    </h3>

                                    <div className="ml-3 h-px flex-1 bg-[#e0e5ed]" />
                                </div>

                                {!selectedOrderDetails ? (
                                    <div className="py-6 text-center text-[10px] text-[#7b8799]">
                                        Loading order items...
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {(
                                            selectedOrderDetails.items ||
                                            []
                                        ).map(
                                            (
                                                item
                                            ) => (
                                                <div
                                                    key={
                                                        item.purchase_order_item_id
                                                    }
                                                    className="rounded-[6px] border border-[#e0e5ef] bg-[#f9fbfe] p-3"
                                                >
                                                    <div className="flex items-start justify-between">
                                                        <div>
                                                            <p className="text-[10px] font-semibold text-[#344054]">
                                                                {
                                                                    item.medicine_name
                                                                }
                                                            </p>

                                                            <p className="mt-1 text-[8px] text-[#7b8799]">
                                                                Ordered:{" "}
                                                                {
                                                                    item.quantity
                                                                }{" "}
                                                                units
                                                            </p>

                                                            <p className="text-[8px] text-[#7b8799]">
                                                                Received:{" "}
                                                                {
                                                                    item.quantity_received
                                                                }{" "}
                                                                units
                                                            </p>
                                                        </div>

                                                        <div className="text-right">
                                                            <p className="text-[9px] font-semibold text-[#344054]">
                                                                {formatMoney(
                                                                    item.total_price
                                                                )}
                                                            </p>

                                                            <p className="text-[8px] text-[#7b8799]">
                                                                {formatMoney(
                                                                    item.unit_price
                                                                )}{" "}
                                                                / unit
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>

                            {selectedOrder.notes && (
                                <div className="mt-4 rounded-[6px] bg-[#f8faff] p-3">
                                    <p className="text-[8px] font-semibold uppercase tracking-[0.4px] text-[#667085]">
                                        Notes
                                    </p>

                                    <p className="mt-1 text-[9px] leading-[15px] text-[#475467]">
                                        {
                                            selectedOrder.notes
                                        }
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* =================================================
                            DETAILS ACTIONS
                        ================================================= */}

                        <div className="border-t border-[#e3e8ef] px-4 py-3">
                            {(() => {
                                const order =
                                    selectedOrderDetails?.order ||
                                    selectedOrder;

                                const status =
                                    String(
                                        order?.order_status ||
                                        order?.status ||
                                        ""
                                    )
                                        .trim()
                                        .toLowerCase();

                                const overdue =
                                    order?.expected_delivery &&
                                    String(
                                        order.expected_delivery
                                    ).slice(
                                        0,
                                        10
                                    ) <
                                        getToday();

                                const canReceive =
                                    (
                                        status ===
                                            "pending" ||
                                        status ===
                                            "partially received"
                                    ) &&
                                    !overdue;

                                return (
                                    <>
                                        {overdue && (
                                            <div className="mb-2 rounded-[5px] bg-[#fff0f0] px-3 py-2 text-[8px] font-medium text-[#b42318]">
                                                This order is overdue and cannot be received.
                                            </div>
                                        )}

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={
                                                    handleReceiveOrder
                                                }
                                                disabled={
                                                    saving ||
                                                    !canReceive
                                                }
                                                className="rounded-[6px] bg-[#00549a] py-2.5 text-[9px] font-semibold text-white hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {saving
                                                    ? "Processing..."
                                                    : "Receive Order"}
                                            </button>

                                            <button
                                                onClick={
                                                    handleOpenReturnForm
                                                }
                                                disabled={
                                                    saving
                                                }
                                                className="rounded-[6px] border border-[#d6deeb] bg-white py-2.5 text-[9px] font-semibold text-[#475467] hover:bg-[#f8faff] disabled:opacity-50"
                                            >
                                                Return / Adjust
                                            </button>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                )}
        </div>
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
}) => (
    <div>
        <label className="mb-1 block text-[10px] font-semibold text-[#344054]">
            {label}
        </label>

        <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            className="h-[32px] w-full rounded-[5px] border border-[#d6deeb] bg-white px-2.5 text-[9px] outline-none focus:border-[#00549a]"
        />
    </div>
);

// =============================================================
// SELECT
// =============================================================

const Select = ({
    label,
    name,
    value,
    onChange,
    options,
}) => (
    <div>
        <label className="mb-1 block text-[10px] font-semibold text-[#344054]">
            {label}
        </label>

        <select
            name={name}
            value={value}
            onChange={onChange}
            className="h-[32px] w-full rounded-[5px] border border-[#d6deeb] bg-white px-2.5 text-[9px] outline-none focus:border-[#00549a]"
        >
            <option value="">
                Select {label}
            </option>

            {options.map(
                (option) => (
                    <option
                        key={
                            option.value
                        }
                        value={
                            option.value
                        }
                    >
                        {
                            option.label
                        }
                    </option>
                )
            )}
        </select>
    </div>
);

// =============================================================
// INFO BOX
// =============================================================

const InfoBox = ({
    label,
    value,
}) => (
    <div className="rounded-[5px] border border-[#e0e5ed] bg-[#f9fbfe] px-3 py-2.5">
        <p className="text-[7px] font-semibold uppercase tracking-[0.4px] text-[#7b8799]">
            {label}
        </p>

        <p className="mt-1 truncate text-[9px] font-semibold text-[#344054]">
            {value || "—"}
        </p>
    </div>
);

// =============================================================
// ICONS
// =============================================================

const SearchIcon = () => (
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
);

const ChevronDown = () => (
    <svg
        className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#98a2b3]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <path d="m6 9 6 6 6-6" />
    </svg>
);

const OrderIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6" />
        <path d="M9 17h6" />
        <path d="M9 9h2" />
    </svg>
);

const EyeIcon = () => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >
        <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
        <circle
            cx="12"
            cy="12"
            r="2.5"
        />
    </svg>
);

const TrashIcon = () => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
    >
        <path d="M4 7h16" />
        <path d="M9 7V4h6v3" />
        <path d="M7 7l1 13h8l1-13" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
    </svg>
);

const CloseIcon = () => (
    <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <path d="M6 6l12 12" />
        <path d="M18 6 6 18" />
    </svg>
);

export default Orders;