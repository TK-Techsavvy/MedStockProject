
import "./App.css";

import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate
} from "react-router-dom";


// ============================================================
// PAGES
// ============================================================

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Medicines from "./pages/Medicines";
import Suppliers from "./pages/Suppliers";
import Transactions from "./pages/Transactions";
import Orders from "./pages/Orders";
import Reports from "./pages/Reports";
import Users from "./pages/Users";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";

import Customers from "./pages/Customers.jsx";
import AdminCustomers from "./pages/AdminCustomers.jsx";

import Payment from "./pages/Payment.jsx";

import Support from "./pages/Support.jsx";
import Privacy from "./pages/Privacy.jsx";
import Terms from "./pages/Terms.jsx";


// ============================================================
// ROUTE COMPONENTS
// ============================================================

import Root from "./utils/Root";
import ProtectedRoutes from "./utils/ProtectedRoutes";


// ============================================================
// APP
// ============================================================

function App() {

    return (

        <Router>

            <Routes>

                {/* =================================================
                    LOGIN
                ================================================= */}

                <Route
                    path="/login"
                    element={
                        <Login />
                    }
                />


                {/* =================================================
                    PROTECTED APPLICATION
                ================================================= */}

                <Route
                    element={
                        <ProtectedRoutes>
                            <Root />
                        </ProtectedRoutes>
                    }
                >

                    {/* =================================================
                        ROOT
                    ================================================= */}

                    <Route
                        path="/"
                        element={
                            <Navigate
                                to="/admin/dashboard"
                                replace
                            />
                        }
                    />


                    {/* =================================================
                        ADMIN ROOT
                    ================================================= */}

                    <Route
                        path="/admin"
                        element={
                            <Navigate
                                to="/admin/dashboard"
                                replace
                            />
                        }
                    />


                    {/* =================================================
                        SUPPORT
                        
                        Available to authenticated users.
                        Does NOT redirect based on page permissions.
                    ================================================= */}

                    <Route
                        path="/support"
                        element={
                            <Support />
                        }
                    />


                    {/* =================================================
                        PRIVACY POLICY
                        
                        Available to authenticated users.
                        Does NOT redirect based on page permissions.
                    ================================================= */}

                    <Route
                        path="/privacy"
                        element={
                            <Privacy />
                        }
                    />


                    {/* =================================================
                        TERMS OF SERVICE
                        
                        Available to authenticated users.
                        Does NOT redirect based on page permissions.
                    ================================================= */}

                    <Route
                        path="/terms"
                        element={
                            <Terms />
                        }
                    />


                    {/* =================================================
                        DASHBOARD
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Procurement Officer
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/dashboard"
                        element={
                            <ProtectedRoutes
                                page="Dashboard"
                            >
                                <Dashboard />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        CUSTOMER STORE
                        
                        Customer ONLY
                    ================================================= */}

                    <Route
                        path="/customer"
                        element={
                            <ProtectedRoutes
                                page="Customer Store"
                                allowedRoles={[
                                    "Customer"
                                ]}
                            >
                                <Customers />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/customer/dashboard"
                        element={
                            <ProtectedRoutes
                                page="Customer Store"
                                allowedRoles={[
                                    "Customer"
                                ]}
                            >
                                <Customers />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        CUSTOMER PAYMENT
                        
                        Customer ONLY
                    ================================================= */}

                    <Route
                        path="/customer/payment"
                        element={
                            <ProtectedRoutes
                                allowedRoles={[
                                    "Customer"
                                ]}
                            >
                                <Payment />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        CUSTOMER PURCHASES
                        
                        Customer ONLY
                    ================================================= */}

                    <Route
                        path="/customer/purchases"
                        element={
                            <ProtectedRoutes
                                allowedRoles={[
                                    "Customer"
                                ]}
                            >
                                <Customers />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        CUSTOMER SETTINGS
                        
                        Customer ONLY
                    ================================================= */}

                    <Route
                        path="/customer/settings"
                        element={
                            <ProtectedRoutes
                                allowedRoles={[
                                    "Customer"
                                ]}
                            >
                                <Settings />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        ADMIN CUSTOMER MANAGEMENT
                        
                        Administrator ONLY
                    ================================================= */}

                    <Route
                        path="/admin/customers"
                        element={
                            <ProtectedRoutes
                                page="Customers"
                                allowedRoles={[
                                    "Administrator"
                                ]}
                            >
                                <AdminCustomers />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/customers"
                        element={
                            <ProtectedRoutes
                                page="Customers"
                                allowedRoles={[
                                    "Administrator"
                                ]}
                            >
                                <AdminCustomers />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        MEDICINES
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Procurement Officer
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/medicines"
                        element={
                            <ProtectedRoutes
                                page="Medicines"
                            >
                                <Medicines />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/medicines"
                        element={
                            <ProtectedRoutes
                                page="Medicines"
                            >
                                <Medicines />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        SUPPLIERS
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Procurement Officer
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/suppliers"
                        element={
                            <ProtectedRoutes
                                page="Suppliers"
                            >
                                <Suppliers />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/suppliers"
                        element={
                            <ProtectedRoutes
                                page="Suppliers"
                            >
                                <Suppliers />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        TRANSACTIONS
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/transactions"
                        element={
                            <ProtectedRoutes
                                page="Transactions"
                            >
                                <Transactions />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/transactions"
                        element={
                            <ProtectedRoutes
                                page="Transactions"
                            >
                                <Transactions />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        ORDERS
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Procurement Officer
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/orders"
                        element={
                            <ProtectedRoutes
                                page="Orders"
                            >
                                <Orders />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/orders"
                        element={
                            <ProtectedRoutes
                                page="Orders"
                            >
                                <Orders />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        REPORTS
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Procurement Officer
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/reports"
                        element={
                            <ProtectedRoutes
                                page="Reports"
                            >
                                <Reports />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/reports"
                        element={
                            <ProtectedRoutes
                                page="Reports"
                            >
                                <Reports />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        USERS
                        
                        Administrator ONLY
                    ================================================= */}

                    <Route
                        path="/admin/users"
                        element={
                            <ProtectedRoutes
                                page="Users"
                                allowedRoles={[
                                    "Administrator"
                                ]}
                            >
                                <Users />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/users"
                        element={
                            <ProtectedRoutes
                                page="Users"
                                allowedRoles={[
                                    "Administrator"
                                ]}
                            >
                                <Users />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        AUDIT LOGS
                        
                        Administrator
                        Auditor
                    ================================================= */}

                    <Route
                        path="/admin/audit-logs"
                        element={
                            <ProtectedRoutes
                                page="AuditLogs"
                                allowedRoles={[
                                    "Administrator",
                                    "Auditor"
                                ]}
                            >
                                <AuditLogs />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/audit-logs"
                        element={
                            <ProtectedRoutes
                                page="AuditLogs"
                                allowedRoles={[
                                    "Administrator",
                                    "Auditor"
                                ]}
                            >
                                <AuditLogs />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        SETTINGS
                        
                        Administrator
                        Pharmacist
                        Inventory Manager
                        Procurement Officer
                        Auditor
                        
                        Customer has separate customer settings
                        route above.
                    ================================================= */}

                    <Route
                        path="/admin/settings"
                        element={
                            <ProtectedRoutes
                                page="Settings"
                                allowedRoles={[
                                    "Administrator",
                                    "Pharmacist",
                                    "Inventory Manager",
                                    "Procurement Officer",
                                    "Auditor"
                                ]}
                            >
                                <Settings />
                            </ProtectedRoutes>
                        }
                    />

                    <Route
                        path="/settings"
                        element={
                            <ProtectedRoutes
                                page="Settings"
                                allowedRoles={[
                                    "Administrator",
                                    "Pharmacist",
                                    "Inventory Manager",
                                    "Procurement Officer",
                                    "Auditor"
                                ]}
                            >
                                <Settings />
                            </ProtectedRoutes>
                        }
                    />


                    {/* =================================================
                        UNKNOWN ROUTES
                        
                        Only genuinely unknown URLs go to Dashboard.
                    ================================================= */}

                    <Route
                        path="*"
                        element={
                            <Navigate
                                to="/admin/dashboard"
                                replace
                            />
                        }
                    />

                </Route>

            </Routes>

        </Router>

    );

}

export default App;

