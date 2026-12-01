import { API_BASE_URL } from "../utils/api";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ParticleBackground from "../components/ParticleBackground";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // ============================================================
  // LOGIN STATES
  // ============================================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // ============================================================
  // REGISTRATION STATES
  // ============================================================

  const [isRegistering, setIsRegistering] = useState(false);

  const [registerData, setRegisterData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
    address: "",
    city: "",
    province: "",
    postal_code: "",
  });

  // ============================================================
  // GENERAL STATES
  // ============================================================

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // ============================================================
  // LOGIN
  // ============================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Login failed"
        );
      }

      // ========================================================
      // SAVE AUTHENTICATION
      // ========================================================

      login(
        data.user,
        data.token
      );

      // ========================================================
      // GET USER ROLE
      // ========================================================

      const role =
        String(
          data.user?.role || ""
        )
          .trim()
          .toLowerCase();

      console.log(
        "Logged-in user:",
        data.user
      );

      console.log(
        "Logged-in role:",
        role
      );

      // ========================================================
      // CUSTOMER
      // ========================================================
      // Customers must always enter the customer area.
      // This check is intentionally BEFORE previousPage.

      if (
        role === "customer"
      ) {
        navigate(
          "/customer/dashboard",
          {
            replace: true,
          }
        );

        return;
      }

      // ========================================================
      // PREVIOUS PAGE
      // ========================================================
      // Only non-customer users use the previous-page redirect.

      const previousPage =
        location.state?.from;

      if (
        previousPage
      ) {
        return navigate(
          previousPage,
          {
            replace: true,
          }
        );
      }

      // ========================================================
      // ADMINISTRATOR
      // ========================================================

      if (
        role === "administrator"
      ) {
        navigate(
          "/admin/dashboard",
          {
            replace: true,
          }
        );

        return;
      }

      // ========================================================
      // PHARMACIST
      // ========================================================

      if (
        role === "pharmacist"
      ) {
        navigate(
          "/pharmacist/dashboard",
          {
            replace: true,
          }
        );

        return;
      }

      // ========================================================
      // INVENTORY MANAGER
      // ========================================================

      if (
        role === "inventory manager"
      ) {
        navigate(
          "/inventory-manager/dashboard",
          {
            replace: true,
          }
        );

        return;
      }

      // ========================================================
      // PROCUREMENT OFFICER
      // ========================================================

      if (
        role === "procurement officer"
      ) {
        navigate(
          "/procurement/dashboard",
          {
            replace: true,
          }
        );

        return;
      }

      // ========================================================
      // AUDITOR
      // ========================================================

      if (
        role === "auditor"
      ) {
        navigate(
          "/auditor/dashboard",
          {
            replace: true,
          }
        );

        return;
      }

      // ========================================================
      // UNKNOWN ROLE
      // ========================================================

      setError(
        "Your account role is not recognised. Please contact an administrator."
      );

    } catch (error) {

      console.error(
        "Login error:",
        error
      );

      setError(
        error.message ||
        "Unable to login"
      );

    } finally {

      setLoading(false);

    }
  };

  // ============================================================
  // REGISTRATION INPUT
  // ============================================================

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;

    setRegisterData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ============================================================
  // CUSTOMER REGISTRATION
  // ============================================================

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // ----------------------------------------------------------
    // VALIDATION
    // ----------------------------------------------------------

    if (
      !registerData.first_name.trim() ||
      !registerData.last_name.trim() ||
      !registerData.email.trim() ||
      !registerData.password
    ) {
      setError(
        "Please complete all required fields."
      );

      return;
    }

    if (
      registerData.password.length < 6
    ) {
      setError(
        "Password must be at least 6 characters."
      );

      return;
    }

    if (
      registerData.password !==
      registerData.confirm_password
    ) {
      setError(
        "Passwords do not match."
      );

      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/customer/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            first_name:
              registerData.first_name.trim(),

            last_name:
              registerData.last_name.trim(),

            email:
              registerData.email.trim(),

            phone:
              registerData.phone.trim(),

            password:
              registerData.password,

            address:
              registerData.address.trim(),

            city:
              registerData.city.trim(),

            province:
              registerData.province.trim(),

            postal_code:
              registerData.postal_code.trim(),
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          "Unable to create customer account."
        );
      }

      setSuccess(
        "Customer account created successfully. You can now sign in."
      );

      // --------------------------------------------------------
      // CLEAR REGISTRATION FORM
      // --------------------------------------------------------

      setRegisterData({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        password: "",
        confirm_password: "",
        address: "",
        city: "",
        province: "",
        postal_code: "",
      });

      // --------------------------------------------------------
      // RETURN TO LOGIN
      // --------------------------------------------------------

      setTimeout(() => {
        setIsRegistering(false);
        setSuccess("");
      }, 1500);

    } catch (error) {

      console.error(
        "Registration error:",
        error
      );

      setError(
        error.message ||
        "Unable to create customer account."
      );

    } finally {

      setLoading(false);

    }
  };

  // ============================================================
  // SWITCH TO LOGIN
  // ============================================================

  const switchToLogin = () => {
    setIsRegistering(false);
    setError("");
    setSuccess("");
  };

  // ============================================================
  // SWITCH TO REGISTRATION
  // ============================================================

  const switchToRegister = () => {
    setIsRegistering(true);
    setError("");
    setSuccess("");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#06182f] text-white">

      {/* ======================================================
          FUTURISTIC BACKGROUND
      ====================================================== */}

      <div className="absolute inset-0 z-0">
        <ParticleBackground />
      </div>

      {/* ======================================================
          LOGIN / REGISTRATION PANEL
      ====================================================== */}

      <div className="relative z-10 flex min-h-screen items-center justify-end pr-[7%]">

        <motion.div
          initial={{
            opacity: 0,
            x: 40,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 0.9,
            ease: "easeOut",
          }}
          className={`w-[350px] rounded-xl border border-[#00b4d8]/40 bg-[#06182f]/55 p-6 shadow-[0_0_35px_rgba(0,180,216,0.12)] backdrop-blur-xl ${
            isRegistering
              ? "max-h-[92vh] overflow-y-auto"
              : ""
          }`}
        >

          {/* ==================================================
              LOGO
          ================================================== */}

          <motion.div
            animate={{
              scale: [1, 1.04, 1],
              opacity: [0.9, 1, 0.9],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="mb-6 text-center"
          >
            <h1 className="text-[32px] font-bold tracking-wide text-[#00b4d8] drop-shadow-[0_0_15px_rgba(0,180,216,0.45)]">
              MediStock
            </h1>

            <p className="mt-1 text-[12px] text-blue-200">
              Medical Inventory Management System
            </p>
          </motion.div>

          {/* ==================================================
              TITLE
          ================================================== */}

          <div className="mb-5 text-center">

            <h2 className="text-[15px] font-semibold text-white">
              {isRegistering
                ? "Create Customer Account"
                : "Sign In"}
            </h2>

            <p className="mt-1 text-[9px] text-blue-200/70">
              {isRegistering
                ? "Create an account to purchase medicines"
                : "Sign in to access MediStock"}
            </p>

          </div>

          {/* ==================================================
              ERROR
          ================================================== */}

          {error && (
            <motion.div
              initial={{
                opacity: 0,
                y: -5,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="mb-4 rounded-[6px] border border-red-300/40 bg-red-500/10 px-3 py-2 text-[10px] text-red-300"
            >
              {error}
            </motion.div>
          )}

          {/* ==================================================
              SUCCESS
          ================================================== */}

          {success && (
            <motion.div
              initial={{
                opacity: 0,
                y: -5,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="mb-4 rounded-[6px] border border-green-300/40 bg-green-500/10 px-3 py-2 text-[10px] text-green-300"
            >
              {success}
            </motion.div>
          )}

          {/* ==================================================
              LOGIN FORM
          ================================================== */}

          {!isRegistering && (
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >

              {/* Email */}

              <div>

                <label className="mb-1.5 block text-[10px] font-semibold text-blue-100">
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  placeholder="Enter your email"
                  required
                  autoComplete="email"
                  className="h-[38px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[11px] text-white outline-none backdrop-blur-sm transition placeholder:text-blue-200/50 focus:border-[#00b4d8] focus:bg-white/10 focus:ring-2 focus:ring-[#00b4d8]/20"
                />

              </div>

              {/* Password */}

              <div>

                <label className="mb-1.5 block text-[10px] font-semibold text-blue-100">
                  Password
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="h-[38px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[11px] text-white outline-none backdrop-blur-sm transition placeholder:text-blue-200/50 focus:border-[#00b4d8] focus:bg-white/10 focus:ring-2 focus:ring-[#00b4d8]/20"
                />

              </div>

              {/* Sign In */}

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{
                  scale: loading
                    ? 1
                    : 1.02,
                }}
                whileTap={{
                  scale: loading
                    ? 1
                    : 0.98,
                }}
                className="flex h-[38px] w-full items-center justify-center rounded-[6px] bg-[#00b4d8] text-[11px] font-semibold text-white shadow-[0_0_20px_rgba(0,180,216,0.25)] transition hover:bg-[#0096c7] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Signing in..."
                  : "Sign In"}
              </motion.button>

            </form>
          )}

          {/* ==================================================
              CUSTOMER REGISTRATION FORM
          ================================================== */}

          {isRegistering && (
            <form
              onSubmit={handleRegister}
              className="space-y-3"
            >

              {/* First + Last Name */}

              <div className="grid grid-cols-2 gap-2">

                <div>

                  <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                    First Name *
                  </label>

                  <input
                    type="text"
                    name="first_name"
                    value={
                      registerData.first_name
                    }
                    onChange={
                      handleRegisterChange
                    }
                    placeholder="First name"
                    required
                    className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                  />

                </div>

                <div>

                  <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                    Last Name *
                  </label>

                  <input
                    type="text"
                    name="last_name"
                    value={
                      registerData.last_name
                    }
                    onChange={
                      handleRegisterChange
                    }
                    placeholder="Last name"
                    required
                    className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                  />

                </div>

              </div>

              {/* Email */}

              <div>

                <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                  Email Address *
                </label>

                <input
                  type="email"
                  name="email"
                  value={
                    registerData.email
                  }
                  onChange={
                    handleRegisterChange
                  }
                  placeholder="Enter your email"
                  required
                  autoComplete="email"
                  className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                />

              </div>

              {/* Phone */}

              <div>

                <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                  Phone Number
                </label>

                <input
                  type="tel"
                  name="phone"
                  value={
                    registerData.phone
                  }
                  onChange={
                    handleRegisterChange
                  }
                  placeholder="Enter your phone number"
                  className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                />

              </div>

              {/* Address */}

              <div>

                <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                  Address
                </label>

                <input
                  type="text"
                  name="address"
                  value={
                    registerData.address
                  }
                  onChange={
                    handleRegisterChange
                  }
                  placeholder="Enter your address"
                  className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                />

              </div>

              {/* City + Province */}

              <div className="grid grid-cols-2 gap-2">

                <div>

                  <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                    City
                  </label>

                  <input
                    type="text"
                    name="city"
                    value={
                      registerData.city
                    }
                    onChange={
                      handleRegisterChange
                    }
                    placeholder="City"
                    className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                  />

                </div>

                <div>

                  <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                    Province
                  </label>

                  <input
                    type="text"
                    name="province"
                    value={
                      registerData.province
                    }
                    onChange={
                      handleRegisterChange
                    }
                    placeholder="Province"
                    className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                  />

                </div>

              </div>

              {/* Postal Code */}

              <div>

                <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                  Postal Code
                </label>

                <input
                  type="text"
                  name="postal_code"
                  value={
                    registerData.postal_code
                  }
                  onChange={
                    handleRegisterChange
                  }
                  placeholder="Postal code"
                  className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                />

              </div>

              {/* Password */}

              <div>

                <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                  Password *
                </label>

                <input
                  type="password"
                  name="password"
                  value={
                    registerData.password
                  }
                  onChange={
                    handleRegisterChange
                  }
                  placeholder="Create a password"
                  required
                  autoComplete="new-password"
                  className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                />

              </div>

              {/* Confirm Password */}

              <div>

                <label className="mb-1 block text-[10px] font-semibold text-blue-100">
                  Confirm Password *
                </label>

                <input
                  type="password"
                  name="confirm_password"
                  value={
                    registerData.confirm_password
                  }
                  onChange={
                    handleRegisterChange
                  }
                  placeholder="Confirm your password"
                  required
                  autoComplete="new-password"
                  className="h-[36px] w-full rounded-[6px] border border-[#00b4d8]/30 bg-white/5 px-3 text-[10px] text-white outline-none placeholder:text-blue-200/50 focus:border-[#00b4d8]"
                />

              </div>

              {/* Create Account */}

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{
                  scale: loading
                    ? 1
                    : 1.02,
                }}
                whileTap={{
                  scale: loading
                    ? 1
                    : 0.98,
                }}
                className="mt-2 flex h-[38px] w-full items-center justify-center rounded-[6px] bg-[#00b4d8] text-[11px] font-semibold text-white shadow-[0_0_20px_rgba(0,180,216,0.25)] transition hover:bg-[#0096c7] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Creating Account..."
                  : "Create Customer Account"}
              </motion.button>

            </form>
          )}

          {/* ==================================================
              SWITCH LOGIN / REGISTER
          ================================================== */}

          <div className="mt-5 text-center">

            {!isRegistering ? (
              <>

                <p className="text-[9px] text-blue-200/70">
                  Don't have a customer account?
                </p>

                <button
                  type="button"
                  onClick={
                    switchToRegister
                  }
                  className="mt-1 text-[10px] font-semibold text-[#00b4d8] transition hover:text-[#48cae4]"
                >
                  Create Customer Account
                </button>

              </>
            ) : (
              <>

                <p className="text-[9px] text-blue-200/70">
                  Already have an account?
                </p>

                <button
                  type="button"
                  onClick={
                    switchToLogin
                  }
                  className="mt-1 text-[10px] font-semibold text-[#00b4d8] transition hover:text-[#48cae4]"
                >
                  Back to Sign In
                </button>

              </>
            )}

          </div>

          {/* ==================================================
              FOOTER
          ================================================== */}

          <p className="mt-6 text-center text-[9px] text-blue-200/70">
            Secure medical inventory management
          </p>

        </motion.div>

      </div>

    </div>
  );
};

export default Login;