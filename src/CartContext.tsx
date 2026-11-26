import { createContext, useContext, useState, ReactNode } from "react";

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
  increaseQty: (id: number, selectedOption?: string) => void;
  decreaseQty: (id: number, selectedOption?: string) => void;
  itemCount: number;
  subtotal: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  // 🛒 ADD TO CART (MERGE SAME ITEM + OPTION)
  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) =>
          i.id === item.id &&
          i.selectedOption === item.selectedOption
      );

      if (existing) {
        return prev.map((i) =>
          i.id === item.id &&
          i.selectedOption === item.selectedOption
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }

      return [...prev, { ...item, quantity: 1 }];
    });
  };

  // 🗑 REMOVE ITEM COMPLETELY
  const removeFromCart = (id: number, selectedOption?: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(item.id === id && item.selectedOption === selectedOption)
      )
    );
  };

  // ➕ INCREASE QUANTITY
  const increaseQty = (id: number, selectedOption?: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && item.selectedOption === selectedOption
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  };

  // ➖ DECREASE QUANTITY (REMOVE IF 0)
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

  // 🧹 CLEAR CART
  const clearCart = () => setCart([]);

  // 🔢 TOTAL ITEMS
  const itemCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // 💰 SUBTOTAL
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        clearCart,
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

// 🪝 CUSTOM HOOK
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}