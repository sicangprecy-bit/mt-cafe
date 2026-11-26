
export type OrderStatus =
  | "Pending"
  | "Preparing"
  | "Ready"
  | "Completed"
  | "Cancelled";

export type OrderType = "delivery" | "pickup";

export interface OrderItem {
  id?: string | number;
  name: string;
  quantity: number;
  price: number;
  image?: string;
  [key: string]: unknown;
}

export interface CafeOrder {
  id: string;
  queueNumber: string;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  orderType: OrderType;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

const ORDERS_KEY = "mtCafeOrders";
const ACTIVE_ORDER_KEY = "mtCafeActiveOrder";
const CUSTOMER_ID_KEY = "mtCafeCustomerId";

const EVENT_NAME = "mtCafeOrdersUpdated";
const CHANNEL_NAME = "mtCafeOrderChannel";

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return null;
  }

  return new BroadcastChannel(CHANNEL_NAME);
}

function notifyChanges() {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new Event(EVENT_NAME));

  const channel = getChannel();
  channel?.postMessage({ type: "orders-updated" });
  channel?.close();
}

export function getCustomerId(): string {
  let customerId = localStorage.getItem(CUSTOMER_ID_KEY);

  if (!customerId) {
    customerId = crypto.randomUUID();
    localStorage.setItem(CUSTOMER_ID_KEY, customerId);
  }

  return customerId;
}

export function getOrders(): CafeOrder[] {
  try {
    const saved = localStorage.getItem(ORDERS_KEY);
    return saved ? JSON.parse(saved) as CafeOrder[] : [];
  } catch {
    return [];
  }
}

function saveOrders(orders: CafeOrder[]) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  notifyChanges();
}

function generateQueueNumber(orders: CafeOrder[]): string {
  const highestNumber = orders.reduce((highest, order) => {
    const number = Number(order.queueNumber.replace(/^A/, ""));
    return Number.isFinite(number) ? Math.max(highest, number) : highest;
  }, 0);

  return `A${String(highestNumber + 1).padStart(3, "0")}`;
}

export function createOrder(data: {
  customerName?: string;
  items: OrderItem[];
  orderType: OrderType;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
}): CafeOrder {
  const orders = getOrders();
  const now = new Date().toISOString();

  const order: CafeOrder = {
    id: crypto.randomUUID(),
    queueNumber: generateQueueNumber(orders),
    customerId: getCustomerId(),
    customerName: data.customerName?.trim() || "Customer",
    items: data.items,
    orderType: data.orderType,
    subtotal: data.subtotal,
    deliveryFee: data.deliveryFee,
    discount: data.discount,
    total: data.total,
    status: "Pending",
    createdAt: now,
    updatedAt: now,
  };

  saveOrders([order, ...orders]);
  localStorage.setItem(ACTIVE_ORDER_KEY, order.id);

  return order;
}

export function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): CafeOrder | null {
  const orders = getOrders();
  let updatedOrder: CafeOrder | null = null;

  const updatedOrders = orders.map((order) => {
    if (order.id !== orderId) return order;

    updatedOrder = {
      ...order,
      status,
      updatedAt: new Date().toISOString(),
    };

    return updatedOrder;
  });

  if (!updatedOrder) return null;

  saveOrders(updatedOrders);
  return updatedOrder;
}

export function getActiveCustomerOrder(): CafeOrder | null {
  const orderId = localStorage.getItem(ACTIVE_ORDER_KEY);
  if (!orderId) return null;

  return getOrders().find((order) => order.id === orderId) ?? null;
}

export function getCustomerOrders(): CafeOrder[] {
  const customerId = getCustomerId();

  return getOrders().filter(
    (order) => order.customerId === customerId
  );
}

export function clearActiveOrder() {
  localStorage.removeItem(ACTIVE_ORDER_KEY);
}

export function subscribeToOrderChanges(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === ORDERS_KEY) callback();
  };

  const handleCustomEvent = () => callback();

  const channel = getChannel();
  const handleChannelMessage = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(EVENT_NAME, handleCustomEvent);
  channel?.addEventListener("message", handleChannelMessage);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(EVENT_NAME, handleCustomEvent);
    channel?.removeEventListener("message", handleChannelMessage);
    channel?.close();
  };
}
