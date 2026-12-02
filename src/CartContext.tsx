import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";

type CartItem = {
  id: number;
  name: string;
  image: string;
  price: number;
  selectedOption?: string;
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: number, selectedOption?: string) => void;
  clearCart: () => void;
  clearSavedCart: () => void;
  increaseQty: (id: number, selectedOption?: string) => void;
  decreaseQty: (id: number, selectedOption?: string) => void;
  itemCount: number;
  subtotal: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

const readUserKey = (): string | null => {
  try {
    const user = JSON.parse(sessionStorage.getItem("mtCafeUser") || "null");
    const role = String(user?.role || "customer").toLowerCase();
    if (!user?.id || role !== "customer") return null;
    return String(user.id);
  } catch {
    return null;
  }
};

const storageKey = (userKey: string) => `mtSavedCart:${userKey}`;

const loadSaved = (userKey: string | null): CartItem[] => {
  if (!userKey) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userKey)) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          Number.isFinite(Number(item.id)) &&
          typeof item.name === "string" &&
          Number.isFinite(Number(item.price)) &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0
      )
      .map((item) => ({
        id: Number(item.id),
        name: item.name,
        image: typeof item.image === "string" ? item.image : "",
        price: Number(item.price),
        selectedOption: item.selectedOption || undefined,
        quantity: Number(item.quantity),
      }));
  } catch {
    return [];
  }
};

type Store = { userKey: string | null; items: CartItem[] };

export function CartProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store>(() => {
    const userKey = readUserKey();
    return { userKey, items: loadSaved(userKey) };
  });
  const cart = store.items;
  const saveBlocked = useRef(false);

  useEffect(() => {
    const check = () => {
      const userKey = readUserKey();
      setStore((previous) =>
        previous.userKey === userKey
          ? previous
          : { userKey, items: loadSaved(userKey) }
      );
    };
    window.addEventListener("authChanged", check);
    window.addEventListener("storage", check);
    const timer = window.setInterval(check, 1500);
    return () => {
      window.removeEventListener("authChanged", check);
      window.removeEventListener("storage", check);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!store.userKey || saveBlocked.current) return;
    try {
      if (store.items.length === 0) {
        localStorage.removeItem(storageKey(store.userKey));
      } else {
        localStorage.setItem(storageKey(store.userKey), JSON.stringify(store.items));
      }
    } catch {
      // Storage full or blocked: the cart still works for this visit.
    }
  }, [store]);

  const setCart = useCallback((update: (items: CartItem[]) => CartItem[]) => {
    saveBlocked.current = false;
    setStore((previous) => ({ ...previous, items: update(previous.items) }));
  }, []);

  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.id === item.id && i.selectedOption === item.selectedOption
      );
      if (existing) {
        return prev.map((i) =>
          i.id === item.id && i.selectedOption === item.selectedOption
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (id: number, selectedOption?: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.id === id && item.selectedOption === selectedOption))
    );
  };

  const increaseQty = (id: number, selectedOption?: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && item.selectedOption === selectedOption
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  };

  const decreaseQty = (id: number, selectedOption?: string) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id && item.selectedOption === selectedOption
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const clearCart = () => setCart(() => []);

  const clearSavedCart = useCallback(() => {
    saveBlocked.current = true;
    try {
      const userKey = readUserKey();
      if (userKey) localStorage.removeItem(storageKey(userKey));
    } catch {
      // Ignore.
    }
  }, []);

  const itemCount = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        clearSavedCart,
        increaseQty,
        decreaseQty,
        itemCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}