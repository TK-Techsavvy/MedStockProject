import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState
} from "react";

import { API_BASE_URL } from "../utils/api";


// ============================================================
// AUTH CONTEXT
// ============================================================

const AuthContext = createContext(null);


// ============================================================
// SESSION SETTINGS
// ============================================================

const SESSION_TIMEOUT_MS =
    30 * 60 * 1000;

const LAST_ACTIVITY_KEY =
    "medistock_last_activity";

const ACTIVITY_THROTTLE_MS =
    1000;


// ============================================================
// AUTH PROVIDER
// ============================================================

const AuthProvider = ({ children }) => {

    // ========================================================
    // USER
    // ========================================================

    const [user, setUser] = useState(() => {

        try {

            const savedUser =
                localStorage.getItem("user");

            return savedUser
                ? JSON.parse(savedUser)
                : null;

        } catch (error) {

            console.error(
                "Unable to load saved user:",
                error
            );

            return null;
        }
    });


    // ========================================================
    // TOKEN
    // ========================================================

    const [token, setToken] = useState(() => {

        return localStorage.getItem("token");
    });


    // ========================================================
    // THEME
    // ========================================================

    const [theme, setTheme] = useState(() => {

        return (
            localStorage.getItem("theme") ||
            "Light"
        );
    });


    // ========================================================
    // SESSION ACTIVITY REFERENCE
    // ========================================================

    const lastActivityRef =
        useRef(0);


    // ========================================================
    // APPLY THEME GLOBALLY
    // ========================================================

    useEffect(() => {

        const root =
            document.documentElement;


        if (theme === "Dark") {

            root.classList.add("dark");

        } else {

            root.classList.remove("dark");

        }

    }, [theme]);


    // ========================================================
    // LOAD SETTINGS FROM DATABASE
    // ========================================================

    useEffect(() => {

        if (!user?.userId) {

            return;
        }


        const loadUserSettings = async () => {

            try {

                const response = await fetch(
                    `${API_BASE_URL}/settings/${user.userId}`
                );


                if (!response.ok) {

                    console.warn(
                        "Unable to load user settings."
                    );

                    return;
                }


                const data =
                    await response.json();


                if (
                    data.success &&
                    data.settings
                ) {

                    const savedTheme =
                        data.settings.theme === "Dark"
                            ? "Dark"
                            : "Light";


                    setTheme(savedTheme);


                    localStorage.setItem(
                        "theme",
                        savedTheme
                    );
                }

            } catch (error) {

                console.error(
                    "Load user settings error:",
                    error
                );
            }
        };


        loadUserSettings();

    }, [user]);


    // ========================================================
    // CHANGE THEME
    // ========================================================

    const changeTheme = useCallback((newTheme) => {

        const normalizedTheme =
            newTheme === "Dark"
                ? "Dark"
                : "Light";


        setTheme(normalizedTheme);


        localStorage.setItem(
            "theme",
            normalizedTheme
        );

    }, []);


    // ========================================================
    // LOGIN
    // ========================================================

    const login = useCallback((
        userData,
        authToken
    ) => {

        const now =
            Date.now();


        lastActivityRef.current =
            now;


        setUser(userData);

        setToken(authToken);


        localStorage.setItem(
            "user",
            JSON.stringify(userData)
        );


        localStorage.setItem(
            "token",
            authToken
        );


        // Start a fresh 30-minute inactivity period
        localStorage.setItem(
            LAST_ACTIVITY_KEY,
            String(now)
        );

    }, []);


    // ========================================================
    // LOGOUT
    // ========================================================

    const logout = useCallback(() => {

        setUser(null);

        setToken(null);


        lastActivityRef.current =
            0;


        localStorage.removeItem(
            "user"
        );


        localStorage.removeItem(
            "token"
        );


        localStorage.removeItem(
            LAST_ACTIVITY_KEY
        );


        localStorage.removeItem(
            "theme"
        );


        document.documentElement.classList.remove(
            "dark"
        );


        setTheme("Light");

    }, []);


    // ========================================================
    // 30-MINUTE INACTIVITY SESSION TIMEOUT
    // ========================================================

    useEffect(() => {

        if (!user || !token) {

            return undefined;
        }


        let timeoutId = null;


        // ====================================================
        // GET LAST ACTIVITY
        // ====================================================

        const getLastActivity = () => {

            const stored =
                Number(
                    localStorage.getItem(
                        LAST_ACTIVITY_KEY
                    )
                );


            if (
                Number.isFinite(stored) &&
                stored > 0
            ) {

                lastActivityRef.current =
                    stored;


                return stored;
            }


            // If an existing session has no activity
            // timestamp, start the timer now.

            const now =
                Date.now();


            localStorage.setItem(
                LAST_ACTIVITY_KEY,
                String(now)
            );


            lastActivityRef.current =
                now;


            return now;
        };


        // ====================================================
        // CHECK SESSION
        // ====================================================

        const checkSession = () => {

            if (timeoutId) {

                clearTimeout(
                    timeoutId
                );

                timeoutId = null;
            }


            const lastActivity =
                getLastActivity();


            const inactiveFor =
                Date.now() -
                lastActivity;


            // ----------------------------------------------
            // SESSION EXPIRED
            // ----------------------------------------------

            if (
                inactiveFor >=
                SESSION_TIMEOUT_MS
            ) {

                console.warn(
                    "MediStock session expired after 30 minutes of inactivity."
                );


                logout();


                return;
            }


            // ----------------------------------------------
            // SCHEDULE NEXT CHECK
            // ----------------------------------------------

            const remaining =
                SESSION_TIMEOUT_MS -
                inactiveFor;


            timeoutId =
                setTimeout(
                    checkSession,
                    Math.max(
                        1000,
                        remaining
                    )
                );
        };


        // ====================================================
        // REGISTER USER ACTIVITY
        // ====================================================

        const handleActivity = () => {

            const now =
                Date.now();


            const previous =
                lastActivityRef.current ||
                Number(
                    localStorage.getItem(
                        LAST_ACTIVITY_KEY
                    )
                ) ||
                now;


            // ----------------------------------------------
            // DO NOT REVIVE AN EXPIRED SESSION
            // ----------------------------------------------

            if (
                now - previous >=
                SESSION_TIMEOUT_MS
            ) {

                checkSession();

                return;
            }


            // ----------------------------------------------
            // LIMIT EXCESSIVE STORAGE WRITES
            // ----------------------------------------------

            if (
                now - previous <
                ACTIVITY_THROTTLE_MS
            ) {

                return;
            }


            // ----------------------------------------------
            // UPDATE ACTIVITY
            // ----------------------------------------------

            lastActivityRef.current =
                now;


            localStorage.setItem(
                LAST_ACTIVITY_KEY,
                String(now)
            );


            // Restart the inactivity timer

            checkSession();
        };


        // ====================================================
        // CHECK WHEN TAB BECOMES VISIBLE
        // ====================================================

        const handleVisibilityChange = () => {

            if (
                document.visibilityState ===
                "visible"
            ) {

                checkSession();
            }
        };


        // ====================================================
        // SYNCHRONISE MULTIPLE TABS
        // ====================================================

        const handleStorageChange = (event) => {

            // ----------------------------------------------
            // ACTIVITY UPDATED IN ANOTHER TAB
            // ----------------------------------------------

            if (
                event.key ===
                    LAST_ACTIVITY_KEY &&
                event.newValue
            ) {

                const updatedActivity =
                    Number(
                        event.newValue
                    );


                if (
                    Number.isFinite(
                        updatedActivity
                    )
                ) {

                    lastActivityRef.current =
                        updatedActivity;


                    checkSession();
                }
            }


            // ----------------------------------------------
            // LOGOUT FROM ANOTHER TAB
            // ----------------------------------------------

            if (
                event.key === "token" &&
                !event.newValue
            ) {

                logout();
            }
        };


        // ====================================================
        // USER ACTIVITY EVENTS
        // ====================================================

        const activityEvents = [

            "mousemove",

            "mousedown",

            "keydown",

            "scroll",

            "touchstart",

            "click"

        ];


        activityEvents.forEach(
            (eventName) => {

                window.addEventListener(
                    eventName,
                    handleActivity,
                    {
                        passive: true
                    }
                );

            }
        );


        // ====================================================
        // VISIBILITY EVENT
        // ====================================================

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );


        // ====================================================
        // STORAGE EVENT
        // ====================================================

        window.addEventListener(
            "storage",
            handleStorageChange
        );


        // ====================================================
        // START SESSION TIMER
        // ====================================================

        checkSession();


        // ====================================================
        // CLEANUP
        // ====================================================

        return () => {

            if (timeoutId) {

                clearTimeout(
                    timeoutId
                );
            }


            activityEvents.forEach(
                (eventName) => {

                    window.removeEventListener(
                        eventName,
                        handleActivity
                    );

                }
            );


            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );


            window.removeEventListener(
                "storage",
                handleStorageChange
            );
        };

    }, [
        user,
        token,
        logout
    ]);


    // ========================================================
    // CONTEXT VALUE
    // ========================================================

    const value = {

        user,

        token,

        login,

        logout,

        theme,

        changeTheme
    };


    return (

        <AuthContext.Provider
            value={value}
        >

            {children}

        </AuthContext.Provider>

    );
};


// ============================================================
// USE AUTH
// ============================================================

export const useAuth = () => {

    return useContext(
        AuthContext
    );
};


// ============================================================
// DEFAULT EXPORT
// ============================================================

export default AuthProvider;