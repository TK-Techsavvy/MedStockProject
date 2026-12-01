import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../utils/api";

const API_BASE = API_BASE_URL;

const Settings = () => {
    const { user, changeTheme } = useAuth();

    const [settings, setSettings] = useState({
        theme: "Light",
        language: "English",
        timezone: "Africa/Johannesburg",
        date_format: "DD/MM/YYYY",
        email_notifications: true,
        push_notifications: true,
        session_timeout: 30
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // ============================================================
    // EDITABLE PROFILE
    // ============================================================

    const [profileName, setProfileName] = useState(
        user?.fullName ||
        user?.name ||
        [user?.first_name, user?.last_name]
            .filter(Boolean)
            .join(" ") ||
        "Dr. TR Mokwena"
    );

    const [currentUserData, setCurrentUserData] =
        useState(null);

    // Extra interface controls
    const [expiryNotifications, setExpiryNotifications] =
        useState(true);

    const [weeklyReports, setWeeklyReports] =
        useState(false);

    const [twoFactor, setTwoFactor] =
        useState(true);

    const [accentColor, setAccentColor] =
        useState(
            localStorage.getItem("medistock_accent") ||
            "#00549a"
        );

    const [showPasswordModal, setShowPasswordModal] =
        useState(false);

    const [showSessionsModal, setShowSessionsModal] =
        useState(false);

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [changingPassword, setChangingPassword] =
        useState(false);

    // ============================================================
    // GET CURRENT USER ID
    // ============================================================

    const getUserId = () => {
        return (
            user?.userId ||
            user?.user_id ||
            user?.id ||
            localStorage.getItem("user_id")
        );
    };

    // ============================================================
    // LOAD USER INFORMATION
    // ============================================================

    useEffect(() => {

        const userId = getUserId();

        if (!userId) {
            return;
        }

        const fetchCurrentUser = async () => {

            try {

                const response = await fetch(
                    `${API_BASE}/users`
                );

                if (!response.ok) {
                    throw new Error(
                        "Unable to load user information"
                    );
                }

                const users =
                    await response.json();

                const usersArray =
                    Array.isArray(users)
                        ? users
                        : users.users || [];

                const loggedInUser =
                    usersArray.find(
                        (item) =>
                            Number(item.user_id) ===
                            Number(userId)
                    );

                if (loggedInUser) {

                    setCurrentUserData(
                        loggedInUser
                    );

                    const name = [
                        loggedInUser.first_name,
                        loggedInUser.last_name
                    ]
                        .filter(Boolean)
                        .join(" ");

                    if (name) {
                        setProfileName(name);
                    }

                }

            } catch (error) {

                console.error(
                    "Current user error:",
                    error
                );

            }

        };

        fetchCurrentUser();

    }, [user]);

    // ============================================================
    // LOAD SETTINGS
    // ============================================================

    useEffect(() => {

        const userId = getUserId();

        if (!userId) {
            setLoading(false);
            return;
        }

        const fetchSettings = async () => {

            try {

                const response = await fetch(
                    `${API_BASE}/settings/${userId}`
                );

                if (!response.ok) {
                    throw new Error(
                        "Unable to load settings"
                    );
                }

                const data =
                    await response.json();

                if (
                    data.success &&
                    data.settings
                ) {

                    const loadedSettings = {

                        theme:
                            data.settings.theme === "Dark"
                                ? "Dark"
                                : "Light",

                        language:
                            data.settings.language ||
                            "English",

                        timezone:
                            data.settings.timezone ||
                            "Africa/Johannesburg",

                        date_format:
                            data.settings.date_format ||
                            "DD/MM/YYYY",

                        email_notifications:
                            data.settings
                                .email_notifications ??
                            true,

                        push_notifications:
                            data.settings
                                .push_notifications ??
                            true,

                        session_timeout:
                            data.settings
                                .session_timeout ||
                            30
                    };

                    setSettings(
                        loadedSettings
                    );

                    changeTheme(
                        loadedSettings.theme
                    );
                }

            } catch (error) {

                console.error(
                    "Settings error:",
                    error
                );

            } finally {

                setLoading(false);

            }
        };

        fetchSettings();

    }, [user, changeTheme]);

    // ============================================================
    // UPDATE PROFILE NAME WHEN AUTH USER CHANGES
    // ============================================================

    useEffect(() => {

        const currentName =
            user?.fullName ||
            user?.name ||
            [
                user?.first_name,
                user?.last_name
            ]
                .filter(Boolean)
                .join(" ");

        if (
            currentName &&
            !currentUserData
        ) {
            setProfileName(
                currentName
            );
        }

    }, [user, currentUserData]);

    // ============================================================
    // HANDLE SETTINGS CHANGE
    // ============================================================

    const handleChange = (e) => {

        const {
            name,
            value,
            type,
            checked
        } = e.target;

        let newValue = value;

        if (type === "checkbox") {
            newValue = checked;
        }

        if (
            name === "session_timeout"
        ) {
            newValue = Number(value);
        }

        setSettings(
            (previousSettings) => ({
                ...previousSettings,
                [name]: newValue
            })
        );

        if (name === "theme") {
            changeTheme(value);
        }
    };

    // ============================================================
    // SAVE SETTINGS
    // ============================================================

    const saveSettings = async () => {

        const userId = getUserId();

        if (!userId) {

            alert(
                "You must be logged in to save settings."
            );

            return;
        }

        const trimmedName =
            profileName.trim();

        if (!trimmedName) {

            alert(
                "Full Name cannot be empty."
            );

            return;
        }

        // ========================================================
        // SPLIT FULL NAME
        // ========================================================

        const nameParts =
            trimmedName.split(/\s+/);

        const firstName =
            nameParts.shift() || "";

        const lastName =
            nameParts.join(" ");

        if (!firstName) {

            alert(
                "Please enter a valid full name."
            );

            return;
        }

        // ========================================================
        // GET USER INFORMATION FROM DATABASE
        // ========================================================

        let userInformation =
            currentUserData;

        try {

            setSaving(true);

            if (!userInformation) {

                const userResponse =
                    await fetch(
                        `${API_BASE}/users`
                    );

                if (!userResponse.ok) {

                    throw new Error(
                        "Unable to retrieve your current user information."
                    );
                }

                const users =
                    await userResponse.json();

                const usersArray =
                    Array.isArray(users)
                        ? users
                        : users.users || [];

                userInformation =
                    usersArray.find(
                        (item) =>
                            Number(
                                item.user_id
                            ) ===
                            Number(userId)
                    );

            }

            // ====================================================
            // MAKE SURE USER EXISTS
            // ====================================================

            if (!userInformation) {

                throw new Error(
                    "Your user account could not be found."
                );
            }

            // ====================================================
            // REQUIRED USER INFORMATION
            // ====================================================

            const roleId =
                userInformation.role_id ||
                user?.role_id ||
                user?.roleId;

            const email =
                userInformation.email ||
                user?.email ||
                user?.emailAddress ||
                "";

            if (!roleId) {

                throw new Error(
                    "Your user role could not be determined."
                );
            }

            if (!email) {

                throw new Error(
                    "Your email address could not be determined."
                );
            }

            // ====================================================
            // UPDATE USER PROFILE
            // ====================================================

            const userResponse =
                await fetch(
                    `${API_BASE}/users/${userId}`,
                    {
                        method: "PUT",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            role_id:
                                Number(
                                    roleId
                                ),

                            first_name:
                                firstName,

                            last_name:
                                lastName,

                            email:
                                email,

                            phone:
                                userInformation.phone ||
                                "",

                            department:
                                userInformation.department ||
                                "",

                            job_title:
                                userInformation.job_title ||
                                "",

                            status:
                                userInformation.status ||
                                "Active",

                            profile_image:
                                userInformation.profile_image ||
                                ""
                        })
                    }
                );

            const userData =
                await userResponse.json();

            if (!userResponse.ok) {

                throw new Error(
                    userData.error ||
                    userData.details ||
                    "Failed to update your profile."
                );
            }

            // ====================================================
            // UPDATE CURRENT USER STATE
            // ====================================================

            if (userData.user) {

                setCurrentUserData(
                    userData.user
                );
            }

            // ====================================================
            // SAVE SYSTEM SETTINGS
            // ====================================================

            const settingsResponse =
                await fetch(
                    `${API_BASE}/settings/${userId}`,
                    {
                        method: "PUT",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            theme:
                                settings.theme,

                            language:
                                settings.language,

                            timezone:
                                settings.timezone,

                            date_format:
                                settings.date_format,

                            email_notifications:
                                settings.email_notifications,

                            push_notifications:
                                settings.push_notifications,

                            session_timeout:
                                Number(
                                    settings.session_timeout
                                )
                        })
                    }
                );

            const settingsData =
                await settingsResponse.json();

            if (!settingsResponse.ok) {

                throw new Error(
                    settingsData.details ||
                    settingsData.error ||
                    "Failed to save system settings."
                );
            }

            // ====================================================
            // UPDATE SETTINGS STATE
            // ====================================================

            if (
                settingsData.settings
            ) {

                const savedSettings = {

                    theme:
                        settingsData.settings.theme === "Dark"
                            ? "Dark"
                            : "Light",

                    language:
                        settingsData
                            .settings
                            .language ||
                        "English",

                    timezone:
                        settingsData
                            .settings
                            .timezone ||
                        "Africa/Johannesburg",

                    date_format:
                        settingsData
                            .settings
                            .date_format ||
                        "DD/MM/YYYY",

                    email_notifications:
                        settingsData
                            .settings
                            .email_notifications ??
                        true,

                    push_notifications:
                        settingsData
                            .settings
                            .push_notifications ??
                        true,

                    session_timeout:
                        settingsData
                            .settings
                            .session_timeout ||
                        30
                };

                setSettings(
                    savedSettings
                );

                changeTheme(
                    savedSettings.theme
                );
            }

            // ====================================================
            // UPDATE LOCAL USER INFORMATION
            // ====================================================

            const storedUser =
                localStorage.getItem(
                    "user"
                );

            if (storedUser) {

                try {

                    const parsedUser =
                        JSON.parse(
                            storedUser
                        );

                    const updatedUser = {

                        ...parsedUser,

                        fullName:
                            trimmedName,

                        name:
                            trimmedName,

                        first_name:
                            firstName,

                        last_name:
                            lastName,

                        email:
                            email,

                        role_id:
                            Number(
                                roleId
                            )
                    };

                    localStorage.setItem(
                        "user",
                        JSON.stringify(
                            updatedUser
                        )
                    );

                } catch (
                    storageError
                ) {

                    console.error(
                        "Unable to update local user:",
                        storageError
                    );
                }
            }

            // ====================================================
            // ALSO STORE USER ID
            // ====================================================

            localStorage.setItem(
                "user_id",
                String(userId)
            );

            // ====================================================
            // SAVE INTERFACE SETTINGS
            // ====================================================

            localStorage.setItem(
                "medistock_expiry_notifications",
                String(
                    expiryNotifications
                )
            );

            localStorage.setItem(
                "medistock_weekly_reports",
                String(
                    weeklyReports
                )
            );

            localStorage.setItem(
                "medistock_two_factor",
                String(
                    twoFactor
                )
            );

            localStorage.setItem(
                "medistock_accent",
                accentColor
            );

            // ====================================================
            // SUCCESS
            // ====================================================

            alert(
                "Settings saved successfully."
            );

        } catch (error) {

            console.error(
                "Save settings error:",
                error
            );

            alert(
                `Unable to save settings.\n\n${error.message}`
            );

        } finally {

            setSaving(false);

        }
    };

    // ============================================================
    // LOAD LOCAL INTERFACE SETTINGS
    // ============================================================

    useEffect(() => {

        const savedExpiry =
            localStorage.getItem(
                "medistock_expiry_notifications"
            );

        const savedWeekly =
            localStorage.getItem(
                "medistock_weekly_reports"
            );

        const savedTwoFactor =
            localStorage.getItem(
                "medistock_two_factor"
            );

        if (
            savedExpiry !== null
        ) {

            setExpiryNotifications(
                savedExpiry === "true"
            );
        }

        if (
            savedWeekly !== null
        ) {

            setWeeklyReports(
                savedWeekly === "true"
            );
        }

        if (
            savedTwoFactor !== null
        ) {

            setTwoFactor(
                savedTwoFactor === "true"
            );
        }

    }, []);

    // ============================================================
    // CHANGE PASSWORD
    // ============================================================

    const handlePasswordChange =
        async () => {

            if (
                !passwordData.currentPassword ||
                !passwordData.newPassword ||
                !passwordData.confirmPassword
            ) {

                alert(
                    "Please complete all password fields."
                );

                return;
            }

            if (
                passwordData.newPassword !==
                passwordData.confirmPassword
            ) {

                alert(
                    "New passwords do not match."
                );

                return;
            }

            if (
                passwordData.newPassword.length <
                6
            ) {

                alert(
                    "The new password must contain at least 6 characters."
                );

                return;
            }

            const userId =
                getUserId();

            if (!userId) {

                alert(
                    "Unable to determine the current user."
                );

                return;
            }

            try {

                setChangingPassword(
                    true
                );

                const response =
                    await fetch(
                        `${API_BASE}/users/${userId}/password`,
                        {
                            method: "PUT",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({

                                current_password:
                                    passwordData.currentPassword,

                                new_password:
                                    passwordData.newPassword
                            })
                        }
                    );

                const data =
                    await response.json();

                if (!response.ok) {

                    throw new Error(
                        data.error ||
                        data.details ||
                        "Failed to change password"
                    );
                }

                alert(
                    "Password changed successfully."
                );

                setPasswordData({

                    currentPassword:
                        "",

                    newPassword:
                        "",

                    confirmPassword:
                        ""
                });

                setShowPasswordModal(
                    false
                );

            } catch (error) {

                console.error(
                    "Password change error:",
                    error
                );

                alert(
                    error.message ||
                    "Unable to change password."
                );

            } finally {

                setChangingPassword(
                    false
                );
            }
        };

    // ============================================================
    // ACCENT COLOR
    // ============================================================

    const handleAccentChange =
        (color) => {

            setAccentColor(
                color
            );

            localStorage.setItem(
                "medistock_accent",
                color
            );

            document.documentElement.style.setProperty(
                "--medistock-accent",
                color
            );
        };

    // ============================================================
    // LOADING
    // ============================================================

    if (loading) {

        return (

            <div className="flex min-h-[70vh] w-full items-center justify-center bg-[#f8faff]">

                <p className="text-[11px] text-slate-500">
                    Loading settings...
                </p>

            </div>
        );
    }

    // ============================================================
    // USER INFORMATION
    // ============================================================

    const fullName =
        profileName ||
        "Dr. TR Mokwena";

    const email =
        currentUserData?.email ||
        user?.email ||
        user?.emailAddress ||
        "tr.mokwena@medistock.io";

    const roleName =
        currentUserData?.role_name ||
        user?.role_name ||
        user?.role ||
        "Administrator";

    const initials =
        fullName
            .split(" ")
            .filter(Boolean)
            .map((word) =>
                word.charAt(0)
            )
            .join("")
            .substring(0, 2)
            .toUpperCase() ||
        "TR";

    return (

        <div className="min-h-full w-full bg-[#f8faff]">

            <div className="w-full px-5 py-5 md:px-6">

                <div className="mx-auto w-full max-w-5xl">

                    {/* ==================================================
                        HEADER
                    ================================================== */}

                    <div className="mb-5">

                        <h1 className="text-xl font-bold text-slate-800">
                            Settings
                        </h1>

                        <p className="mt-1 text-[11px] text-slate-500">
                            Manage your account, notifications, and system preferences.
                        </p>

                    </div>

                    {/* ==================================================
                        TOP CONTENT
                    ================================================== */}

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.8fr]">

                        {/* ==================================================
                            PROFILE
                        ================================================== */}

                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                            <div className="flex flex-col items-center">

                                <div
                                    className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold"
                                    style={{
                                        color: accentColor
                                    }}
                                >
                                    {initials}
                                </div>

                                <h2 className="mt-2 text-xs font-semibold text-slate-800">
                                    {fullName}
                                </h2>

                                <p className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">
                                    {roleName}
                                </p>

                            </div>

                            <div className="my-4 border-t border-slate-100" />

                            {/* ==================================================
                                EDITABLE FULL NAME
                            ================================================== */}

                            <div>

                                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Full Name
                                </label>

                                <input
                                    type="text"
                                    value={
                                        profileName
                                    }
                                    onChange={(e) =>
                                        setProfileName(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter your full name"
                                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[11px] text-slate-700 outline-none transition focus:border-[#00549a] focus:ring-1 focus:ring-[#00549a]/20"
                                />

                            </div>

                            <div className="mt-3">

                                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    value={
                                        email
                                    }
                                    readOnly
                                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[11px] text-slate-700 outline-none"
                                />

                            </div>

                            <div className="mt-3">

                                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Role
                                </label>

                                <span
                                    className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold"
                                    style={{
                                        color: accentColor
                                    }}
                                >
                                    {roleName}
                                </span>

                            </div>

                            <button
                                type="button"
                                onClick={
                                    saveSettings
                                }
                                disabled={
                                    saving
                                }
                                className="mt-4 h-9 w-full rounded-full text-[11px] font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                                style={{
                                    backgroundColor:
                                        accentColor
                                }}
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save Changes"}
                            </button>

                        </div>

                        {/* ==================================================
                            RIGHT SIDE
                        ================================================== */}

                        <div className="space-y-4">

                            {/* ==================================================
                                NOTIFICATIONS
                            ================================================== */}

                            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                                <h2 className="text-xs font-semibold text-slate-800">
                                    Notification Preferences
                                </h2>

                                <div className="mt-2">

                                    {/* EMAIL */}

                                    <div className="flex items-center justify-between border-b border-slate-100 py-3">

                                        <div>

                                            <p className="text-[11px] font-semibold text-slate-700">
                                                Email Alerts
                                            </p>

                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Get notified by email for critical events.
                                            </p>

                                        </div>

                                        <label className="relative inline-flex cursor-pointer">

                                            <input
                                                type="checkbox"
                                                name="email_notifications"
                                                checked={
                                                    settings.email_notifications
                                                }
                                                onChange={
                                                    handleChange
                                                }
                                                className="peer sr-only"
                                            />

                                            <span className="h-3 w-6 rounded-full bg-slate-300 transition peer-checked:bg-[#00549a]" />

                                            <span className="absolute left-[2px] top-[2px] h-2 w-2 rounded-full bg-white transition peer-checked:translate-x-3" />

                                        </label>

                                    </div>

                                    {/* LOW STOCK */}

                                    <div className="flex items-center justify-between border-b border-slate-100 py-3">

                                        <div>

                                            <p className="text-[11px] font-semibold text-slate-700">
                                                Low Stock Alerts
                                            </p>

                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Alert when inventory falls below reorder point.
                                            </p>

                                        </div>

                                        <label className="relative inline-flex cursor-pointer">

                                            <input
                                                type="checkbox"
                                                name="push_notifications"
                                                checked={
                                                    settings.push_notifications
                                                }
                                                onChange={
                                                    handleChange
                                                }
                                                className="peer sr-only"
                                            />

                                            <span className="h-3 w-6 rounded-full bg-slate-300 peer-checked:bg-[#00549a]" />

                                            <span className="absolute left-[2px] top-[2px] h-2 w-2 rounded-full bg-white transition peer-checked:translate-x-3" />

                                        </label>

                                    </div>

                                    {/* EXPIRY */}

                                    <div className="flex items-center justify-between border-b border-slate-100 py-3">

                                        <div>

                                            <p className="text-[11px] font-semibold text-slate-700">
                                                Expiry Notifications
                                            </p>

                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Warn before medicines approach expiry.
                                            </p>

                                        </div>

                                        <label className="relative inline-flex cursor-pointer">

                                            <input
                                                type="checkbox"
                                                checked={
                                                    expiryNotifications
                                                }
                                                onChange={(e) =>
                                                    setExpiryNotifications(
                                                        e.target.checked
                                                    )
                                                }
                                                className="peer sr-only"
                                            />

                                            <span className="h-3 w-6 rounded-full bg-slate-300 peer-checked:bg-[#00549a]" />

                                            <span className="absolute left-[2px] top-[2px] h-2 w-2 rounded-full bg-white transition peer-checked:translate-x-3" />

                                        </label>

                                    </div>

                                    {/* WEEKLY */}

                                    <div className="flex items-center justify-between py-3">

                                        <div>

                                            <p className="text-[11px] font-semibold text-slate-700">
                                                Weekly Summary Reports
                                            </p>

                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Receive a weekly inventory digest email.
                                            </p>

                                        </div>

                                        <label className="relative inline-flex cursor-pointer">

                                            <input
                                                type="checkbox"
                                                checked={
                                                    weeklyReports
                                                }
                                                onChange={(e) =>
                                                    setWeeklyReports(
                                                        e.target.checked
                                                    )
                                                }
                                                className="peer sr-only"
                                            />

                                            <span className="h-3 w-6 rounded-full bg-slate-300 peer-checked:bg-[#00549a]" />

                                            <span className="absolute left-[2px] top-[2px] h-2 w-2 rounded-full bg-white transition peer-checked:translate-x-3" />

                                        </label>

                                    </div>

                                </div>

                            </div>

                            {/* ==================================================
                                SECURITY
                            ================================================== */}

                            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                                <h2 className="text-xs font-semibold text-slate-800">
                                    Security
                                </h2>

                                {/* PASSWORD */}

                                <div className="flex items-center justify-between border-b border-slate-100 py-3">

                                    <div>

                                        <p className="text-[11px] font-semibold text-slate-700">
                                            Password
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                            Last changed 3 months ago
                                        </p>

                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPasswordModal(
                                                true
                                            )
                                        }
                                        className="rounded-md border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-600 transition hover:border-[#00549a] hover:text-[#00549a]"
                                    >
                                        Change Password
                                    </button>

                                </div>

                                {/* TWO FACTOR */}

                                <div className="flex items-center justify-between border-b border-slate-100 py-3">

                                    <div>

                                        <p className="text-[11px] font-semibold text-slate-700">
                                            Two-Factor Authentication
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                            Add an extra layer of security to your account.
                                        </p>

                                    </div>

                                    <label className="relative inline-flex cursor-pointer">

                                        <input
                                            type="checkbox"
                                            checked={
                                                twoFactor
                                            }
                                            onChange={(e) =>
                                                setTwoFactor(
                                                    e.target.checked
                                                )
                                            }
                                            className="peer sr-only"
                                        />

                                        <span className="h-3 w-6 rounded-full bg-slate-300 peer-checked:bg-[#00549a]" />

                                        <span className="absolute left-[2px] top-[2px] h-2 w-2 rounded-full bg-white transition peer-checked:translate-x-3" />

                                    </label>

                                </div>

                                {/* ACTIVE SESSIONS */}

                                <div className="flex items-center justify-between pt-3">

                                    <div>

                                        <p className="text-[11px] font-semibold text-slate-700">
                                            Active Sessions
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                            2 devices currently signed in
                                        </p>

                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowSessionsModal(
                                                true
                                            )
                                        }
                                        className="text-[11px] font-semibold transition hover:underline"
                                        style={{
                                            color: accentColor
                                        }}
                                    >
                                        Manage
                                    </button>

                                </div>

                            </div>

                        </div>

                    </div>

                    {/* ==================================================
                        APPEARANCE
                    ================================================== */}

                    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                        <h2 className="text-xs font-semibold text-slate-800">
                            Appearance
                        </h2>

                        {/* THEME */}

                        <div className="mt-4">

                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Theme
                            </p>

                            <div className="inline-flex rounded-md bg-slate-100 p-0.5">

                                {/* LIGHT */}

                                <button
                                    type="button"
                                    onClick={() => {

                                        setSettings(
                                            (prev) => ({
                                                ...prev,
                                                theme: "Light"
                                            })
                                        );

                                        changeTheme(
                                            "Light"
                                        );
                                    }}
                                    className={`rounded px-3 py-1.5 text-[11px] font-medium ${
                                        settings.theme ===
                                        "Light"
                                            ? "bg-white text-slate-700 shadow-sm"
                                            : "text-slate-400"
                                    }`}
                                >
                                    Light
                                </button>

                                {/* DARK */}

                                <button
                                    type="button"
                                    onClick={() => {

                                        setSettings(
                                            (prev) => ({
                                                ...prev,
                                                theme: "Dark"
                                            })
                                        );

                                        changeTheme(
                                            "Dark"
                                        );
                                    }}
                                    className={`rounded px-3 py-1.5 text-[11px] font-medium ${
                                        settings.theme ===
                                        "Dark"
                                            ? "bg-white text-slate-700 shadow-sm"
                                            : "text-slate-400"
                                    }`}
                                >
                                    Dark
                                </button>



                            </div>

                        </div>

                        {/* ACCENT COLOR */}

                        <div className="mt-4">

                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Accent Color
                            </p>

                            <div className="flex items-center gap-3">

                                {/* BLUE */}

                                <button
                                    type="button"
                                    aria-label="Blue accent"
                                    onClick={() =>
                                        handleAccentChange(
                                            "#00549a"
                                        )
                                    }
                                    className={`flex h-5 w-5 items-center justify-center rounded-full bg-[#00549a] text-[11px] text-white ${
                                        accentColor ===
                                        "#00549a"
                                            ? "ring-2 ring-[#00549a] ring-offset-2"
                                            : ""
                                    }`}
                                >
                                    {accentColor ===
                                        "#00549a" &&
                                        "✓"}
                                </button>

                                {/* GREEN */}

                                <button
                                    type="button"
                                    aria-label="Green accent"
                                    onClick={() =>
                                        handleAccentChange(
                                            "#008f5a"
                                        )
                                    }
                                    className={`h-3.5 w-3.5 rounded-full bg-[#008f5a] ${
                                        accentColor ===
                                        "#008f5a"
                                            ? "ring-2 ring-[#008f5a] ring-offset-2"
                                            : ""
                                    }`}
                                />

                                {/* RED */}

                                <button
                                    type="button"
                                    aria-label="Red accent"
                                    onClick={() =>
                                        handleAccentChange(
                                            "#d62839"
                                        )
                                    }
                                    className={`h-3.5 w-3.5 rounded-full bg-[#d62839] ${
                                        accentColor ===
                                        "#d62839"
                                            ? "ring-2 ring-[#d62839] ring-offset-2"
                                            : ""
                                    }`}
                                />

                                {/* PURPLE */}

                                <button
                                    type="button"
                                    aria-label="Purple accent"
                                    onClick={() =>
                                        handleAccentChange(
                                            "#673ab7"
                                        )
                                    }
                                    className={`h-3.5 w-3.5 rounded-full bg-[#673ab7] ${
                                        accentColor ===
                                        "#673ab7"
                                            ? "ring-2 ring-[#673ab7] ring-offset-2"
                                            : ""
                                    }`}
                                />

                                {/* ORANGE */}

                                <button
                                    type="button"
                                    aria-label="Orange accent"
                                    onClick={() =>
                                        handleAccentChange(
                                            "#e98300"
                                        )
                                    }
                                    className={`h-3.5 w-3.5 rounded-full bg-[#e98300] ${
                                        accentColor ===
                                        "#e98300"
                                            ? "ring-2 ring-[#e98300] ring-offset-2"
                                            : ""
                                    }`}
                                />

                            </div>

                        </div>

                    </div>

                </div>

            </div>

            {/* ============================================================
                CHANGE PASSWORD MODAL
            ============================================================ */}

            {showPasswordModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">

                    <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">

                        <div className="flex items-center justify-between">

                            <h2 className="text-sm font-semibold text-slate-800">
                                Change Password
                            </h2>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPasswordModal(
                                        false
                                    )
                                }
                                className="text-lg text-slate-400 hover:text-slate-700"
                            >
                                ×
                            </button>

                        </div>

                        <div className="mt-4 space-y-3">

                            <div>

                                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                                    Current Password
                                </label>

                                <input
                                    type="password"
                                    value={
                                        passwordData.currentPassword
                                    }
                                    onChange={(e) =>
                                        setPasswordData(
                                            (prev) => ({
                                                ...prev,
                                                currentPassword:
                                                    e.target.value
                                            })
                                        )
                                    }
                                    className="h-9 w-full rounded-md border border-slate-300 px-3 text-[11px] outline-none focus:border-[#00549a]"
                                />

                            </div>

                            <div>

                                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                                    New Password
                                </label>

                                <input
                                    type="password"
                                    value={
                                        passwordData.newPassword
                                    }
                                    onChange={(e) =>
                                        setPasswordData(
                                            (prev) => ({
                                                ...prev,
                                                newPassword:
                                                    e.target.value
                                            })
                                        )
                                    }
                                    className="h-9 w-full rounded-md border border-slate-300 px-3 text-[11px] outline-none focus:border-[#00549a]"
                                />

                            </div>

                            <div>

                                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                                    Confirm New Password
                                </label>

                                <input
                                    type="password"
                                    value={
                                        passwordData.confirmPassword
                                    }
                                    onChange={(e) =>
                                        setPasswordData(
                                            (prev) => ({
                                                ...prev,
                                                confirmPassword:
                                                    e.target.value
                                            })
                                        )
                                    }
                                    className="h-9 w-full rounded-md border border-slate-300 px-3 text-[11px] outline-none focus:border-[#00549a]"
                                />

                            </div>

                        </div>

                        <div className="mt-5 flex justify-end gap-2">

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPasswordModal(
                                        false
                                    )
                                }
                                className="rounded-md border border-slate-300 px-4 py-2 text-[11px] text-slate-600"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={
                                    handlePasswordChange
                                }
                                disabled={
                                    changingPassword
                                }
                                className="rounded-md bg-[#00549a] px-4 py-2 text-[11px] font-semibold text-white disabled:opacity-50"
                            >
                                {changingPassword
                                    ? "Changing..."
                                    : "Change Password"}
                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* ============================================================
                ACTIVE SESSIONS MODAL
            ============================================================ */}

            {showSessionsModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">

                    <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">

                        <div className="flex items-center justify-between">

                            <h2 className="text-sm font-semibold text-slate-800">
                                Active Sessions
                            </h2>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowSessionsModal(
                                        false
                                    )
                                }
                                className="text-lg text-slate-400 hover:text-slate-700"
                            >
                                ×
                            </button>

                        </div>

                        <div className="mt-4 space-y-3">

                            <div className="rounded-lg border border-slate-200 p-3">

                                <div className="flex items-center justify-between">

                                    <div>

                                        <p className="text-[11px] font-semibold text-slate-700">
                                            Current Device
                                        </p>

                                        <p className="mt-1 text-[11px] text-slate-400">
                                            Windows • Chrome
                                        </p>

                                    </div>

                                    <span className="rounded-full bg-green-50 px-2 py-1 text-[11px] font-semibold text-green-600">
                                        Active
                                    </span>

                                </div>

                            </div>

                            <div className="rounded-lg border border-slate-200 p-3">

                                <div className="flex items-center justify-between">

                                    <div>

                                        <p className="text-[11px] font-semibold text-slate-700">
                                            Other Device
                                        </p>

                                        <p className="mt-1 text-[11px] text-slate-400">
                                            Recently active
                                        </p>

                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            alert(
                                                "The selected session has been marked for sign out."
                                            )
                                        }
                                        className="text-[11px] font-semibold text-red-500 hover:underline"
                                    >
                                        Sign Out
                                    </button>

                                </div>

                            </div>

                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setShowSessionsModal(
                                    false
                                )
                            }
                            className="mt-4 w-full rounded-md bg-[#00549a] py-2 text-[11px] font-semibold text-white"
                        >
                            Close
                        </button>

                    </div>

                </div>

            )}

        </div>
    );
};

export default Settings;