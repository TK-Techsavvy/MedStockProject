/* =========================================================
   API CONFIGURATION
========================================================= */

const API_BASE_URL = (
    import.meta.env.VITE_API_URL ||
    (
        import.meta.env.PROD
            ? "https://medstockproject.onrender.com/api"
            : "http://localhost:5000/api"
    )
).trim().replace(/\/+$/, "");


/* =========================================================
   TOKEN
========================================================= */

const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("accessToken") ||
    null;


/* =========================================================
   API FETCH
========================================================= */

export const apiFetch = async (
    endpoint,
    options = {}
) => {

    const token = getToken();

    const isFormData =
        typeof FormData !== "undefined" &&
        options.body instanceof FormData;


    /* =====================================================
       HEADERS
    ===================================================== */

    const headers = {
        ...(isFormData
            ? {}
            : {
                "Content-Type":
                    "application/json",
            }),

        ...(options.headers || {}),
    };


    /* =====================================================
       JWT
    ===================================================== */

    if (token) {

        headers.Authorization =
            `Bearer ${token}`;

    }


    /* =====================================================
       URL
    ===================================================== */

    const normalizedEndpoint =
        endpoint.startsWith("/")
            ? endpoint
            : `/${endpoint}`;

    const url =
        `${API_BASE_URL}${normalizedEndpoint}`;


    let response;


    /* =====================================================
       SEND REQUEST
    ===================================================== */

    try {

        response = await fetch(
            url,
            {
                ...options,
                headers,
            }
        );

    } catch (networkError) {

        console.error(
            "========================================"
        );

        console.error(
            "API NETWORK ERROR"
        );

        console.error(
            "URL:",
            url
        );

        console.error(
            "Method:",
            options.method || "GET"
        );

        console.error(
            "Error:",
            networkError
        );

        console.error(
            "========================================"
        );


        const error =
            new Error(
                "Unable to connect to the MediStock backend. Please check your internet connection and ensure the server is available."
            );


        error.status = 0;

        error.statusText = "";

        error.data = null;

        error.response = null;

        error.url = url;


        throw error;

    }


    /* =====================================================
       RESPONSE TYPE
    ===================================================== */

    const contentType =
        response.headers.get(
            "content-type"
        );


    let data = null;


    /* =====================================================
       READ RESPONSE
    ===================================================== */

    try {

        if (
            contentType &&
            contentType.includes(
                "application/json"
            )
        ) {

            data =
                await response.json();

        } else {

            data =
                await response.text();

        }

    } catch (parseError) {

        console.error(
            "========================================"
        );

        console.error(
            "API RESPONSE PARSE ERROR"
        );

        console.error(
            "URL:",
            url
        );

        console.error(
            "Status:",
            response.status
        );

        console.error(
            "Error:",
            parseError
        );

        console.error(
            "========================================"
        );

        data = null;

    }


    /* =====================================================
       FAILED REQUEST
    ===================================================== */

    if (!response.ok) {

        console.error(
            "========================================"
        );

        console.error(
            "API REQUEST FAILED"
        );

        console.error(
            "URL:",
            url
        );

        console.error(
            "Method:",
            options.method || "GET"
        );

        console.error(
            "Status:",
            response.status
        );

        console.error(
            "Status Text:",
            response.statusText
        );

        console.error(
            "Response:",
            data
        );

        console.error(
            "========================================"
        );


        /* =================================================
           EXTRACT BACKEND MESSAGE
        ================================================= */

        let message =
            `Request failed with status ${response.status}`;


        if (
            typeof data === "object" &&
            data !== null
        ) {

            message =
                data.message ||
                data.error ||
                data.detail ||
                data.hint ||
                message;

        } else if (
            typeof data === "string" &&
            data.trim()
        ) {

            message =
                data;

        }


        /* =================================================
           CREATE ERROR
        ================================================= */

        const error =
            new Error(message);


        /* =================================================
           PRESERVE COMPLETE BACKEND ERROR
        ================================================= */

        error.status =
            response.status;

        error.statusText =
            response.statusText;

        error.data =
            data;

        error.response =
            data;

        error.url =
            url;


        /* PostgreSQL information */

        if (
            typeof data === "object" &&
            data !== null
        ) {

            error.code =
                data.code || null;

            error.detail =
                data.detail || null;

            error.hint =
                data.hint || null;

            error.position =
                data.position || null;

            error.where =
                data.where || null;

            error.schema =
                data.schema || null;

            error.table =
                data.table || null;

            error.column =
                data.column || null;

            error.constraint =
                data.constraint || null;

            error.routine =
                data.routine || null;

        }


        throw error;

    }


    /* =====================================================
       SUCCESS
    ===================================================== */

    return data;

};


/* =========================================================
   EXPORTS
========================================================= */

export {
    API_BASE_URL,
};

export default API_BASE_URL;