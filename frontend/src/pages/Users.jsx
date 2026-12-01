import React, { useEffect, useMemo, useState } from "react";

const Users = () => {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);

    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    const [editingUser, setEditingUser] = useState(null);
    const [roleUser, setRoleUser] = useState(null);

    const [search, setSearch] = useState("");

    const [permissions, setPermissions] = useState({
        inventoryOverrides: true,
        financialReporting: false,
        userAuditing: true
    });

    const [form, setForm] = useState({
        role_id: "",
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        phone: "",
        department: "",
        job_title: "",
        status: "Active"
    });

    const fetchUsers = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/users"
            );

            const data = await response.json();

            setUsers(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Users error:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchRoles = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/users/roles"
            );

            const data = await response.json();

            setRoles(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Roles error:", error);
        }
    };

    useEffect(() => {
        fetchUsers();
        fetchRoles();
    }, []);

    const resetForm = () => {
        setForm({
            role_id: "",
            first_name: "",
            last_name: "",
            email: "",
            password: "",
            phone: "",
            department: "",
            job_title: "",
            status: "Active"
        });

        setEditingUser(null);
    };

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const url = editingUser
                ? `http://localhost:5000/api/users/${editingUser.user_id}`
                : "http://localhost:5000/api/users";

            const method = editingUser ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(form)
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || "Unable to save user");
                return;
            }

            alert(
                editingUser
                    ? "User updated successfully."
                    : "User created successfully."
            );

            setShowForm(false);
            resetForm();

            fetchUsers();
        } catch (error) {
            console.error("Save user error:", error);
            alert("Unable to save user.");
        }
    };

    const editUser = (user) => {
        setEditingUser(user);

        setForm({
            role_id: user.role_id || "",
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            email: user.email || "",
            password: "",
            phone: user.phone || "",
            department: user.department || "",
            job_title: user.job_title || "",
            status: user.status || "Active"
        });

        setShowForm(true);
    };

    const deleteUser = async (id) => {
        if (
            !window.confirm(
                "Are you sure you want to delete this user?"
            )
        ) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/users/${id}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(
                    data.error ||
                    "Unable to delete user"
                );

                return;
            }

            fetchUsers();
        } catch (error) {
            console.error(
                "Delete user error:",
                error
            );
        }
    };

    const toggleStatus = async (user) => {
        const newStatus =
            user.status === "Active"
                ? "Inactive"
                : "Active";

        try {
            const response = await fetch(
                `http://localhost:5000/api/users/${user.user_id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type":
                            "application/json"
                    },
                    body: JSON.stringify({
                        role_id: user.role_id,
                        first_name: user.first_name,
                        last_name: user.last_name,
                        email: user.email,
                        phone: user.phone || "",
                        department:
                            user.department || "",
                        job_title:
                            user.job_title || "",
                        status: newStatus
                    })
                }
            );

            if (!response.ok) {
                const data =
                    await response.json();

                alert(
                    data.error ||
                    "Unable to update status"
                );

                return;
            }

            fetchUsers();
        } catch (error) {
            console.error(
                "Status update error:",
                error
            );
        }
    };

    const openRoleEditor = (user) => {
        setRoleUser(user);

        setPermissions({
            inventoryOverrides:
                user.inventory_overrides ??
                true,
            financialReporting:
                user.financial_reporting ??
                false,
            userAuditing:
                user.user_auditing ??
                true
        });
    };

    const saveRolePermissions = async () => {
        if (!roleUser) return;

        try {
            const response = await fetch(
                `http://localhost:5000/api/users/${roleUser.user_id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type":
                            "application/json"
                    },
                    body: JSON.stringify({
                        role_id:
                            roleUser.role_id,
                        first_name:
                            roleUser.first_name,
                        last_name:
                            roleUser.last_name,
                        email:
                            roleUser.email,
                        phone:
                            roleUser.phone || "",
                        department:
                            roleUser.department || "",
                        job_title:
                            roleUser.job_title || "",
                        status:
                            roleUser.status,
                        inventory_overrides:
                            permissions.inventoryOverrides,
                        financial_reporting:
                            permissions.financialReporting,
                        user_auditing:
                            permissions.userAuditing
                    })
                }
            );

            if (!response.ok) {
                const data =
                    await response.json();

                alert(
                    data.error ||
                    "Unable to save permissions"
                );

                return;
            }

            setRoleUser(null);
            fetchUsers();
        } catch (error) {
            console.error(
                "Permission update error:",
                error
            );

            alert(
                "Unable to save permissions."
            );
        }
    };

    const filteredUsers = users.filter(
        (user) => {
            const value =
                `${user.first_name || ""} ${
                    user.last_name || ""
                } ${user.email || ""} ${
                    user.role_name || ""
                }`
                    .toLowerCase();

            return value.includes(
                search.toLowerCase()
            );
        }
    );

    const statistics = useMemo(() => {
        const activeUsers = users.filter(
            (user) =>
                user.status === "Active"
        );

        const admins = users.filter(
            (user) =>
                String(
                    user.role_name || ""
                ).toLowerCase() ===
                "administrator"
        );

        const pharmacists = users.filter(
            (user) =>
                String(
                    user.role_name || ""
                ).toLowerCase() ===
                "pharmacist"
        );

        const managers = users.filter(
            (user) =>
                String(
                    user.role_name || ""
                ).toLowerCase().includes("manager")
        );

        const pending = users.filter(
            (user) =>
                String(
                    user.status || ""
                ).toLowerCase() ===
                "pending"
        );

        return {
            active: activeUsers.length,
            admins: admins.length,
            pharmacists: pharmacists.length,
            managers: managers.length,
            pending: pending.length
        };
    }, [users]);

    const getInitials = (user) => {
        return `${user.first_name?.[0] || ""}${
            user.last_name?.[0] || ""
        }`.toUpperCase();
    };

    const getAvatarColor = (index) => {
        const colors = [
            "bg-blue-100 text-blue-600",
            "bg-emerald-100 text-emerald-600",
            "bg-slate-200 text-slate-600",
            "bg-violet-100 text-violet-600",
            "bg-amber-100 text-amber-600"
        ];

        return colors[index % colors.length];
    };

    const formatLastLogin = (user) => {
        if (
            user.last_login ||
            user.lastLogin
        ) {
            const date = new Date(
                user.last_login ||
                user.lastLogin
            );

            if (!Number.isNaN(date.getTime())) {
                return date.toLocaleDateString(
                    "en-US",
                    {
                        month: "short",
                        day: "numeric",
                        year: "numeric"
                    }
                );
            }
        }

        return "—";
    };

    return (
        <div className="min-h-screen bg-[#f7f9fc]">

            {/* USERS CONTENT ONLY */}

            <div className="mx-auto max-w-[1400px] px-6 py-6">

                {/* HEADER */}

                <div className="mb-7 flex items-center justify-between">

                    <div>
                        <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#1e293b]">
                            User Management
                        </h1>

                        <p className="mt-1 text-[13px] text-slate-500">
                            {statistics.active} Active Users currently on the platform
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            resetForm();
                            setShowForm(true);
                        }}
                        className="flex items-center gap-2 rounded-lg bg-[#00549a] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#00447d]"
                    >
                        <span className="text-[17px]">
                            +
                        </span>

                        Create New User
                    </button>

                </div>


                {/* STATISTICS */}

                <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">

                    <div className="flex h-[76px] items-center gap-4 rounded-xl border border-slate-100 bg-white px-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">

                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#00549a]">
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </svg>
                        </div>

                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                Admins
                            </p>

                            <p className="mt-0.5 text-[11px] font-bold text-slate-800">
                                {statistics.admins}
                            </p>
                        </div>

                    </div>


                    <div className="flex h-[76px] items-center gap-4 rounded-xl border border-slate-100 bg-white px-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">

                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500">
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <rect
                                    x="4"
                                    y="3"
                                    width="16"
                                    height="18"
                                    rx="2"
                                />

                                <path d="M8 8h8M8 12h8M8 16h5" />
                            </svg>
                        </div>

                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                Pharmacists
                            </p>

                            <p className="mt-0.5 text-[11px] font-bold text-slate-800">
                                {statistics.pharmacists}
                            </p>
                        </div>

                    </div>


                    <div className="flex h-[76px] items-center gap-4 rounded-xl border border-slate-100 bg-white px-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">

                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <circle
                                    cx="9"
                                    cy="8"
                                    r="3"
                                />

                                <circle
                                    cx="17"
                                    cy="9"
                                    r="2"
                                />

                                <path d="M3 21v-2a5 5 0 0 1 10 0v2" />
                                <path d="M14 19a4 4 0 0 1 7 0v2" />
                            </svg>
                        </div>

                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                Managers
                            </p>

                            <p className="mt-0.5 text-[11px] font-bold text-slate-800">
                                {statistics.managers}
                            </p>
                        </div>

                    </div>


                    <div className="flex h-[76px] items-center gap-4 rounded-xl border border-slate-100 bg-white px-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">

                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-400">
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <circle
                                    cx="12"
                                    cy="12"
                                    r="9"
                                />

                                <path d="M8 12h8" />
                            </svg>
                        </div>

                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                Pending
                            </p>

                            <p className="mt-0.5 text-[11px] font-bold text-slate-800">
                                {statistics.pending}
                            </p>
                        </div>

                    </div>

                </div>


                {/* TABLE CARD */}

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)]">

                    {/* TABLE HEADER */}

                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

                        <div>
                            <h2 className="text-[14px] font-semibold text-slate-800">
                                All Users
                            </h2>

                            <p className="mt-0.5 text-[11px] text-slate-400">
                                Manage system users and access
                            </p>
                        </div>

                        <div className="relative w-[280px]">

                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                width="15"
                                height="15"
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
                                placeholder="Search user directory..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(
                                        e.target.value
                                    )
                                }
                                className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-[12px] outline-none transition placeholder:text-slate-400 focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                            />

                        </div>

                    </div>


                    {/* TABLE */}

                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[900px] text-left">

                            <thead>
                                <tr className="border-b border-slate-100 bg-[#fafbfc]">

                                    <th className="px-5 py-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                        Profile
                                    </th>

                                    <th className="px-5 py-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                        Role
                                    </th>

                                    <th className="px-5 py-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                        Status
                                    </th>

                                    <th className="px-5 py-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                        Last Login
                                    </th>

                                    <th className="px-5 py-3 text-right text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                        Actions
                                    </th>

                                </tr>
                            </thead>


                            <tbody className="divide-y divide-slate-100">

                                {loading ? (

                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="px-5 py-14 text-center text-[11px] text-slate-400"
                                        >
                                            Loading users...
                                        </td>
                                    </tr>

                                ) : filteredUsers.length === 0 ? (

                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="px-5 py-14 text-center text-[11px] text-slate-400"
                                        >
                                            No users found.
                                        </td>
                                    </tr>

                                ) : (

                                    filteredUsers.map(
                                        (user, index) => (

                                            <tr
                                                key={
                                                    user.user_id
                                                }
                                                className="group transition hover:bg-slate-50/70"
                                            >

                                                {/* PROFILE */}

                                                <td className="px-5 py-3.5">

                                                    <div className="flex items-center gap-3">

                                                        <div
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${getAvatarColor(
                                                                index
                                                            )}`}
                                                        >
                                                            {getInitials(
                                                                user
                                                            )}
                                                        </div>

                                                        <div className="min-w-0">

                                                            <p className="truncate text-[12px] font-semibold text-slate-800">
                                                                {
                                                                    user.first_name
                                                                }{" "}
                                                                {
                                                                    user.last_name
                                                                }
                                                            </p>

                                                            <p className="mt-0.5 truncate text-[10px] text-slate-400">
                                                                {
                                                                    user.email
                                                                }
                                                            </p>

                                                        </div>

                                                    </div>

                                                </td>


                                                {/* ROLE */}

                                                <td className="px-5 py-3.5">

                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ${
                                                            String(
                                                                user.role_name ||
                                                                ""
                                                            ).toLowerCase() ===
                                                            "administrator"
                                                                ? "bg-blue-100 text-[#00549a]"
                                                                : String(
                                                                      user.role_name ||
                                                                      ""
                                                                  )
                                                                      .toLowerCase()
                                                                      .includes(
                                                                          "pharmac"
                                                                      )
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : "bg-indigo-100 text-indigo-700"
                                                        }`}
                                                    >
                                                        {
                                                            user.role_name
                                                        }
                                                    </span>

                                                </td>


                                                {/* STATUS */}

                                                <td className="px-5 py-3.5">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            toggleStatus(
                                                                user
                                                            )
                                                        }
                                                        className="flex items-center gap-2"
                                                        title="Toggle status"
                                                    >

                                                        <span
                                                            className={`relative inline-flex h-4 w-8 items-center rounded-full transition ${
                                                                user.status ===
                                                                "Active"
                                                                    ? "bg-[#00549a]"
                                                                    : "bg-slate-300"
                                                            }`}
                                                        >

                                                            <span
                                                                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition ${
                                                                    user.status ===
                                                                    "Active"
                                                                        ? "translate-x-4"
                                                                        : "translate-x-0.5"
                                                                }`}
                                                            />

                                                        </span>

                                                    </button>

                                                </td>


                                                {/* LAST LOGIN */}

                                                <td className="px-5 py-3.5">

                                                    <span className="text-[11px] text-slate-500">
                                                        {formatLastLogin(
                                                            user
                                                        )}
                                                    </span>

                                                </td>


                                                {/* ACTIONS */}

                                                <td className="px-5 py-3.5">

                                                    <div className="flex justify-end gap-1">

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                editUser(
                                                                    user
                                                                )
                                                            }
                                                            title="Edit user"
                                                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-blue-50 hover:text-[#00549a]"
                                                        >
                                                            <svg
                                                                width="15"
                                                                height="15"
                                                                viewBox="0 0 24 24"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                            >
                                                                <path d="M12 20h9" />
                                                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L8 18l-4 1 1-4Z" />
                                                            </svg>
                                                        </button>


                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openRoleEditor(
                                                                    user
                                                                )
                                                            }
                                                            title="Edit roles and permissions"
                                                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-blue-50 hover:text-[#00549a]"
                                                        >
                                                            <svg
                                                                width="15"
                                                                height="15"
                                                                viewBox="0 0 24 24"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                            >
                                                                <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                                                                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 1.7-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V22h-2.4v-.2a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.7-1.7.06-.06A1.7 1.7 0 0 0 8.46 17a1.7 1.7 0 0 0-1.56-1.03H6.7v-2.4h.2a1.7 1.7 0 0 0 1.56-1.03 1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.7-1.7.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 12.73 7.7V7.5h2.4v.2a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.7 1.7-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.03h.2v2.4h-.2A1.7 1.7 0 0 0 19.4 15Z" />
                                                            </svg>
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


                    {/* FOOTER */}

                    <div className="flex items-center justify-between border-t border-slate-100 bg-[#fafbfc] px-5 py-3">

                        <p className="text-[10px] text-slate-400">
                            Showing{" "}
                            <span className="font-semibold text-slate-500">
                                {filteredUsers.length}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-slate-500">
                                {users.length}
                            </span>{" "}
                            users
                        </p>

                        <div className="flex items-center gap-1">

                            <button className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-400">
                                ‹
                            </button>

                            <button className="flex h-7 w-7 items-center justify-center rounded bg-[#00549a] text-[10px] font-semibold text-white">
                                1
                            </button>

                            <button className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-[10px] text-slate-500 hover:bg-slate-50">
                                2
                            </button>

                            <button className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-[10px] text-slate-500 hover:bg-slate-50">
                                3
                            </button>

                            <button className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-400">
                                ›
                            </button>

                        </div>

                    </div>

                </div>

            </div>


            {/* ADD / EDIT USER MODAL */}

            {showForm && (

                <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/30 p-5 backdrop-blur-[1px]">

                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">

                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">

                            <div>
                                <h2 className="text-[16px] font-bold text-slate-800">
                                    {editingUser
                                        ? "Edit User"
                                        : "Create New User"}
                                </h2>

                                <p className="mt-0.5 text-[11px] text-slate-400">
                                    Manage user account information
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setShowForm(false);
                                    resetForm();
                                }}
                                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                ✕
                            </button>

                        </div>


                        <form
                            onSubmit={handleSubmit}
                            className="grid gap-4 p-6 md:grid-cols-2"
                        >

                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    First Name
                                </label>

                                <input
                                    name="first_name"
                                    value={
                                        form.first_name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    required
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Last Name
                                </label>

                                <input
                                    name="last_name"
                                    value={
                                        form.last_name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    required
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Email
                                </label>

                                <input
                                    name="email"
                                    type="email"
                                    value={form.email}
                                    onChange={
                                        handleChange
                                    }
                                    required
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Phone
                                </label>

                                <input
                                    name="phone"
                                    value={form.phone}
                                    onChange={
                                        handleChange
                                    }
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Role
                                </label>

                                <select
                                    name="role_id"
                                    value={
                                        form.role_id
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    required
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                >
                                    <option value="">
                                        Select Role
                                    </option>

                                    {roles.map(
                                        (role) => (
                                            <option
                                                key={
                                                    role.role_id
                                                }
                                                value={
                                                    role.role_id
                                                }
                                            >
                                                {
                                                    role.role_name
                                                }
                                            </option>
                                        )
                                    )}
                                </select>
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Status
                                </label>

                                <select
                                    name="status"
                                    value={
                                        form.status
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                >
                                    <option value="Active">
                                        Active
                                    </option>

                                    <option value="Inactive">
                                        Inactive
                                    </option>
                                </select>
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Department
                                </label>

                                <input
                                    name="department"
                                    value={
                                        form.department
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Job Title
                                </label>

                                <input
                                    name="job_title"
                                    value={
                                        form.job_title
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div className="md:col-span-2">
                                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                                    Password
                                </label>

                                <input
                                    name="password"
                                    type="password"
                                    placeholder={
                                        editingUser
                                            ? "Leave blank to keep current password"
                                            : "Enter password"
                                    }
                                    value={
                                        form.password
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    required={
                                        !editingUser
                                    }
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-[#00549a] focus:ring-2 focus:ring-blue-50"
                                />
                            </div>


                            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 md:col-span-2">

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowForm(false);
                                        resetForm();
                                    }}
                                    className="rounded-lg border border-slate-200 px-5 py-2.5 text-[12px] font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rounded-lg bg-[#00549a] px-5 py-2.5 text-[12px] font-semibold text-white hover:bg-[#00447d]"
                                >
                                    {editingUser
                                        ? "Update User"
                                        : "Create User"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}


            {/* EDIT USER ROLES PANEL */}

            {roleUser && (

                <div className="fixed inset-0 z-50 bg-slate-900/25">

                    <div className="absolute right-0 top-0 flex h-full w-full max-w-[390px] flex-col bg-white shadow-2xl">

                        {/* PANEL HEADER */}

                        <div className="border-b border-slate-200 px-6 py-4">

                            <div className="flex items-start justify-between">

                                <div>
                                    <h2 className="text-[15px] font-bold text-slate-800">
                                        Edit User Roles
                                    </h2>

                                    <p className="mt-1 text-[10px] text-slate-400">
                                        Adjust permissions for{" "}
                                        <span className="font-medium text-slate-500">
                                            Dr.{" "}
                                            {
                                                roleUser.first_name
                                            }{" "}
                                            {
                                                roleUser.last_name
                                            }
                                        </span>
                                    </p>
                                </div>

                                <button
                                    onClick={() =>
                                        setRoleUser(
                                            null
                                        )
                                    }
                                    className="text-slate-400 hover:text-slate-700"
                                >
                                    ✕
                                </button>

                            </div>

                        </div>


                        {/* PANEL CONTENT */}

                        <div className="flex-1 overflow-y-auto px-5 py-5">

                            {/* PRIMARY ROLE */}

                            <div className="mb-6">

                                <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-[#00549a]">
                                    Primary Role
                                </p>


                                <div className="space-y-2">

                                    {roles.map(
                                        (role) => {

                                            const selected =
                                                String(
                                                    role.role_id
                                                ) ===
                                                String(
                                                    roleUser.role_id
                                                );

                                            return (
                                                <div
                                                    key={
                                                        role.role_id
                                                    }
                                                    className={`flex items-center justify-between rounded-lg border px-3.5 py-3 transition ${
                                                        selected
                                                            ? "border-[#00549a] bg-blue-50/40"
                                                            : "border-slate-200"
                                                    }`}
                                                >

                                                    <div>
                                                        <p className="text-[11px] font-bold text-slate-700">
                                                            {
                                                                role.role_name
                                                            }
                                                        </p>

                                                        <p className="mt-1 text-[9px] leading-4 text-slate-400">
                                                            {String(
                                                                role.role_name
                                                            ).toLowerCase() ===
                                                            "administrator"
                                                                ? "Full system access, user management, and configuration."
                                                                : String(
                                                                      role.role_name
                                                                  )
                                                                      .toLowerCase()
                                                                      .includes(
                                                                          "pharmac"
                                                                      )
                                                                ? "Access to inventory, dispensing tools, and clinical reports."
                                                                : "Purchases, supplier management, and stock auditing."}
                                                        </p>
                                                    </div>

                                                    <span
                                                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                                            selected
                                                                ? "border-[#00549a] bg-[#00549a]"
                                                                : "border-slate-300"
                                                        }`}
                                                    >
                                                        {selected && (
                                                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                                        )}
                                                    </span>

                                                </div>
                                            );
                                        }
                                    )}

                                </div>

                            </div>


                            {/* FINE-GRAINED */}

                            <div>

                                <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-[#00549a]">
                                    Fine-grained Permissions
                                </p>


                                <div className="space-y-2">

                                    {/* INVENTORY */}

                                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-3 transition hover:border-blue-200">

                                        <div>
                                            <p className="text-[11px] font-semibold text-slate-700">
                                                Inventory Overrides
                                            </p>

                                            <p className="mt-1 text-[9px] text-slate-400">
                                                Allow manual adjustment of stock counts
                                            </p>
                                        </div>

                                        <input
                                            type="checkbox"
                                            checked={
                                                permissions.inventoryOverrides
                                            }
                                            onChange={(
                                                e
                                            ) =>
                                                setPermissions(
                                                    {
                                                        ...permissions,
                                                        inventoryOverrides:
                                                            e
                                                                .target
                                                                .checked
                                                    }
                                                )
                                            }
                                            className="h-4 w-4 accent-[#00549a]"
                                        />

                                    </label>


                                    {/* FINANCIAL */}

                                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-3 transition hover:border-blue-200">

                                        <div>
                                            <p className="text-[11px] font-semibold text-slate-700">
                                                Financial Reporting
                                            </p>

                                            <p className="mt-1 text-[9px] text-slate-400">
                                                Access to cost of goods and profit analysis
                                            </p>
                                        </div>

                                        <input
                                            type="checkbox"
                                            checked={
                                                permissions.financialReporting
                                            }
                                            onChange={(
                                                e
                                            ) =>
                                                setPermissions(
                                                    {
                                                        ...permissions,
                                                        financialReporting:
                                                            e
                                                                .target
                                                                .checked
                                                    }
                                                )
                                            }
                                            className="h-4 w-4 accent-[#00549a]"
                                        />

                                    </label>


                                    {/* AUDITING */}

                                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-3 transition hover:border-blue-200">

                                        <div>
                                            <p className="text-[11px] font-semibold text-slate-700">
                                                User Auditing
                                            </p>

                                            <p className="mt-1 text-[9px] text-slate-400">
                                                View access logs for all users in the system
                                            </p>
                                        </div>

                                        <input
                                            type="checkbox"
                                            checked={
                                                permissions.userAuditing
                                            }
                                            onChange={(
                                                e
                                            ) =>
                                                setPermissions(
                                                    {
                                                        ...permissions,
                                                        userAuditing:
                                                            e
                                                                .target
                                                                .checked
                                                    }
                                                )
                                            }
                                            className="h-4 w-4 accent-[#00549a]"
                                        />

                                    </label>

                                </div>

                            </div>

                        </div>


                        {/* PANEL FOOTER */}

                        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-4">

                            <button
                                onClick={() =>
                                    setRoleUser(
                                        null
                                    )
                                }
                                className="rounded-lg border border-slate-300 px-5 py-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={
                                    saveRolePermissions
                                }
                                className="rounded-lg bg-[#00549a] px-5 py-2.5 text-[11px] font-semibold text-white shadow-sm hover:bg-[#00447d]"
                            >
                                Save Changes
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
};

export default Users;