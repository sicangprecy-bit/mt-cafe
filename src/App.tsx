// Must stay the FIRST import: makes the login live per window/tab for
// every component (Login, Navbar, Admin pages, ...).
import "../src/auth/sessionAuthShim";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Intro from "./components/Intro";
import Home from "./components/Home";
import About from "./components/About";
import Menu from "./components/Menu";
import Gallery from "./components/Gallery";
import PhotoWall from "./components/PhotoWall";
import Contact from "./components/Contact";
import Order from "./components/Order";
import Login from "./components/Login";
import ForgotPassword from "./components/ForgotPassword";
import ChatPage from "./components/ChatWidgets";
import CashierOrders from "./components/CashierOrders";
import Profile from "./components/Profile";

import AdminProducts from "./components/AdminProducts";
import AdminCategories from "./components/AdminCategories";
import AdminCustomers from "./components/AdminCustomers";
import AdminPayments from "./components/AdminPayments";
import AdminReports from "./components/AdminReports";
import AdminSettings from "./components/AdminSettings";
import AdminPhotos from "./components/AdminPhotos";
import AdminMessages from "./components/AdminMessages";
import AdminDashboard from "./components/AdminDashboard";

import { CartProvider } from "./CartContext";
import {
  getAccess,
  saveGuest,
  clearSession,
  type Access,
} from "../src/auth/auth";

// ==========================================
// PROTECTED ROUTE
// Allows the page only when the current tab's access is in `allow`.
// Anyone else is sent to "/", which shows the login page when nobody
// is logged in, or bounces a logged-in user to their own home page.
// ==========================================

function ProtectedRoute({
  access,
  allow,
  children,
}: {
  access: Access;
  allow: Exclude<Access, null>[];
  children: ReactNode;
}) {
  if (!access || !allow.includes(access)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

const ANYONE: Exclude<Access, null>[] = [
  "guest",
  "customer",
  "admin",
  "cashier",
];
const CUSTOMER_ONLY: Exclude<Access, null>[] = ["customer"];
const ADMIN_ONLY: Exclude<Access, null>[] = ["admin"];
const STAFF_ONLY: Exclude<Access, null>[] = ["admin", "cashier"];

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  const cartRef = useRef<HTMLButtonElement | null>(null);

  // ==========================================
  // PER-TAB SESSION (sessionStorage via ./auth)
  // Each window has its own login, so an admin window and a customer
  // window never affect each other, and a copied URL opened in a new
  // window starts logged out.
  // ==========================================

  const [access, setAccess] = useState<Access>(() => getAccess());

  // Re-check whenever login/logout happens, when a request returns 401,
  // and every 30 seconds so an expired token logs the tab out.
  useEffect(() => {
    const refresh = () => setAccess(getAccess());

    window.addEventListener("authChanged", refresh);
    const timer = window.setInterval(refresh, 30000);

    return () => {
      window.removeEventListener("authChanged", refresh);
      window.clearInterval(timer);
    };
  }, []);

  // Login page calls this after it saved the session with saveSession().
  const handleLogin = () => {
    setAccess(getAccess());
  };

  const handleGuest = () => {
    saveGuest();
    setAccess("guest");
  };

  const handleLogout = () => {
    clearSession();
    setAccess(null);
    window.dispatchEvent(new Event("authChanged"));
  };

  // ==========================================
  // PAGE LAYOUT
  // ==========================================

  const renderPage = (content: ReactNode) => (
    <>
      <Navbar ref={cartRef} />

      <main>
        {content}
      </main>

      <Footer />
    </>
  );

  return (
    <CartProvider>
      <Router>

        <div className="min-h-screen bg-white font-sans selection:bg-black selection:text-white">

          <Routes>

            {/* LOGIN PAGE */}

            <Route
              path="/"
              element={
                access === "admin" ? (
                  <Navigate to="/admin" replace />
                ) : access === "cashier" ? (
                  <Navigate to="/cashier/orders" replace />
                ) : access ? (
                  <Navigate to="/home" replace />
                ) : (
                  <Login
                    onLogin={handleLogin}
                    onContinueAsGuest={handleGuest}
                  />
                )
              }
            />

            {/* FORGOT PASSWORD */}

            <Route
              path="/forgot-password"
              element={<ForgotPassword />}
            />

            {/* ADMIN DASHBOARD */}

            <Route
              path="/admin"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminDashboard onLogout={handleLogout} />
                </ProtectedRoute>
              }
            />

            {/* ADMIN PRODUCTS */}

            <Route
              path="/admin/products"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminProducts />
                </ProtectedRoute>
              }
            />

            {/* ADMIN CATEGORIES */}

            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminCategories />
                </ProtectedRoute>
              }
            />

            {/* ADMIN CUSTOMERS */}

            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminCustomers />
                </ProtectedRoute>
              }
            />

            {/* ADMIN PAYMENTS */}

            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminPayments />
                </ProtectedRoute>
              }
            />

            {/* ADMIN REPORTS */}

            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminReports />
                </ProtectedRoute>
              }
            />

            {/* ADMIN PHOTO WALL */}

            <Route
              path="/admin/photos"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminPhotos />
                </ProtectedRoute>
              }
            />

            {/* ADMIN MESSAGES */}

            <Route
              path="/admin/messages"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminMessages />
                </ProtectedRoute>
              }
            />

            {/* ADMIN SETTINGS */}

            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute access={access} allow={ADMIN_ONLY}>
                  <AdminSettings />
                </ProtectedRoute>
              }
            />

            {/* HOME */}

            <Route
              path="/home"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(
                    <>
                      <Intro />
                      <Home />
                    </>
                  )}
                </ProtectedRoute>
              }
            />

            {/* ABOUT */}

            <Route
              path="/about"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(<About />)}
                </ProtectedRoute>
              }
            />

            {/* MENU */}

            <Route
              path="/menu"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(<Menu cartRef={cartRef} />)}
                </ProtectedRoute>
              }
            />

            {/* GALLERY */}

            <Route
              path="/gallery"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(<Gallery />)}
                </ProtectedRoute>
              }
            />

            {/* MEMORY WALL */}

            <Route
              path="/memories"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(<PhotoWall />)}
                </ProtectedRoute>
              }
            />

            {/* CONTACT */}

            <Route
              path="/contact"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(<Contact />)}
                </ProtectedRoute>
              }
            />

            {/* CUSTOMER PROFILE */}

            <Route
              path="/profile"
              element={
                <ProtectedRoute access={access} allow={CUSTOMER_ONLY}>
                  {renderPage(<Profile />)}
                </ProtectedRoute>
              }
            />

            {/* CUSTOMER ORDER */}

            <Route
              path="/order"
              element={
                <ProtectedRoute access={access} allow={CUSTOMER_ONLY}>
                  {renderPage(<Order />)}
                </ProtectedRoute>
              }
            />

            {/* CASHIER ORDERS */}

            <Route
              path="/cashier/orders"
              element={
                <ProtectedRoute access={access} allow={STAFF_ONLY}>
                  <CashierOrders />
                </ProtectedRoute>
              }
            />

            {/* CHAT */}

            <Route
              path="/chat"
              element={
                <ProtectedRoute access={access} allow={ANYONE}>
                  {renderPage(<ChatPage />)}
                </ProtectedRoute>
              }
            />

            {/* UNKNOWN PAGE */}

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </div>
      </Router>
    </CartProvider>
  );
}
