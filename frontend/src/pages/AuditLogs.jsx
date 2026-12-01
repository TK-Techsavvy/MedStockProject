import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../utils/api";


const AuditLogs = () => {

    const { user } = useAuth();

    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");


    // =========================================================
    // FETCH LOGIN AUDIT LOGS
    // =========================================================

    const fetchAuditLogs = async () => {

        setLoading(true);
        setError("");

        try {

            const token =
                localStorage.getItem("token");

            const response = await fetch(
                `${API_BASE_URL}/auth/audit-logs?limit=500`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.message ||
                    "Unable to load audit logs"
                );

            }


            setLogs(
                Array.isArray(data.data)
                    ? data.data
                    : []
            );

        } catch (err) {

            console.error(
                "Audit logs error:",
                err
            );

            setError(
                err.message ||
                "Unable to load audit logs"
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {

        fetchAuditLogs();

    }, []);


    // =========================================================
    // FILTER LOGS
    // =========================================================

    const filteredLogs = useMemo(() => {

        const query =
            search.trim().toLowerCase();


        return logs.filter((log) => {

            const status =
                log.attempt_status ||
                "FAILED";


            if (
                statusFilter !== "All" &&
                status !== statusFilter
            ) {

                return false;

            }


            if (!query) {
                return true;
            }


            const fullName = [
                log.first_name,
                log.last_name
            ]
                .filter(Boolean)
                .join(" ");


            return [

                fullName,
                log.email,
                log.user_email,
                log.role_name,
                log.action,
                status,
                log.failure_reason,
                log.ip_address,
                log.user_agent,
                log.device_info

            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(query);

        });

    }, [
        logs,
        search,
        statusFilter
    ]);


    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (value) => {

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


        return new Intl.DateTimeFormat(
            "en-ZA",
            {
                dateStyle: "short",
                timeStyle: "medium"
            }
        ).format(date);
    };


    // =========================================================
    // STATUS
    // =========================================================

    const getStatusClass = (status) => {

        if (
            status === "SUCCESS"
        ) {

            return "border border-[#b7e4c7] bg-[#edf9f1] text-[#16794c]";

        }


        if (
            status === "BLOCKED"
        ) {

            return "border border-[#f5d6a6] bg-[#fff7e8] text-[#a45b00]";

        }


        return "border border-[#f2c5ca] bg-[#fff1f2] text-[#c62839]";
    };


    const getStatusLabel = (status) => {

        if (
            status === "SUCCESS"
        ) {

            return "Successful";

        }


        if (
            status === "BLOCKED"
        ) {

            return "Blocked";

        }


        return "Failed";
    };


    // =========================================================
    // COUNTS
    // =========================================================

    const successCount =
        logs.filter(
            log =>
                log.attempt_status ===
                "SUCCESS"
        ).length;


    const failedCount =
        logs.filter(
            log =>
                log.attempt_status ===
                "FAILED"
        ).length;


    const blockedCount =
        logs.filter(
            log =>
                log.attempt_status ===
                "BLOCKED"
        ).length;


    // =========================================================
    // PAGE
    // =========================================================

    return (

        <div className="min-h-screen bg-[#f8fafc] p-5 text-[#17233c]">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                <div>

                    <h1 className="text-[18px] font-bold text-[#17233c]">
                        Login Audit Logs
                    </h1>

                    <p className="mt-1 text-[10px] text-[#7b8494]">
                        Review successful, failed and blocked login attempts recorded by MediStock.
                    </p>

                </div>


                <div className="flex items-center gap-2">

                    <div className="hidden rounded-[6px] border border-[#e1e7ef] bg-white px-3 py-2 sm:block">

                        <p className="text-[8px] uppercase tracking-[0.06em] text-[#98a2b3]">
                            Signed in as
                        </p>

                        <p className="mt-0.5 text-[9px] font-semibold text-[#17233c]">
                            {user?.firstName || "User"}{" "}
                            {user?.lastName || ""}
                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={fetchAuditLogs}
                        disabled={loading}
                        className="rounded-[6px] bg-[#00549a] px-4 py-2 text-[10px] font-semibold text-white transition hover:bg-[#00447e] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading
                            ? "Refreshing..."
                            : "Refresh Logs"}
                    </button>

                </div>

            </div>


            {/* =================================================
                SUMMARY
            ================================================= */}

            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

                <div className="rounded-[8px] border border-[#e1e7ef] bg-white p-4">

                    <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#8b95a7]">
                        Successful
                    </p>

                    <p className="mt-1 text-[20px] font-bold text-[#17233c]">
                        {successCount}
                    </p>

                </div>


                <div className="rounded-[8px] border border-[#e1e7ef] bg-white p-4">

                    <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#8b95a7]">
                        Failed
                    </p>

                    <p className="mt-1 text-[20px] font-bold text-[#17233c]">
                        {failedCount}
                    </p>

                </div>


                <div className="rounded-[8px] border border-[#e1e7ef] bg-white p-4">

                    <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#8b95a7]">
                        Blocked
                    </p>

                    <p className="mt-1 text-[20px] font-bold text-[#17233c]">
                        {blockedCount}
                    </p>

                </div>

            </div>


            {/* =================================================
                CONTROLS
            ================================================= */}

            <div className="mb-4 rounded-[8px] border border-[#e1e7ef] bg-white p-3">

                <div className="flex flex-col gap-2 sm:flex-row">

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                        placeholder="Search email, user, action, IP, device or reason..."
                        className="min-w-0 flex-1 rounded-[6px] border border-[#dfe5ed] bg-white px-3 py-2 text-[10px] text-[#17233c] outline-none focus:border-[#00549a]"
                    />


                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(
                                event.target.value
                            )
                        }
                        className="rounded-[6px] border border-[#dfe5ed] bg-white px-3 py-2 text-[10px] text-[#17233c] outline-none focus:border-[#00549a]"
                    >

                        <option value="All">
                            All Statuses
                        </option>

                        <option value="SUCCESS">
                            Successful
                        </option>

                        <option value="FAILED">
                            Failed
                        </option>

                        <option value="BLOCKED">
                            Blocked
                        </option>

                    </select>

                </div>

            </div>


            {/* =================================================
                TABLE
            ================================================= */}

            <div className="overflow-hidden rounded-[8px] border border-[#e1e7ef] bg-white">

                {loading ? (

                    <div className="px-5 py-10 text-center text-[10px] text-[#8b95a7]">
                        Loading audit logs...
                    </div>

                ) : error ? (

                    <div className="px-5 py-10 text-center">

                        <p className="text-[11px] font-semibold text-[#c62839]">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={fetchAuditLogs}
                            className="mt-3 rounded-[6px] bg-[#00549a] px-4 py-2 text-[10px] font-semibold text-white hover:bg-[#00447e]"
                        >
                            Try Again
                        </button>

                    </div>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="min-w-[1180px] w-full border-collapse">

                            <thead>

                                <tr className="border-b border-[#e8edf3] bg-[#f8fafc]">

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        Date / Time
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        User
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        Email
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        Action
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        Status
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        Reason
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        IP Address
                                    </th>

                                    <th className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.05em] text-[#7b8494]">
                                        Device / Browser
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {filteredLogs.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan="8"
                                            className="px-5 py-10 text-center text-[10px] text-[#8b95a7]"
                                        >
                                            No login audit records found.
                                        </td>

                                    </tr>

                                ) : (

                                    filteredLogs.map((log) => {

                                        const fullName = [
                                            log.first_name,
                                            log.last_name
                                        ]
                                            .filter(Boolean)
                                            .join(" ") ||
                                            "Unknown user";


                                        const status =
                                            log.attempt_status ||
                                            "FAILED";


                                        return (

                                            <tr
                                                key={log.audit_log_id}
                                                className="border-b border-[#edf1f5] last:border-b-0"
                                            >

                                                <td className="whitespace-nowrap px-3 py-3 text-[10px] text-[#667085]">
                                                    {formatDate(
                                                        log.action_time
                                                    )}
                                                </td>


                                                <td className="px-3 py-3">

                                                    <p className="text-[10px] font-semibold text-[#17233c]">
                                                        {fullName}
                                                    </p>

                                                    <p className="mt-0.5 text-[8px] text-[#8b95a7]">
                                                        {log.role_name ||
                                                            "Unknown role"}
                                                    </p>

                                                </td>


                                                <td className="px-3 py-3 text-[10px] text-[#667085]">
                                                    {log.email || "—"}
                                                </td>


                                                <td className="px-3 py-3">

                                                    <span className="rounded-[5px] border border-[#dfe5ed] px-2 py-1 text-[8px] font-semibold text-[#667085]">
                                                        {log.action || "—"}
                                                    </span>

                                                </td>


                                                <td className="px-3 py-3">

                                                    <span
                                                        className={`inline-flex rounded-full px-2 py-1 text-[8px] font-bold ${getStatusClass(status)}`}
                                                    >
                                                        {getStatusLabel(
                                                            status
                                                        )}
                                                    </span>

                                                </td>


                                                <td className="px-3 py-3 text-[9px] text-[#667085]">
                                                    {log.failure_reason ||
                                                        "—"}
                                                </td>


                                                <td className="px-3 py-3 font-mono text-[9px] text-[#667085]">
                                                    {log.ip_address || "—"}
                                                </td>


                                                <td className="px-3 py-3">

                                                    <p className="text-[9px] font-semibold text-[#667085]">
                                                        {log.device_info ||
                                                            "Unknown"}
                                                    </p>

                                                    <p
                                                        className="mt-0.5 max-w-[240px] truncate text-[8px] text-[#98a2b3]"
                                                        title={
                                                            log.user_agent ||
                                                            ""
                                                        }
                                                    >
                                                        {log.user_agent ||
                                                            "No user-agent recorded"}
                                                    </p>

                                                </td>

                                            </tr>

                                        );

                                    })

                                )}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>


            {/* =================================================
                FOOTER NOTE
            ================================================= */}

            <p className="mt-3 text-[9px] text-[#98a2b3]">
                Showing {filteredLogs.length} of {logs.length} recorded login attempts. Access is limited to administrators and auditors.
            </p>

        </div>
    );
};


export default AuditLogs;