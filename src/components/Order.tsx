
import { useEffect, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { useCart } from "../CartContext";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Check,
  TicketCheck,
  MapPin,
  Banknote,
  QrCode,
  MessageSquare,
  Bike,
  Store,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { QRCodeSVG } from "qrcode.react";

import CustomerOrderTracker from "./CustomerOrderTracker";
import useIsMobile from "./useIsMobile";
import WaitEstimate from "./WaitEstimate";
import PickupScheduler from "./PickupScheduler";
import { API_ORIGIN } from "../config";
import {
  DeliveryDetailsCard,
  EMPTY_DELIVERY,
  formatDeliveryAddress,
  isDeliveryComplete,
  loadDeliveryDetails,
  saveDeliveryDetails,
  type DeliveryInfo,
} from "./DeliveryDetails";

export default function Order() {
  const { notify, dialog } = useDialog();
  const {
    cart,
    removeFromCart,
    increaseQty,
    decreaseQty,
    subtotal,
    clearCart,
    clearSavedCart,
    itemCount,
  } = useCart();

  const navigate = useNavigate();
  const isMobile = useIsMobile();

  // ORDER TYPE
  const [orderType, setOrderType] = useState<"delivery" | "pickup">(
    "delivery"
  );

  // PICKUP TIME (null = as soon as possible)
  const [pickupTime, setPickupTime] = useState<string | null>(null);

  // PAYMENT METHOD
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "gcash">(
    "cash"
  );

  // DELIVERY DETAILS
  // Saved phone + address from the customer's profile (auto-filled).
  const [details, setDetails] = useState<DeliveryInfo>(EMPTY_DELIVERY);
  const [detailsLoading, setDetailsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    loadDeliveryDetails()
      .then((saved) => {
        if (!cancelled) setDetails(saved);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setDetailsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [customerNotes, setCustomerNotes] = useState("");

  // DELIVERY FEE
  const deliveryFee = orderType === "delivery" ? 50 : 0;

  // PROMO STATES
  const [promoCode, setPromoCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoError, setPromoError] = useState("");

  const totalBeforeDiscount = subtotal + deliveryFee;
  const total = Math.max(0, totalBeforeDiscount - discount);

  // MODAL STATES
  const [showLoading, setShowLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showMotorcycle, setShowMotorcycle] = useState(false);

  // ORDER STATES
  const [placedOrder, setPlacedOrder] = useState<{
    id: string;
    queueNumber: string;
  } | null>(null);

  const [orderSubmitted, setOrderSubmitted] = useState(false);

  // SAMPLE QR CODE
  // This is only a demonstration QR, not a real GCash payment QR.
  const sampleQRCodeValue = "MTCafe-SAMPLE-GCASH-PAYMENT-NOT-REAL";

  // SOUND
  const playTing = () => {
    const audio = new Audio(
      "https://res.cloudinary.com/dvhx82t8x/video/upload/v1777546762/Apple_Pay_Success_Sound_Effect_iufwm3.mp3"
    );

    void audio.play().catch(() => {});
  };

  // APPLY PROMO
  const applyPromo = () => {
    const code = promoCode.trim();

    const validCodes = [
      "MTAntique2026",
      "SACStudent",
      "SeniorDiscount",
    ];

    if (validCodes.includes(code)) {
      setDiscount(Math.min(20, subtotal + deliveryFee));
      setPromoError("");
    } else {
      setDiscount(0);
      setPromoError("Code does not exist");
    }
  };

  // CHANGE ORDER TYPE
  const handleOrderTypeChange = (type: "delivery" | "pickup") => {
    setOrderType(type);
    setPromoError("");

    if (type === "delivery") {
      setPickupTime(null);
    }

    if (discount > 0) {
      setDiscount(Math.min(20, subtotal + (type === "delivery" ? 50 : 0)));
    }
  };

  // PLACE ORDER - SAVE TO MYSQL DATABASE
  const handlePlaceOrder = async () => {
    if (cart.length === 0 || showLoading || orderSubmitted) return;

    const token = sessionStorage.getItem("mtCafeToken");

    if (!token) {
      await notify({
        title: "Please sign in",
        message: "You need to sign in before placing your order.",
        confirmLabel: "Go to sign in",
        tone: "info",
      });
      navigate("/");
      return;
    }

    // VALIDATE DELIVERY ADDRESS
    if (orderType === "delivery" && !isDeliveryComplete(details)) {
      void notify({
        title: "Delivery details needed",
        message:
          "Please add your phone number, building or street, and barangay.",
        tone: "warning",
      });
      return;
    }

    const deliveryAddress =
      orderType === "delivery" ? formatDeliveryAddress(details) : "";

    if (deliveryAddress.length > 500) {
      void notify({ title: "Address too long", message: "Please shorten your delivery address.", tone: "warning" });
      return;
    }

    // VALIDATE CUSTOMER NOTES
    if (customerNotes.trim().length > 1000) {
      void notify({ title: "Notes too long", message: "Your notes must not exceed 1000 characters.", tone: "warning" });
      return;
    }

    setShowLoading(true);

    try {
      // Keep the profile in sync with what was used for this order.
      if (orderType === "delivery") {
        try {
          await saveDeliveryDetails(details);
        } catch {
          // Do not block the order if saving the profile fails.
        }
      }

      const response = await fetch(
        `${API_ORIGIN}/api/customer/orders`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderType,
            paymentMethod,
            deliveryAddress,
            customerNotes,
            promoCode: promoCode.trim(),
            pickupTime: orderType === "pickup" ? pickupTime : null,
            items: cart.map((item) => ({
              id: item.id,
              quantity: item.quantity,
              selectedOption: item.selectedOption || null,
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to place your order."
        );
      }

      setPlacedOrder({
        id: String(data.order.id),
        queueNumber: data.order.queueNumber,
      });

      setOrderSubmitted(true);
      setShowSuccess(true);

      // The order is placed, so the saved cart must not come back.
      clearSavedCart();

      playTing();

    } catch (error) {
      console.error("Unable to place order:", error);

      void notify({
        title: "Order not placed",
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong while placing your order.",
        tone: "error",
      });

    } finally {
      setShowLoading(false);
    }
  };

  // SUCCESS MODAL
  const handleSuccessClose = () => {
    setShowSuccess(false);

    if (orderType === "delivery") {
      setShowMotorcycle(true);
    } else {
      clearCart();
    }
  };

  // MOTORCYCLE MODAL
  const handleMotorcycleClose = () => {
    setShowMotorcycle(false);
    clearCart();
  };

  const trackerBlock = (
    <>
        {/* CUSTOMER ORDER TRACKER */}
        {placedOrder && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <div className="bg-white p-5 md:p-7 rounded-3xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="bg-amber-100 p-3 rounded-full">
                  <TicketCheck
                    className="text-amber-700"
                    size={25}
                  />
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Your order has been submitted
                  </p>

                  <h2 className="text-2xl font-black">
                    Queue Number: {placedOrder.queueNumber}
                  </h2>
                </div>
              </div>
            </div>

            <CustomerOrderTracker
              key={placedOrder.id}
              orderId={placedOrder.id}
            />
          </motion.div>
        )}

        {/* ACTIVE ORDER FROM THIS OR ANOTHER DEVICE */}
        {!placedOrder && <CustomerOrderTracker />}

    </>
  );

  const modals = (
    <>
      {/* LOADING MODAL */}
      <AnimatePresence>
        {showLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
          >
            <div className="bg-white p-8 rounded-3xl text-center">
              <div className="animate-spin w-10 h-10 border-4 border-black border-t-transparent rounded-full mx-auto" />

              <p className="mt-4 font-bold">
                Processing your order...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUCCESS MODAL */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50 md:p-4"
          >
            <motion.div
              initial={isMobile ? { y: "100%" } : { scale: 0.8, y: 20 }}
              animate={isMobile ? { y: 0 } : { scale: 1, y: 0 }}
              exit={isMobile ? { y: "100%" } : { scale: 0.8 }}
              transition={isMobile ? { type: "spring", damping: 30, stiffness: 300 } : undefined}
              className="bg-white px-6 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:p-10 rounded-t-3xl md:rounded-3xl text-center md:max-w-sm w-full"
            >
              <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                <Check className="text-green-600" size={30} />
              </div>

              <h2 className="text-2xl font-black mt-4">
                Order Placed!
              </h2>

              <p className="text-gray-500 mt-2">
                Your order has been successfully submitted.
              </p>

              {placedOrder && (
                <div className="bg-amber-50 rounded-2xl p-5 mt-5">
                  <p className="text-xs font-bold uppercase text-amber-700">
                    Your Queue Number
                  </p>

                  <p className="text-4xl font-black text-amber-800 mt-1">
                    {placedOrder.queueNumber}
                  </p>
                </div>
              )}

              <div className="bg-gray-50 rounded-xl p-3 mt-4">
                <p className="text-xs text-gray-500">
                  Payment Method
                </p>

                <p className="font-bold mt-1">
                  {paymentMethod === "gcash"
                    ? "GCash QR"
                    : orderType === "delivery"
                      ? "Cash on Delivery"
                      : "Cash at Counter"}
                </p>

                <p className="text-xs text-amber-700 mt-2">
                  Payment Status: Pending
                </p>
              </div>

              <p className="text-sm text-gray-500 mt-4">
                Keep your queue number and check your order progress.
              </p>

              <button
                onClick={handleSuccessClose}
                className="mt-6 w-full bg-black text-white px-6 py-3 rounded-full font-bold"
              >
                View My Order
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MOTORCYCLE ANIMATION */}
      <AnimatePresence>
        {showMotorcycle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="text-white text-center w-full max-w-xs md:max-w-none"
            >
              <div className="text-6xl">
                🏍️💨
              </div>

              <p className="mt-4 font-bold text-xl">
                Your delivery order has been submitted!
              </p>

              <p className="text-sm text-gray-300 mt-2">
                Track your order below for its preparation status.
              </p>

              <button
                onClick={handleMotorcycleClose}
                className="mt-5 w-full md:w-auto px-8 py-3 bg-white text-black rounded-full font-bold"
              >
                Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );

  if (isMobile) {
    return (
      <div className="min-h-screen bg-[#f6f5f3] font-sans text-black">
        <div
          className={`px-4 pt-24 space-y-5 ${
            cart.length > 0 && !orderSubmitted ? "pb-44" : "pb-12"
          }`}
        >
          {placedOrder ? (
            <div className="space-y-5">
              <div className="bg-black text-white rounded-3xl p-6 text-center">
                <div className="w-14 h-14 mx-auto rounded-full bg-white/10 flex items-center justify-center">
                  <Check size={28} />
                </div>

                <p className="text-xs font-bold tracking-widest uppercase text-gray-400 mt-4">
                  Order submitted
                </p>

                <h1 className="text-4xl font-black mt-1">
                  {placedOrder.queueNumber}
                </h1>

                <p className="text-sm text-gray-400 mt-2">
                  Keep this queue number. Your progress updates below.
                </p>
              </div>

              <CustomerOrderTracker
                key={placedOrder.id}
                orderId={placedOrder.id}
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => navigate("/menu")}
                  className="bg-black text-white py-3.5 rounded-2xl font-black text-sm active:scale-95 transition"
                >
                  Order more
                </button>

                <button
                  onClick={() => navigate("/home")}
                  className="bg-white border border-gray-200 py-3.5 rounded-2xl font-black text-sm active:scale-95 transition"
                >
                  Back to home
                </button>
              </div>
            </div>
          ) : (
            <CustomerOrderTracker />
          )}

          {cart.length === 0 ? (
            !placedOrder && (
              <div className="flex flex-col items-center text-center pt-16">
                <div className="bg-white p-7 rounded-full mb-6">
                  <ShoppingBag className="w-12 h-12 text-gray-300" />
                </div>

                <h2 className="text-2xl font-black">Your cart is empty</h2>

                <p className="text-gray-500 text-sm mt-2">
                  Add something delicious from our menu!
                </p>

                <button
                  onClick={() => navigate("/menu")}
                  className="mt-6 bg-black text-white px-8 py-3.5 rounded-full font-black text-sm active:scale-95 transition"
                >
                  Explore Menu
                </button>
              </div>
            )
          ) : (
            <>
              {/* HEADER */}
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                    Checkout
                  </p>
                  <h1 className="text-3xl font-black mt-1">
                    Your Cart
                    <span className="text-gray-400"> ({itemCount})</span>
                  </h1>
                </div>

                <button
                  onClick={clearCart}
                  className="text-xs text-gray-400 font-black uppercase underline pb-1"
                >
                  Clear all
                </button>
              </div>

              {/* CART ITEMS */}
              <div className="bg-white rounded-3xl divide-y divide-gray-100 overflow-hidden">
                {cart.map((item) => (
                  <div
                    key={`${item.id}-${item.selectedOption}`}
                    className="p-3.5 flex gap-3 items-center"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 rounded-2xl object-cover shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-black text-sm leading-tight">
                          {item.name}
                        </h3>

                        <button
                          onClick={() =>
                            removeFromCart(item.id, item.selectedOption)
                          }
                          aria-label="Remove item"
                          className="text-gray-300 active:text-red-500 shrink-0"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>

                      {item.selectedOption && (
                        <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                          {item.selectedOption}
                        </p>
                      )}

                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-1 bg-gray-100 rounded-full p-1">
                          <button
                            onClick={() =>
                              decreaseQty(item.id, item.selectedOption)
                            }
                            className="w-7 h-7 rounded-full bg-white flex items-center justify-center active:scale-90 transition"
                          >
                            <Minus size={14} />
                          </button>

                          <span className="w-6 text-center text-sm font-black">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              increaseQty(item.id, item.selectedOption)
                            }
                            className="w-7 h-7 rounded-full bg-white flex items-center justify-center active:scale-90 transition"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <p className="font-black text-sm">
                          ₱{(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* ORDER TYPE */}
              <div className="bg-white rounded-3xl p-4">
                <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">
                  How do you want it?
                </p>

                <div className="grid grid-cols-2 gap-2 bg-gray-100 rounded-2xl p-1">
                  <button
                    onClick={() => handleOrderTypeChange("delivery")}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition ${
                      orderType === "delivery"
                        ? "bg-black text-white shadow"
                        : "text-gray-600"
                    }`}
                  >
                    <Bike size={17} />
                    Delivery
                  </button>

                  <button
                    onClick={() => handleOrderTypeChange("pickup")}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition ${
                      orderType === "pickup"
                        ? "bg-black text-white shadow"
                        : "text-gray-600"
                    }`}
                  >
                    <Store size={17} />
                    Dine-in / Pickup
                  </button>
                </div>

                {orderType === "delivery" && (
                  <div className="mt-4">
                    <DeliveryDetailsCard
                      value={details}
                      onChange={setDetails}
                      loading={detailsLoading}
                    />
                  </div>
                )}

                <div className="mt-4">
                  <label className="text-sm font-bold flex items-center gap-2 mb-2">
                    <MessageSquare size={16} />
                    Order Notes
                    <span className="text-gray-400 font-normal">
                      (Optional)
                    </span>
                  </label>

                  <textarea
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Special instructions..."
                    rows={2}
                    maxLength={1000}
                    className="w-full border border-gray-200 bg-gray-50 p-3 rounded-2xl text-base outline-none focus:border-black resize-none"
                  />
                </div>
              </div>

              {/* PAYMENT */}
              <div className="bg-white rounded-3xl p-4">
                <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">
                  Payment
                </p>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={`w-full flex items-center gap-3 border-2 rounded-2xl p-3.5 text-left transition ${
                      paymentMethod === "cash"
                        ? "border-black bg-gray-50"
                        : "border-gray-100"
                    }`}
                  >
                    <Banknote size={22} className="shrink-0" />

                    <div className="flex-1">
                      <p className="font-black text-sm">
                        {orderType === "delivery"
                          ? "Cash on Delivery"
                          : "Cash at Counter"}
                      </p>
                      <p className="text-xs text-gray-400">Pay with cash</p>
                    </div>

                    {paymentMethod === "cash" && (
                      <Check size={18} className="text-green-600" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("gcash")}
                    className={`w-full flex items-center gap-3 border-2 rounded-2xl p-3.5 text-left transition ${
                      paymentMethod === "gcash"
                        ? "border-black bg-gray-50"
                        : "border-gray-100"
                    }`}
                  >
                    <QrCode size={22} className="shrink-0" />

                    <div className="flex-1">
                      <p className="font-black text-sm">GCash QR</p>
                      <p className="text-xs text-gray-400">QR payment option</p>
                    </div>

                    {paymentMethod === "gcash" && (
                      <Check size={18} className="text-green-600" />
                    )}
                  </button>
                </div>

                {paymentMethod === "gcash" && (
                  <div className="mt-4 border border-gray-200 rounded-2xl p-4 text-center">
                    <p className="text-xs text-gray-500 mb-3">
                      Scan the sample QR code below.
                    </p>

                    <div className="inline-flex bg-white border border-gray-200 rounded-xl p-3">
                      <QRCodeSVG
                        value={sampleQRCodeValue}
                        size={160}
                        level="H"
                        includeMargin
                      />
                    </div>

                    <p className="text-2xl font-black mt-3">
                      ₱{total.toFixed(2)}
                    </p>

                    <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-left">
                      <p className="text-xs font-black text-amber-800">
                        SAMPLE QR ONLY
                      </p>
                      <p className="text-xs text-amber-700 mt-1">
                        This is a demonstration QR code and cannot accept real
                        GCash payments.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* PROMO + SUMMARY */}
              <div className="bg-white rounded-3xl p-4">
                <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">
                  Promo Code
                </p>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <TicketCheck
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="text"
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(e) => {
                        setPromoCode(e.target.value);
                        setPromoError("");
                        setDiscount(0);
                      }}
                      className="w-full border border-gray-200 bg-gray-50 py-3 pl-10 pr-3 rounded-2xl text-base outline-none focus:border-black"
                    />
                  </div>

                  <button
                    onClick={applyPromo}
                    className="bg-black text-white px-5 rounded-2xl font-bold text-sm active:scale-95 transition"
                  >
                    Apply
                  </button>
                </div>

                {promoError && (
                  <p className="text-red-500 text-xs mt-2">{promoError}</p>
                )}

                {discount > 0 && (
                  <p className="text-green-600 text-xs mt-2">
                    ₱{discount.toFixed(2)} discount applied!
                  </p>
                )}

                <div className="border-t border-gray-100 mt-4 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Subtotal</span>
                    <span>₱{subtotal.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">
                      {orderType === "delivery" ? "Delivery Fee" : "Service Fee"}
                    </span>
                    <span>₱{deliveryFee.toFixed(2)}</span>
                  </div>

                  {discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-₱{discount.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-400 mt-4">
                  {paymentMethod === "cash"
                    ? orderType === "delivery"
                      ? "Please prepare your cash payment when your order arrives."
                      : "Please pay at the counter when you collect your order."
                    : "Your selected GCash QR is currently a sample for demonstration only."}
                </p>
              </div>
            </>
          )}
        </div>

        {/* STICKY CHECKOUT BAR */}
        {cart.length > 0 && !orderSubmitted && (
          <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-100 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-4">
            <div>
              <p className="text-xs text-gray-400">Total</p>
              <p className="text-xl font-black leading-tight">
                ₱{total.toFixed(2)}
              </p>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={showLoading || orderSubmitted}
              className="flex-1 bg-black text-white py-3.5 rounded-2xl font-black disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition"
            >
              {showLoading ? "Processing..." : "Place Order"}
            </button>
          </div>
        )}

        {modals}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans text-black">

      <div className="px-4 md:px-8 pb-10 pt-28 md:pt-32 max-w-7xl mx-auto space-y-14">

        {trackerBlock}

        {/* CART AND ORDER SUMMARY */}
        {cart.length === 0 ? (
          !placedOrder && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-24 text-center"
            >
              <div className="bg-white p-10 rounded-full mb-8">
                <ShoppingBag className="w-16 h-16 text-gray-300" />
              </div>

              <h2 className="text-3xl font-black mb-3">
                Your cart is empty
              </h2>

              <p className="text-gray-500 mb-6">
                Add something delicious from our menu!
              </p>

              <button
                onClick={() => navigate("/menu")}
                className="bg-black text-white px-10 py-4 rounded-2xl font-black"
              >
                Explore Menu
              </button>
            </motion.div>
          )
        ) : (

          <div className="grid grid-cols-12 gap-10">

            {/* LEFT SIDE */}
            <div className="col-span-12 lg:col-span-8 flex flex-col gap-10">

              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black">
                  Your Cart ({itemCount})
                </h2>

                <button
                  onClick={clearCart}
                  className="text-xs text-gray-400 font-black uppercase underline"
                >
                  Clear All
                </button>
              </div>

              <AnimatePresence>
                {cart.map((item) => (
                  <motion.div
                    key={`${item.id}-${item.selectedOption}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-white p-4 sm:p-5 rounded-3xl flex gap-4 sm:gap-6 items-center"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl object-cover shrink-0"
                    />

                    <div className="flex-1">
                      <div className="flex justify-between gap-3">
                        <h3 className="font-black">
                          {item.name}
                        </h3>

                        <p className="font-black">
                          ₱{(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>

                      {item.selectedOption && (
                        <p className="text-xs text-gray-400 mt-1">
                          Option: {item.selectedOption}
                        </p>
                      )}

                      <div className="flex items-center gap-3 mt-4">
                        <button
                          onClick={() =>
                            decreaseQty(item.id, item.selectedOption)
                          }
                          className="p-2 bg-gray-100 rounded-full"
                        >
                          <Minus size={16} />
                        </button>

                        <span className="font-black">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() =>
                            increaseQty(item.id, item.selectedOption)
                          }
                          className="p-2 bg-gray-100 rounded-full"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        removeFromCart(item.id, item.selectedOption)
                      }
                    >
                      <Trash2 className="text-red-500" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* RIGHT SIDE */}
            <div className="col-span-12 lg:col-span-4">

              <div className="bg-white p-6 rounded-3xl mt-10">

                <h2 className="text-xl font-black mb-6">
                  Order Summary
                </h2>

                {/* ORDER TYPE */}
                <div className="mb-6">
                  <p className="text-sm font-bold mb-2">
                    Order Type
                  </p>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOrderTypeChange("delivery")}
                      className={`flex-1 py-3 rounded-lg font-bold transition ${
                        orderType === "delivery"
                          ? "bg-black text-white"
                          : "bg-gray-200 hover:bg-gray-300"
                      }`}
                    >
                      Delivery
                    </button>

                    <button
                      onClick={() => handleOrderTypeChange("pickup")}
                      className={`flex-1 py-3 rounded-lg font-bold transition ${
                        orderType === "pickup"
                          ? "bg-black text-white"
                          : "bg-gray-200 hover:bg-gray-300"
                      }`}
                    >
                      Dine-in / Pickup
                    </button>
                  </div>
                </div>

                {/* DELIVERY DETAILS */}
                {orderType === "delivery" && (
                  <div className="mb-6">
                    <DeliveryDetailsCard
                      value={details}
                      onChange={setDetails}
                      loading={detailsLoading}
                    />
                  </div>
                )}

                {/* PICKUP TIME */}
                {orderType === "pickup" && (
                  <PickupScheduler
                    value={pickupTime}
                    onChange={setPickupTime}
                  />
                )}

                {/* CUSTOMER NOTES */}
                <div className="mb-6">
                  <label className="text-sm font-bold flex items-center gap-2 mb-2">
                    <MessageSquare size={16} />
                    Order Notes
                    <span className="text-gray-400 font-normal">
                      (Optional)
                    </span>
                  </label>

                  <textarea
                    value={customerNotes}
                    onChange={(e) =>
                      setCustomerNotes(e.target.value)
                    }
                    placeholder="Special instructions for your order..."
                    rows={2}
                    maxLength={1000}
                    className="w-full border border-gray-200 p-3 rounded-xl text-sm outline-none focus:border-black resize-none"
                  />
                </div>

                {/* PAYMENT METHOD */}
                <div className="mb-6">
                  <p className="text-sm font-bold mb-3">
                    Payment Method
                  </p>

                  <div className="grid grid-cols-2 gap-3">

                    {/* CASH */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("cash")}
                      className={`border-2 rounded-xl p-4 text-left transition ${
                        paymentMethod === "cash"
                          ? "border-black bg-gray-50"
                          : "border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      <Banknote
                        size={25}
                        className="mb-3"
                      />

                      <p className="font-black text-sm">
                        {orderType === "delivery"
                          ? "Cash on Delivery"
                          : "Cash at Counter"}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        Pay with cash
                      </p>

                      {paymentMethod === "cash" && (
                        <div className="flex items-center gap-1 mt-3 text-green-600 text-xs font-bold">
                          <Check size={14} />
                          Selected
                        </div>
                      )}
                    </button>

                    {/* GCASH */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("gcash")}
                      className={`border-2 rounded-xl p-4 text-left transition ${
                        paymentMethod === "gcash"
                          ? "border-black bg-gray-50"
                          : "border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      <QrCode
                        size={25}
                        className="mb-3"
                      />

                      <p className="font-black text-sm">
                        GCash QR
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        QR payment option
                      </p>

                      {paymentMethod === "gcash" && (
                        <div className="flex items-center gap-1 mt-3 text-green-600 text-xs font-bold">
                          <Check size={14} />
                          Selected
                        </div>
                      )}
                    </button>
                  </div>
                </div>

                {/* SAMPLE GCASH QR */}
                <AnimatePresence>
                  {paymentMethod === "gcash" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden mb-6"
                    >
                      <div className="border border-gray-200 rounded-2xl p-5 text-center">

                        <h3 className="font-black text-lg">
                          GCash QR Payment
                        </h3>

                        <p className="text-xs text-gray-500 mt-1 mb-4">
                          Scan the sample QR code below.
                        </p>

                        <div className="inline-flex bg-white border border-gray-200 rounded-xl p-4">
                          <QRCodeSVG
                            value={sampleQRCodeValue}
                            size={180}
                            level="H"
                            includeMargin
                          />
                        </div>

                        <div className="mt-4">
                          <p className="text-xs text-gray-500">
                            Order Total
                          </p>

                          <p className="text-2xl font-black mt-1">
                            ₱{total.toFixed(2)}
                          </p>
                        </div>

                        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3">
                          <p className="text-xs font-black text-amber-800">
                            SAMPLE QR ONLY
                          </p>

                          <p className="text-xs text-amber-700 mt-1">
                            This is a demonstration QR code and cannot accept real GCash payments.
                          </p>
                        </div>

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* SUBTOTAL */}
                <div className="flex justify-between mb-3 text-sm">
                  <span>Subtotal</span>
                  <span>₱{subtotal.toFixed(2)}</span>
                </div>

                {/* DELIVERY */}
                <div className="flex justify-between mb-3 text-sm">
                  <span>
                    {orderType === "delivery" ? "Delivery Fee" : "Service Fee"}
                  </span>

                  <span>₱{deliveryFee.toFixed(2)}</span>
                </div>

                {/* DISCOUNT */}
                {discount > 0 && (
                  <div className="flex justify-between mb-3 text-sm text-green-600">
                    <span>Discount</span>
                    <span>-₱{discount.toFixed(2)}</span>
                  </div>
                )}

                {/* PROMO INPUT */}
                <div className="mt-5">
                  <div className="relative">
                    <TicketCheck
                      size={17}
                      className="absolute left-3 top-3 text-gray-400"
                    />

                    <input
                      type="text"
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(e) => {
                        setPromoCode(e.target.value);
                        setPromoError("");
                        setDiscount(0);
                      }}
                      className="w-full border p-2.5 pl-10 rounded-lg text-sm outline-none focus:border-black"
                    />
                  </div>

                  <button
                    onClick={applyPromo}
                    className="w-full mt-2 bg-gray-200 hover:bg-gray-300 py-2 rounded-lg font-bold transition"
                  >
                    Apply Code
                  </button>

                  {promoError && (
                    <p className="text-red-500 text-xs mt-2">
                      {promoError}
                    </p>
                  )}

                  {discount > 0 && (
                    <p className="text-green-600 text-xs mt-2">
                      ₱{discount.toFixed(2)} discount applied!
                    </p>
                  )}
                </div>

                {/* TOTAL */}
                <div className="border-t pt-4 flex justify-between font-black text-lg mt-5">
                  <span>Total</span>
                  <span>₱{total.toFixed(2)}</span>
                </div>

                {/* PAYMENT REMINDER */}
                <p className="text-xs text-gray-400 mt-3">
                  {paymentMethod === "cash"
                    ? orderType === "delivery"
                      ? "Please prepare your cash payment when your order arrives."
                      : "Please pay at the counter when you collect your order."
                    : "Your selected GCash QR is currently a sample for demonstration only."}
                </p>

                {/* ESTIMATED WAIT (not shown for a scheduled pickup) */}
                {!(orderType === "pickup" && pickupTime) && (
                  <div className="mt-5">
                    <WaitEstimate />
                  </div>
                )}

                {/* PLACE ORDER */}
                <button
                  onClick={handlePlaceOrder}
                  disabled={showLoading || orderSubmitted}
                  className="w-full mt-6 bg-black text-white py-4 rounded-2xl font-black disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-800 transition"
                >
                  {showLoading ? "Processing..." : "Place Order"}
                </button>

              </div>
            </div>

          </div>
        )}
      </div>

      {modals}

      {dialog}

    </div>
  );
}
