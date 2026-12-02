
import {
  useState,
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";

import { motion, AnimatePresence } from "motion/react";

import {
  Menu as MenuIcon,
  X,
  ShoppingBag,
  UserRound,
  Bell,
  LogIn,
  LogOut,
  Coffee,
  Gift,
  LayoutDashboard,
  CheckCircle,
} from "lucide-react";

import { io } from "socket.io-client";

import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from "../CartContext";
import useIsMobile from "./useIsMobile";
import { useDialog } from "./ConfirmDialog";
import { API_ORIGIN } from "../config";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = API_ORIGIN;
const API_URL = `${API_BASE_URL}/api`;

// ==========================================
// NAVIGATION LINKS
// ==========================================

const navLinks = [
  { name: "Home", href: "/home" },
  { name: "About", href: "/about" },
  { name: "Menu", href: "/menu" },
  { name: "Gallery", href: "/gallery" },
  { name: "Memories", href: "/memories" },
  { name: "Contact", href: "/contact" },
];

// ==========================================
// INTERFACES
// ==========================================

interface CustomerUser {
  id?: number;
  fullName?: string;
  email?: string;
  profilePicture?: string | null;
  role?: string;
}

interface CustomerNotification {
  id: number;
  user_id: number;
  order_id: number | null;
  title: string;
  message: string;
  notification_type: string;
  is_read: number | boolean;
  created_at: string;
}

interface NotificationResponse {
  success: boolean;
  notifications?: CustomerNotification[];
  unreadCount?: number;
  message?: string;
}

// ==========================================
// DATE FORMATTER
// ==========================================

// Read the logged-in customer, including their saved profile photo
const readCustomerUser = (): CustomerUser | null => {
  try {
    const saved = sessionStorage.getItem("mtCafeUser");
    if (!saved) return null;

    const user = JSON.parse(saved);

    if (user && !user.profilePicture && user.id) {
      const photo = localStorage.getItem(`mtCafeProfilePhoto:${user.id}`);
      if (photo) user.profilePicture = photo;
    }

    return user;
  } catch {
    return null;
  }
};

const formatNotificationTime = (dateValue: string) => {
  if (!dateValue) return "Just now";

  const date = new Date(
    dateValue.includes("T")
      ? dateValue
      : dateValue.replace(" ", "T")
  );

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  const now = new Date();
  const difference = now.getTime() - date.getTime();

  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(difference / 3600000);
  const days = Math.floor(difference / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// ==========================================
// NAVBAR COMPONENT
// ==========================================

const Navbar = forwardRef<HTMLButtonElement>((props, ref) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);

  const [access, setAccess] = useState<string | null>(() => {
    return sessionStorage.getItem("mtCafeAccess");
  });

  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(() =>
    readCustomerUser()
  );

  // Add the customer's name to the start of a notification message
  const personalize = (message: string) => {
    const name = customerUser?.fullName?.trim();
    if (!name) return message;
    if (message.toLowerCase().includes(name.toLowerCase())) return message;
    return `Hi ${name}, ${message}`;
  };

  // ==========================================
  // NOTIFICATION STATES
  // ==========================================

  const [notifications, setNotifications] = useState<
    CustomerNotification[]
  >([]);

  const [unreadCount, setUnreadCount] = useState(0);

  const [isNotificationsLoading, setIsNotificationsLoading] =
    useState(false);

  const [notificationError, setNotificationError] = useState("");

  // Selected notification for popup
  const [selectedNotification, setSelectedNotification] =
    useState<CustomerNotification | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const { itemCount } = useCart();
  const { confirm, dialog } = useDialog();

  const isMobile = useIsMobile();

  const cartButtonRef = useRef<HTMLButtonElement>(null);
  const mobileCartRef = useRef<HTMLButtonElement>(null);

  // The "fly to cart" animation aims at whichever cart button is visible:
  // the one in the menu bar on computers, the cart icon on phones.
  useImperativeHandle(
    ref,
    () =>
      ({
        getBoundingClientRect: () =>
          (isMobile
            ? mobileCartRef.current
            : cartButtonRef.current
          )?.getBoundingClientRect() ?? new DOMRect(),
      }) as unknown as HTMLButtonElement
  );

  const isAdmin = access === "admin";
  const isCustomer = access === "customer";
  const isGuest = access === "guest";
  const isLoggedIn = isAdmin || isCustomer;

  // ==========================================
  // GET CUSTOMER TOKEN
  // ==========================================

  const getCustomerToken = () => {
    return sessionStorage.getItem("mtCafeToken");
  };

  // ==========================================
  // LOAD CUSTOMER NOTIFICATIONS
  // ==========================================

  const loadNotifications = async () => {
    const token = getCustomerToken();

    if (!token || sessionStorage.getItem("mtCafeAccess") !== "customer") {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      setIsNotificationsLoading(true);
      setNotificationError("");

      const response = await fetch(
        `${API_URL}/customer/notifications`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data: NotificationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load notifications."
        );
      }

      setNotifications(data.notifications || []);

      setUnreadCount(
        Number(
          data.unreadCount ??
          (data.notifications || []).filter(
            (notification) => !Number(notification.is_read)
          ).length
        )
      );
    } catch (error) {
      console.error("Load notifications error:", error);

      setNotificationError(
        "Unable to load notifications. Please try again."
      );
    } finally {
      setIsNotificationsLoading(false);
    }
  };

  // ==========================================
  // MARK ONE NOTIFICATION AS READ
  // ==========================================

  const markAsRead = async (notificationId: number) => {
    const token = getCustomerToken();

    if (!token) return;

    // Check the current notification state first.
    const notification = notifications.find(
      (item) => item.id === notificationId
    );

    if (!notification || Number(notification.is_read)) {
      return;
    }

    // Update the UI immediately.
    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notificationId
          ? { ...item, is_read: 1 }
          : item
      )
    );

    setUnreadCount((previous) => Math.max(0, previous - 1));

    try {
      const response = await fetch(
        `${API_URL}/customer/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to mark notification as read."
        );
      }
    } catch (error) {
      console.error("Mark notification as read error:", error);

      await loadNotifications();
    }
  };

  // ==========================================
  // OPEN NOTIFICATION POPUP
  // ==========================================

  const handleNotificationClick = async (
    notification: CustomerNotification
  ) => {
    setSelectedNotification({
      ...notification,
      is_read: 1,
    });

    if (!Number(notification.is_read)) {
      await markAsRead(notification.id);
    }
  };

  // ==========================================
  // MARK ALL NOTIFICATIONS AS READ
  // ==========================================

  const markAllAsRead = async () => {
    const token = getCustomerToken();

    if (!token || unreadCount === 0) return;

    try {
      const response = await fetch(
        `${API_URL}/customer/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to mark all notifications as read."
        );
      }

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: 1,
        }))
      );

      setUnreadCount(0);

      // Update the currently opened notification too.
      setSelectedNotification((previous) =>
        previous ? { ...previous, is_read: 1 } : null
      );
    } catch (error) {
      console.error("Mark all notifications as read error:", error);

      await loadNotifications();
    }
  };

  // ==========================================
  // UPDATE ACCOUNT INFORMATION
  // ==========================================

  useEffect(() => {
    const updateAccess = () => {
      setAccess(sessionStorage.getItem("mtCafeAccess"));

      setCustomerUser(readCustomerUser());
    };

    window.addEventListener("storage", updateAccess);
    window.addEventListener("authChanged", updateAccess);

    return () => {
      window.removeEventListener("storage", updateAccess);
      window.removeEventListener("authChanged", updateAccess);
    };
  }, []);

  // ==========================================
  // LOAD NOTIFICATIONS WHEN CUSTOMER LOGS IN
  // ==========================================

  useEffect(() => {
    if (isCustomer) {
      loadNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
      setNotificationError("");
      setSelectedNotification(null);
    }
  }, [isCustomer]);

  // ==========================================
  // SOCKET.IO REAL-TIME NOTIFICATIONS
  // ==========================================

  useEffect(() => {
    if (!isCustomer) return;

    const token = getCustomerToken();

    if (!token) return;

    const socket = io(API_BASE_URL, {
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      socket.emit("joinCustomerRoom", token);
    });

    // Receive a newly created notification.
    socket.on(
      "newNotification",
      (notification: CustomerNotification) => {
        setNotifications((previous) => {
          const alreadyExists = previous.some(
            (item) => item.id === notification.id
          );

          if (alreadyExists) {
            return previous;
          }

          return [notification, ...previous].slice(0, 50);
        });

        if (!Number(notification.is_read)) {
          setUnreadCount((previous) => previous + 1);
        }
      }
    );

    // Refresh database state when backend reports an update.
    socket.on("notificationsUpdated", () => {
      loadNotifications();
    });

    return () => {
      socket.off("connect");
      socket.off("newNotification");
      socket.off("notificationsUpdated");
      socket.disconnect();
    };
  }, [isCustomer]);

  // ==========================================
  // SCROLL EFFECT
  // ==========================================

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // ==========================================
  // CLOSE DROPDOWNS WHEN CHANGING PAGES
  // ==========================================

  useEffect(() => {
    setIsAccountOpen(false);
    setIsNotificationOpen(false);
    setIsMobileMenuOpen(false);
    setIsLoginPopupOpen(false);
    setSelectedNotification(null);
  }, [location.pathname]);

  // ==========================================
  // PROTECTED NAVIGATION
  // ==========================================

  const handleProtectedNavigation = (path: string) => {
    const currentAccess = sessionStorage.getItem("mtCafeAccess");

    if (currentAccess !== "customer") {
      setIsLoginPopupOpen(true);
      setIsAccountOpen(false);
      setIsNotificationOpen(false);
      setIsMobileMenuOpen(false);
      return;
    }

    setIsLoginPopupOpen(false);
    setIsMobileMenuOpen(false);
    navigate(path);
  };

  // ==========================================
  // CUSTOMER PROFILE
  // ==========================================

  const handleProfileNavigation = () => {
    const currentAccess = sessionStorage.getItem("mtCafeAccess");

    if (currentAccess !== "customer") {
      setIsLoginPopupOpen(true);
      setIsAccountOpen(false);
      setIsMobileMenuOpen(false);
      return;
    }

    setIsAccountOpen(false);
    setIsMobileMenuOpen(false);

    navigate("/profile");
  };

  // ==========================================
  // ADMIN DASHBOARD
  // ==========================================

  const handleAdminNavigation = () => {
    const currentAccess = sessionStorage.getItem("mtCafeAccess");

    if (currentAccess !== "admin") {
      setIsLoginPopupOpen(true);
      return;
    }

    setIsAccountOpen(false);
    setIsMobileMenuOpen(false);

    navigate("/admin");
  };

  // ==========================================
  // LOGIN REDIRECT
  // ==========================================

  const handleLoginRedirect = () => {
    sessionStorage.removeItem("mtCafeAccess");
    sessionStorage.removeItem("mtCafeToken");
    sessionStorage.removeItem("mtCafeUser");

    setAccess(null);
    setCustomerUser(null);

    setNotifications([]);
    setUnreadCount(0);
    setSelectedNotification(null);

    setIsLoginPopupOpen(false);
    setIsAccountOpen(false);
    setIsNotificationOpen(false);
    setIsMobileMenuOpen(false);

    window.location.assign("/");
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = async () => {
    // Close the menus first so the popup is the only thing on screen.
    setIsAccountOpen(false);
    setIsMobileMenuOpen(false);

    const confirmed = await confirm({
      title: "Log out?",
      message: "Are you sure you want to log out of your account?",
      confirmLabel: "Yes, log out",
      cancelLabel: "Cancel",
      tone: "warning",
    });

    if (!confirmed) return;

    sessionStorage.removeItem("mtCafeAccess");
    sessionStorage.removeItem("mtCafeToken");
    sessionStorage.removeItem("mtCafeUser");

    setAccess(null);
    setCustomerUser(null);

    setNotifications([]);
    setUnreadCount(0);
    setSelectedNotification(null);

    setIsAccountOpen(false);
    setIsNotificationOpen(false);
    setIsMobileMenuOpen(false);

    window.location.assign("/");
  };

  // ==========================================
  // NOTIFICATION ICON
  // ==========================================

  const getNotificationIcon = (type: string) => {
    if (type === "payment") {
      return Gift;
    }

    return Coffee;
  };

  // ==========================================
  // RENDER
  // ==========================================

  const notificationHeader = (
    <>
                    {/* HEADER */}
                    <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100">
                      <div>
                        <h3 className="font-bold text-black text-lg">
                          Notifications
                        </h3>

                        <p className="text-xs text-gray-400">
                          {isCustomer
                            ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}`
                            : "Your latest cafe updates"}
                        </p>
                      </div>

                      {isCustomer && unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="text-xs font-semibold text-gray-500 hover:text-black"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

    </>
  );

  const notificationList = (
    <>
                    {/* NOTIFICATION LIST */}
                    <div className="max-h-[350px] overflow-y-auto">

                      {/* GUEST / ADMIN */}
                      {!isCustomer && (
                        <div className="p-8 text-center">
                          <Bell
                            size={28}
                            className="mx-auto text-gray-300 mb-3"
                          />

                          <p className="text-sm font-semibold text-gray-700">
                            Customer Notifications
                          </p>

                          <p className="text-xs text-gray-400 mt-2">
                            Log in to your customer account to view your order
                            and payment notifications.
                          </p>
                        </div>
                      )}

                      {/* LOADING */}
                      {isCustomer && isNotificationsLoading && (
                        <div className="p-8 text-center">
                          <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin mx-auto" />

                          <p className="text-xs text-gray-400 mt-3">
                            Loading notifications...
                          </p>
                        </div>
                      )}

                      {/* ERROR */}
                      {isCustomer &&
                        !isNotificationsLoading &&
                        notificationError && (
                          <div className="p-6 text-center">
                            <p className="text-xs text-red-500">
                              {notificationError}
                            </p>

                            <button
                              onClick={loadNotifications}
                              className="text-xs font-semibold text-black mt-3 underline"
                            >
                              Try again
                            </button>
                          </div>
                        )}

                      {/* EMPTY STATE */}
                      {isCustomer &&
                        !isNotificationsLoading &&
                        !notificationError &&
                        notifications.length === 0 && (
                          <div className="p-8 text-center">
                            <Bell
                              size={30}
                              className="mx-auto text-gray-300 mb-3"
                            />

                            <p className="text-sm font-semibold text-gray-700">
                              No notifications yet
                            </p>

                            <p className="text-xs text-gray-400 mt-2">
                              Your order and payment updates will appear here.
                            </p>
                          </div>
                        )}

                      {/* ACTUAL DATABASE NOTIFICATIONS */}
                      {isCustomer &&
                        !isNotificationsLoading &&
                        !notificationError &&
                        notifications.map((notification) => {
                          const Icon = getNotificationIcon(
                            notification.notification_type
                          );

                          const isRead = Boolean(
                            Number(notification.is_read)
                          );

                          return (
                            <button
                              key={notification.id}
                              type="button"
                              onClick={() =>
                                handleNotificationClick(notification)
                              }
                              className={`w-full flex gap-3 p-4 border-b border-gray-50 text-left transition hover:bg-gray-100 ${
                                !isRead ? "bg-gray-50/70" : "bg-white"
                              }`}
                            >
                              {/* CUSTOMER PHOTO (or icon if no photo) */}
                              {customerUser?.profilePicture ? (
                                <div className="relative w-10 h-10 shrink-0">
                                  <img
                                    src={customerUser.profilePicture}
                                    alt={customerUser.fullName || "Customer"}
                                    className="w-10 h-10 rounded-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-gray-100 flex items-center justify-center">
                                    <Icon size={11} className="text-gray-700" />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                                  <Icon
                                    size={19}
                                    className="text-gray-700"
                                  />
                                </div>
                              )}

                              {/* CONTENT */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="text-sm font-bold text-black">
                                    {notification.title}
                                  </h4>

                                  {!isRead && (
                                    <span className="w-2 h-2 bg-black rounded-full shrink-0" />
                                  )}
                                </div>

                                <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
                                  {personalize(notification.message)}
                                </p>

                                {notification.order_id && (
                                  <p className="text-[10px] text-gray-400 mt-1">
                                    Order #{notification.order_id}
                                  </p>
                                )}

                                <p className="text-[10px] text-gray-400 mt-2">
                                  {formatNotificationTime(
                                    notification.created_at
                                  )}
                                </p>

                                <p className="text-[10px] font-semibold text-black mt-2">
                                  Click to view message
                                </p>
                              </div>
                            </button>
                          );
                        })}
                    </div>

    </>
  );

  const notificationFooter = (
    <>
                    {/* FOOTER */}
                    <div className="p-3 text-center border-t border-gray-50">
                      <span className="text-xs text-gray-400">
                        {isCustomer && notifications.length > 0
                          ? "Your notification history"
                          : "You're all caught up!"}
                      </span>
                    </div>
    </>
  );

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-white/90 backdrop-blur-md shadow-sm py-3"
            : "bg-transparent py-6"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">

          {/* LOGO */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate("/home")}
          >
            <img
              src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777540886/logz_bikk8k.webp"
              alt="M&T Cafe Logo"
              className="w-10 h-10 object-cover rounded-lg"
            />

            <span className="text-xl md:text-2xl font-bold tracking-tighter text-black">
              M&T CAFE
            </span>
          </motion.div>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link, index) => (
              <motion.button
                key={link.name}
                onClick={() => navigate(link.href)}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`text-sm font-medium transition-colors ${
                  location.pathname === link.href
                    ? "text-black underline underline-offset-8 decoration-2"
                    : "text-gray-600 hover:text-black"
                }`}
              >
                {link.name}
              </motion.button>
            ))}

            {/* CART BUTTON */}
            <button
              ref={cartButtonRef}
              onClick={() => handleProtectedNavigation("/order")}
              className="relative flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-black transition-colors"
            >
              <ShoppingBag size={18} />
              Cart

              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-3 bg-black text-white text-[10px] px-2 py-0.5 rounded-full"
                >
                  {itemCount}
                </motion.span>
              )}
            </button>

            {/* ORDER BUTTON */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate("/menu")}
              className="bg-black text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-gray-800 transition-colors"
            >
              Order Now
            </motion.button>
          </div>

          {/* ACCOUNT AND NOTIFICATION ICONS */}
          <div className="flex items-center gap-1 md:gap-3">

            {/* NOTIFICATION BUTTON */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotificationOpen(!isNotificationOpen);
                  setIsAccountOpen(false);

                  if (isCustomer) {
                    loadNotifications();
                  }
                }}
                className="relative p-2 md:p-2.5 rounded-full hover:bg-gray-100 transition text-gray-700"
                aria-label="Notifications"
              >
                <Bell size={21} />

                {isCustomer && unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {/* NOTIFICATION DROPDOWN */}
              <AnimatePresence>
                {isNotificationOpen && !isMobile && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-14 w-[320px] sm:w-[370px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[60]"
                  >
                    {notificationHeader}

                    {notificationList}

                    {notificationFooter}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ACCOUNT BUTTON */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsAccountOpen(!isAccountOpen);
                  setIsNotificationOpen(false);
                }}
                className="flex items-center gap-2 p-1 md:p-2 rounded-full hover:bg-gray-100 transition"
                aria-label="Account"
              >
                <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center overflow-hidden">
                  {isLoggedIn && customerUser?.profilePicture ? (
                    <img
                      src={customerUser.profilePicture}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserRound size={19} />
                  )}
                </div>

                <span className="hidden lg:block text-sm font-semibold text-gray-700">
                  {isAdmin
                    ? "Admin"
                    : isCustomer
                    ? "My Account"
                    : isGuest
                    ? "Guest"
                    : "Account"}
                </span>
              </button>

              {/* ACCOUNT DROPDOWN */}
              <AnimatePresence>
                {isAccountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-14 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden"
                  >
                    <div className="p-5 border-b border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden shrink-0">
                          {isLoggedIn && customerUser?.profilePicture ? (
                            <img
                              src={customerUser.profilePicture}
                              alt="Profile"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UserRound
                              size={22}
                              className="text-gray-700"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="font-bold text-black truncate">
                            {isAdmin
                              ? customerUser?.fullName || "Administrator"
                              : isCustomer
                              ? customerUser?.fullName || "Welcome Back!"
                              : isGuest
                              ? "Guest Visitor"
                              : "Welcome!"}
                          </h3>

                          <p className="text-xs text-gray-400 truncate">
                            {isAdmin
                              ? "Administrator Account"
                              : isCustomer
                              ? "Customer Account"
                              : isGuest
                              ? "Browsing as Guest"
                              : "M&T Cafe"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            isLoggedIn
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {isAdmin
                            ? "Administrator"
                            : isCustomer
                            ? "Registered Customer"
                            : "Guest Access"}
                        </span>
                      </div>
                    </div>

                    <div className="p-2">
                      {isAdmin ? (
                        <>
                          <button
                            onClick={handleAdminNavigation}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-gray-700 font-semibold hover:bg-gray-100 transition"
                          >
                            <LayoutDashboard size={18} />
                            Admin Dashboard
                          </button>

                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-600 font-semibold hover:bg-red-50 transition"
                          >
                            <LogOut size={18} />
                            Logout
                          </button>
                        </>
                      ) : isCustomer ? (
                        <>
                          <button
                            onClick={handleProfileNavigation}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-gray-700 font-semibold hover:bg-gray-100 transition"
                          >
                            <UserRound size={18} />
                            My Profile
                          </button>

                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-600 font-semibold hover:bg-red-50 transition"
                          >
                            <LogOut size={18} />
                            Logout
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="px-4 py-2 text-xs text-gray-400">
                            Sign in to unlock ordering features.
                          </p>

                          <button
                            onClick={handleLoginRedirect}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-black font-semibold hover:bg-gray-100 transition"
                          >
                            <LogIn size={18} />
                            Login to your account
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* MOBILE CART ICON */}
            <button
              ref={mobileCartRef}
              onClick={() => handleProtectedNavigation("/order")}
              aria-label="Cart"
              className="md:hidden relative p-2 rounded-full text-gray-700 active:bg-gray-100"
            >
              <ShoppingBag size={21} />

              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-black text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white"
                >
                  {itemCount > 99 ? "99+" : itemCount}
                </motion.span>
              )}
            </button>

            {/* MOBILE MENU BUTTON */}
            <div className="md:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-black"
                aria-label="Toggle navigation"
              >
                {isMobileMenuOpen ? <X size={24} /> : <MenuIcon size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* MOBILE MENU */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="md:hidden bg-white/95 backdrop-blur-md w-full absolute left-0 top-full shadow-xl flex flex-col items-center py-6 gap-4"
            >
              {navLinks.map((link) => (
                <button
                  key={link.name}
                  onClick={() => {
                    navigate(link.href);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`text-lg font-bold ${
                    location.pathname === link.href
                      ? "text-black underline underline-offset-4"
                      : "text-gray-600"
                  }`}
                >
                  {link.name}
                </button>
              ))}

              {/* MOBILE CART BUTTON */}
              <button
                onClick={() => handleProtectedNavigation("/order")}
                className="flex items-center gap-2 text-black font-bold text-lg"
              >
                <ShoppingBag size={18} />
                Cart ({itemCount})
              </button>

              <button
                onClick={() => {
                  navigate("/menu");
                  setIsMobileMenuOpen(false);
                }}
                className="bg-black text-white px-6 py-2 rounded-full font-medium"
              >
                Order Now
              </button>

              <div className="w-4/5 border-t border-gray-200 my-2" />

              {/* MOBILE ACCOUNT STATUS */}
              <div className="text-center">
                <p className="text-sm font-bold text-black">
                  {isAdmin
                    ? `Logged in as ${customerUser?.fullName || "Administrator"}`
                    : isCustomer
                    ? `Logged in as ${customerUser?.fullName || "Customer"}`
                    : "Browsing as Guest"}
                </p>

                {isAdmin && (
                  <button
                    onClick={handleAdminNavigation}
                    className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black"
                  >
                    <LayoutDashboard size={17} />
                    Admin Dashboard
                  </button>
                )}

                {isCustomer && (
                  <button
                    onClick={handleProfileNavigation}
                    className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black"
                  >
                    <UserRound size={17} />
                    My Profile
                  </button>
                )}

                <button
                  onClick={() => {
                    if (isLoggedIn) {
                      handleLogout();
                    } else {
                      handleLoginRedirect();
                    }
                  }}
                  className="mt-3 flex items-center gap-2 text-sm font-semibold text-red-600"
                >
                  {isLoggedIn ? (
                    <LogOut size={17} />
                  ) : (
                    <LogIn size={17} />
                  )}

                  {isLoggedIn ? "Logout" : "Login to your account"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* NOTIFICATIONS - PHONE BOTTOM SHEET */}
      <AnimatePresence>
        {isNotificationOpen && isMobile && (
          <motion.div
            key="notification-sheet"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsNotificationOpen(false)}
            className="fixed inset-0 z-[105] bg-black/40 flex items-end"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[80vh] bg-white rounded-t-3xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
            >
              <div className="pt-3 pb-1 flex justify-center">
                <span className="w-10 h-1.5 rounded-full bg-gray-200" />
              </div>

              {notificationHeader}

              <div className="flex-1 overflow-y-auto [&>div]:max-h-none">
                {notificationList}
              </div>

              {notificationFooter}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================== */}
      {/* NOTIFICATION MESSAGE POPUP */}
      {/* ========================================== */}

      <AnimatePresence>
        {selectedNotification && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm md:px-4"
            onClick={() => setSelectedNotification(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full md:max-w-sm bg-white rounded-t-3xl md:rounded-3xl shadow-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[90vh] overflow-y-auto"
            >
              {/* CLOSE BUTTON */}
              <button
                onClick={() => setSelectedNotification(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition"
                aria-label="Close notification"
              >
                <X size={19} className="text-gray-500" />
              </button>

              {/* NOTIFICATION ICON */}
              {customerUser?.profilePicture ? (
                <img
                  src={customerUser.profilePicture}
                  alt={customerUser.fullName || "Customer"}
                  className="w-14 h-14 rounded-full object-cover mb-5"
                  referrerPolicy="no-referrer"
                />
              ) : (
              <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
                {selectedNotification.notification_type === "payment" ? (
                  <Gift size={25} className="text-black" />
                ) : (
                  <Coffee size={25} className="text-black" />
                )}
              </div>
              )}

              {/* TITLE */}
              <h2 className="text-xl font-bold text-black pr-6">
                {selectedNotification.title}
              </h2>

              {/* MESSAGE */}
              <p className="text-sm text-gray-600 leading-relaxed mt-3 whitespace-pre-line">
                {personalize(selectedNotification.message)}
              </p>

              {/* ORDER NUMBER */}
              {selectedNotification.order_id && (
                <div className="mt-4 bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">
                    Order Number
                  </p>

                  <p className="text-sm font-bold text-black mt-1">
                    #{selectedNotification.order_id}
                  </p>
                </div>
              )}

              {/* DATE */}
              <p className="text-xs text-gray-400 mt-5">
                {formatNotificationTime(
                  selectedNotification.created_at
                )}
              </p>

              {/* READ STATUS */}
              <div className="flex items-center gap-2 mt-5 pt-4 border-t border-gray-100">
                <CheckCircle size={16} className="text-green-600" />

                <span className="text-xs font-semibold text-green-700">
                  Read
                </span>
              </div>

              {/* CLOSE BUTTON */}
              <button
                onClick={() => setSelectedNotification(null)}
                className="w-full bg-black text-white py-3 rounded-full font-semibold text-sm mt-5 hover:bg-gray-800 transition"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LOGIN REQUIRED POPUP */}
      <AnimatePresence>
        {isLoginPopupOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
            onClick={() => setIsLoginPopupOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 25, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 25, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 text-center shadow-2xl"
            >
              {/* CLOSE BUTTON */}
              <button
                onClick={() => setIsLoginPopupOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition"
                aria-label="Close popup"
              >
                <X size={20} className="text-gray-500" />
              </button>

              {/* ICON */}
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <ShoppingBag size={28} className="text-black" />
              </div>

              {/* MESSAGE */}
              <h2 className="text-2xl font-bold text-black mb-2">
                Login Required
              </h2>

              <p className="text-sm text-gray-500 leading-relaxed mb-7">
                Please log in or create an account before accessing your cart
                and placing an order at M&T Cafe.
              </p>

              {/* LOGIN BUTTON */}
              <button
                onClick={handleLoginRedirect}
                className="w-full bg-black text-white py-3 rounded-full font-semibold hover:bg-gray-800 transition"
              >
                Login / Sign Up
              </button>

              {/* CONTINUE BROWSING */}
              <button
                onClick={() => setIsLoginPopupOpen(false)}
                className="w-full mt-3 border border-gray-200 text-gray-700 py-3 rounded-full font-semibold hover:bg-gray-50 transition"
              >
                Continue Browsing
              </button>

              <p className="text-xs text-gray-400 mt-5">
                Thank you for visiting M&T Cafe!
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {dialog}
    </>
  );
});

Navbar.displayName = "Navbar";

export default Navbar;
