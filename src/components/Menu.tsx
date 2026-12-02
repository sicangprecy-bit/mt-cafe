
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  ShoppingBag,
  Search,
  ArrowUp,
  X,
  UserRound,
} from "lucide-react";
import { useCart } from "../CartContext";
import { useNavigate } from "react-router-dom";
import useIsMobile from "./useIsMobile";
import { API_ORIGIN } from "../config";

const API_URL = `${API_ORIGIN}/api`;

type Category =
  | "Coffee"
  | "Frappe"
  | "Milk Tea"
  | "Fruit Tea"
  | "Ice Blended"
  | "Milk Series"
  | "Lemon Series"
  | "Food";

type ProductVariant = {
  id: number;
  option_name: string;
  price: number;
};

type MenuProduct = {
  id: number;
  name: string;
  description: string;
  category: Category;
  image: string;
  price: number;
  variants: ProductVariant[];
};

type ApiCategory = {
  id: number;
  category_name: string;
};

type ApiProduct = {
  id: number;
  category_id: number;
  category_name?: string;
  product_name: string;
  description: string | null;
  price: string | number;
  image_url: string | null;
  availability: string;
  variants?: {
    id: number;
    option_name: string;
    price: string | number;
  }[];
};

type SelectedProductOption = {
  optionName: string;
  price: number;
};

const validCategories: Category[] = [
  "Coffee",
  "Frappe",
  "Milk Tea",
  "Fruit Tea",
  "Ice Blended",
  "Milk Series",
  "Lemon Series",
  "Food",
];

export default function Menu({ cartRef }: any) {
  const { addToCart, cart } = useCart();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  // ==========================================
  // MYSQL MENU DATA
  // ==========================================

  const [menuItems, setMenuItems] = useState<MenuProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // MENU FILTERS
  // ==========================================

  const [activeCategory, setActiveCategory] = useState<Category | "All">(
    "All"
  );

  const [searchQuery, setSearchQuery] = useState("");

  const [showScrollTop, setShowScrollTop] = useState(false);
  const [flyItem, setFlyItem] = useState<any>(null);

  // ==========================================
  // PRODUCT OPTION SELECTION
  // ==========================================

  const [selectedOptions, setSelectedOptions] = useState<
    Record<number, SelectedProductOption>
  >({});

  // ==========================================
  // LOGIN POPUP
  // ==========================================

  const [showLoginPopup, setShowLoginPopup] = useState(false);

  // ==========================================
  // FETCH CATEGORIES AND PRODUCTS FROM MYSQL
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchMenu = async () => {
      try {
        setLoading(true);
        setError("");

        const [productsResponse, categoriesResponse] = await Promise.all([
          fetch(`${API_URL}/products`, {
            signal: controller.signal,
          }),
          fetch(`${API_URL}/categories`, {
            signal: controller.signal,
          }),
        ]);

        if (!productsResponse.ok) {
          throw new Error("Unable to load menu products.");
        }

        if (!categoriesResponse.ok) {
          throw new Error("Unable to load menu categories.");
        }

        const productsResult = await productsResponse.json();
        const categoriesResult = await categoriesResponse.json();

        if (!productsResult.success) {
          throw new Error(
            productsResult.message || "Failed to load products."
          );
        }

        if (!categoriesResult.success) {
          throw new Error(
            categoriesResult.message || "Failed to load categories."
          );
        }

        const rawCategories: ApiCategory[] =
          categoriesResult.categories || [];

        const rawProducts: ApiProduct[] =
          productsResult.products || [];

        // MAP CATEGORY ID TO CATEGORY NAME

        const categoryMap = new Map<number, Category>();

        rawCategories.forEach((category) => {
          if (
            validCategories.includes(
              category.category_name as Category
            )
          ) {
            categoryMap.set(
              Number(category.id),
              category.category_name as Category
            );
          }
        });

        // CREATE CATEGORY FILTERS

        const formattedCategories = rawCategories
          .map((category) => category.category_name as Category)
          .filter((category) => validCategories.includes(category));

        setCategories(formattedCategories);

        // CONVERT MYSQL PRODUCTS TO FRONTEND FORMAT

        const formattedProducts: MenuProduct[] = rawProducts
          .filter(
            (product) =>
              product.availability?.toLowerCase() === "available"
          )
          .map((product) => {
            const category = categoryMap.get(
              Number(product.category_id)
            );

            const variants: ProductVariant[] = (
              product.variants || []
            ).map((variant) => ({
              id: Number(variant.id),
              option_name: variant.option_name,
              price: Number(variant.price),
            }));

            return {
              id: Number(product.id),
              name: product.product_name,
              description: product.description || "",
              category: category || "Food",
              image: product.image_url || "",
              price: Number(product.price),
              variants,
            };
          });

        setMenuItems(formattedProducts);
      } catch (err: any) {
        if (err.name === "AbortError") return;

        console.error("Menu loading error:", err);

        setError(
          err.message || "Unable to load the menu. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMenu();

    return () => controller.abort();
  }, []);

  // ==========================================
  // SCROLL LISTENER
  // ==========================================

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // CART TOTALS
  // ==========================================

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // ==========================================
  // FILTER MENU PRODUCTS
  // ==========================================

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory =
      activeCategory === "All" ||
      item.category === activeCategory;

    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // ==========================================
  // GET DEFAULT PRODUCT OPTION
  // ==========================================

  const getDefaultVariant = (item: MenuProduct) => {
    if (!item.variants.length) return undefined;

    return (
      item.variants.find(
        (variant) => variant.option_name === "Medium"
      ) || item.variants[0]
    );
  };

  // ==========================================
  // GET SELECTED PRODUCT OPTION
  // ==========================================

  const getSelectedVariant = (item: MenuProduct) => {
    const selected = selectedOptions[item.id];

    if (selected) {
      return (
        item.variants.find(
          (variant) => variant.option_name === selected.optionName
        ) || getDefaultVariant(item)
      );
    }

    return getDefaultVariant(item);
  };

  // ==========================================
  // GET PRODUCT PRICE
  // ==========================================

  const getPrice = (item: MenuProduct) => {
    if (item.variants.length > 0) {
      return getSelectedVariant(item)?.price ?? item.price;
    }

    return item.price;
  };

  // ==========================================
  // SELECT PRODUCT OPTION
  // ==========================================

  const handleSelectOption = (
    item: MenuProduct,
    variant: ProductVariant
  ) => {
    setSelectedOptions((previous) => ({
      ...previous,
      [item.id]: {
        optionName: variant.option_name,
        price: variant.price,
      },
    }));
  };

  // ==========================================
  // CHECK LOGIN BEFORE ADDING TO CART
  // ==========================================

  const checkCustomerAccess = () => {
    const access = localStorage.getItem("mtCafeAccess");

    if (access !== "customer") {
      setShowLoginPopup(true);
      return false;
    }

    return true;
  };

  // ==========================================
  // ADD PRODUCT TO CART
  // ==========================================

  const addProductToCart = (
    item: MenuProduct,
    e?: any
  ) => {
    const selectedVariant = getSelectedVariant(item);

    const price = selectedVariant
      ? selectedVariant.price
      : item.price;

    const selectedOption = selectedVariant
      ? selectedVariant.option_name
      : undefined;

    addToCart({
      id: item.id,
      name: item.name,
      image: item.image,
      price,
      selectedOption,
      quantity: 1,
    });

    // FLYING CART ANIMATION

    if (e?.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      const cartRect = cartRef?.current?.getBoundingClientRect();

      if (cartRect) {
        setFlyItem({
          image: item.image,
          startX: rect.left,
          startY: rect.top,
          endX: cartRect.left,
          endY: cartRect.top,
        });

        setTimeout(() => {
          setFlyItem(null);
        }, 900);
      }
    }
  };

  // ==========================================
  // HANDLE ADD TO CART
  // ==========================================

  const handleAddToCart = (
    item: MenuProduct,
    e: any
  ) => {
    if (!checkCustomerAccess()) return;

    addProductToCart(item, e);
  };

  // ==========================================
  // LOGIN REDIRECT
  // ==========================================

  const handleLoginRedirect = () => {
    setShowLoginPopup(false);
    navigate("/");
  };

  // ==========================================
  // PROTECT FLOATING CART
  // ==========================================

  const handleCartClick = () => {
    const access = localStorage.getItem("mtCafeAccess");

    if (access !== "customer") {
      setShowLoginPopup(true);
      return;
    }

    navigate("/order");
  };

  // ==========================================
  // UI
  // ==========================================

  const flyBlock = (
    <>
      {/* FLYING CART ANIMATION */}

      <AnimatePresence>
        {flyItem && (
          <motion.img
            src={flyItem.image}
            alt="Added item"
            initial={{
              position: "fixed",
              left: flyItem.startX,
              top: flyItem.startY,
              width: 80,
              height: 80,
              borderRadius: "999px",
              zIndex: 9999,
            }}
            animate={{
              left: flyItem.endX,
              top: flyItem.endY,
              scale: 0.2,
              opacity: 0,
            }}
            transition={{
              duration: 0.9,
              ease: "easeInOut",
            }}
          />
        )}
      </AnimatePresence>

    </>
  );

  const loginPopup = (
    <>
      {/* LOGIN REQUIRED POPUP */}

      <AnimatePresence>
        {showLoginPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLoginPopup(false)}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 25, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 25, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 text-center shadow-2xl"
            >
              <button
                onClick={() => setShowLoginPopup(false)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition"
                aria-label="Close popup"
              >
                <X size={20} className="text-gray-500" />
              </button>

              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <UserRound size={28} className="text-black" />
              </div>

              <h2 className="text-2xl font-bold text-black mb-2">
                Login Required
              </h2>

              <p className="text-sm text-gray-500 leading-relaxed mb-7">
                Please log in or create an account before adding items to
                your order. Join M&T Cafe to start ordering your favorite
                drinks and meals!
              </p>

              <button
                onClick={handleLoginRedirect}
                className="w-full bg-black text-white py-3 rounded-full font-semibold hover:bg-gray-800 transition"
              >
                Login / Sign Up
              </button>

              <button
                onClick={() => setShowLoginPopup(false)}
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
    </>
  );

  if (isMobile) {
    return (
      <section
        id="menu"
        className={`bg-white pt-24 ${cart.length > 0 ? "pb-28" : "pb-10"}`}
      >
        {/* HEADING */}
        <div className="px-5">
          <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
            Our Selection
          </p>

          <h2 className="text-3xl font-black text-black mt-2 leading-tight">
            Crafted with <span className="text-gray-400">Passion</span>
          </h2>
        </div>

        {/* SEARCH + CATEGORY CHIPS */}
        <div className="sticky top-[72px] z-30 bg-white/95 backdrop-blur-md pt-4 pb-3 mt-2 border-b border-gray-100">
          <div className="relative px-5">
            <Search className="absolute left-9 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />

            <input
              type="text"
              placeholder="Search drinks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-100 rounded-full text-base outline-none focus:ring-2 focus:ring-gray-300"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto px-5 mt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(["All", ...categories] as (Category | "All")[]).map(
              (category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`shrink-0 px-4 py-2 rounded-full text-sm font-bold transition-all ${
                    activeCategory === category
                      ? "bg-black text-white"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {category === "All" ? "All Items" : category}
                </button>
              )
            )}
          </div>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="text-center py-20">
            <div className="w-9 h-9 border-4 border-gray-200 border-t-black rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-500 text-sm font-semibold">
              Loading M&T Cafe menu...
            </p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="text-center py-20 px-5">
            <p className="text-red-500 text-sm font-semibold mb-4">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="bg-black text-white px-6 py-3 rounded-full text-sm"
            >
              Try Again
            </button>
          </div>
        )}

        {/* PRODUCT LIST */}
        {!loading && !error && (
          <div className="px-5 pt-4 space-y-3">
            {filteredItems.length === 0 ? (
              <p className="text-center py-16 text-gray-400 font-semibold">
                No results found
              </p>
            ) : (
              filteredItems.map((item) => {
                const selectedVariant = getSelectedVariant(item);
                const displayPrice = getPrice(item);

                return (
                  <div
                    key={item.id}
                    className="flex gap-3 bg-gray-50 border border-gray-100 rounded-3xl p-3"
                  >
                    <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white shrink-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <ShoppingBag size={28} />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col">
                      <h4 className="font-black text-black leading-tight">
                        {item.name}
                      </h4>

                      {item.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}

                      {item.variants.length > 0 && (
                        <div className="flex gap-1.5 flex-wrap mt-2">
                          {item.variants.map((variant) => (
                            <button
                              key={variant.id}
                              onClick={() => handleSelectOption(item, variant)}
                              className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                                selectedVariant?.option_name ===
                                variant.option_name
                                  ? "bg-black text-white"
                                  : "bg-white border border-gray-200 text-gray-600"
                              }`}
                            >
                              {variant.option_name}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between mt-auto pt-2">
                        <span className="font-black text-black">
                          ₱{displayPrice.toFixed(2)}
                        </span>

                        <button
                          onClick={(e) => handleAddToCart(item, e)}
                          aria-label={`Add ${item.name} to cart`}
                          className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center active:scale-90 transition"
                        >
                          <Plus size={19} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* CART BAR */}
        <AnimatePresence>
          {cart.length > 0 && (
            <motion.button
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              onClick={handleCartClick}
              className="fixed bottom-4 inset-x-4 z-50 bg-black text-white px-5 py-4 rounded-2xl shadow-2xl flex items-center justify-between"
            >
              <span className="flex items-center gap-3">
                <ShoppingBag className="w-5 h-5" />
                <span className="text-sm font-semibold">
                  {totalItems} item{totalItems !== 1 ? "s" : ""}
                </span>
              </span>

              <span className="flex items-center gap-2 font-black">
                ₱{totalPrice.toFixed(2)}
                <span className="text-xs font-semibold text-gray-300">
                  View cart
                </span>
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {flyBlock}

        {/* SCROLL TO TOP */}
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToTop}
              className={`fixed right-4 z-40 bg-white border border-gray-200 text-black p-3 rounded-full shadow-lg ${
                cart.length > 0 ? "bottom-24" : "bottom-6"
              }`}
              aria-label="Scroll to top"
            >
              <ArrowUp size={18} />
            </motion.button>
          )}
        </AnimatePresence>

        {loginPopup}
      </section>
    );
  }

  return (
    <section id="menu" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* HEADER */}

        <div className="text-center space-y-4 mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-sm font-bold tracking-widest text-gray-400 uppercase"
          >
            Our Selection
          </motion.h2>

          <motion.h3
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-black text-black"
          >
            Crafted with{" "}
            <span className="text-gray-400">Passion</span>
          </motion.h3>
        </div>

        {/* FILTERS */}

        <div className="sticky top-24 z-30 flex flex-col md:flex-row justify-between items-center gap-4 mb-16 bg-white/80 backdrop-blur-md py-4 px-4 rounded-2xl border border-gray-100 shadow-sm">

          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => setActiveCategory("All")}
              className={`px-6 py-3 rounded-full text-sm font-bold transition-all ${
                activeCategory === "All"
                  ? "bg-black text-white"
                  : "bg-gray-50 text-gray-500 hover:bg-gray-100"
              }`}
            >
              All Items
            </button>

            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-6 py-3 rounded-full text-sm font-bold transition-all ${
                  activeCategory === category
                    ? "bg-black text-white"
                    : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* SEARCH */}

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />

            <input
              type="text"
              placeholder="Search drinks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-100 rounded-full text-sm outline-none focus:ring-2 focus:ring-gray-300 transition"
            />
          </div>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="text-center py-20">
            <div className="w-10 h-10 border-4 border-gray-200 border-t-black rounded-full animate-spin mx-auto mb-5" />

            <p className="text-gray-500 font-semibold">
              Loading M&T Cafe menu...
            </p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="text-center py-20">
            <p className="text-red-500 font-semibold mb-5">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="bg-black text-white px-6 py-3 rounded-full hover:bg-gray-800 transition"
            >
              Try Again
            </button>
          </div>
        )}

        {/* MENU GRID */}

        {!loading && !error && (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
          >
            <AnimatePresence mode="popLayout">
              {filteredItems.length === 0 ? (
                <motion.div
                  key="no-results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="col-span-full text-center py-20 text-gray-400 text-lg font-semibold"
                >
                  No results found
                </motion.div>
              ) : (
                filteredItems.map((item) => {
                  const selectedVariant = getSelectedVariant(item);
                  const displayPrice = getPrice(item);

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.25 }}
                      className="group bg-white rounded-[2rem] overflow-hidden border border-gray-100 hover:shadow-2xl transition-all duration-300"
                    >
                      {/* PRODUCT IMAGE */}

                      <div className="relative h-64 overflow-hidden bg-gray-50">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <ShoppingBag size={40} />
                          </div>
                        )}

                        {/* PRICE BADGE */}

                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm">
                          <span className="font-bold text-sm text-black">
                            {item.variants.length > 0 && !selectedVariant
                              ? "From "
                              : ""}
                            ₱{displayPrice.toFixed(2)}
                          </span>
                        </div>

                        {/* QUICK ADD */}

                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
                          <button
                            onClick={(e) => handleAddToCart(item, e)}
                            className="bg-white text-black p-4 rounded-full shadow-lg hover:scale-110 transition-transform"
                            aria-label={`Add ${item.name} to cart`}
                          >
                            <Plus size={24} />
                          </button>
                        </div>
                      </div>

                      {/* PRODUCT DETAILS */}

                      <div className="p-8 space-y-3">
                        <h4 className="text-xl font-bold text-black">
                          {item.name}
                        </h4>

                        <p className="text-sm text-gray-500 line-clamp-2 min-h-10">
                          {item.description}
                        </p>

                        {/* PRODUCT VARIANTS */}

                        {item.variants.length > 0 && (
                          <div className="flex gap-2 flex-wrap pt-1">
                            {item.variants.map((variant) => {
                              const isSelected =
                                selectedVariant?.option_name ===
                                variant.option_name;

                              return (
                                <button
                                  key={variant.id}
                                  onClick={() =>
                                    handleSelectOption(item, variant)
                                  }
                                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                                    isSelected
                                      ? "bg-black text-white"
                                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                  }`}
                                >
                                  {variant.option_name}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* SELECTED PRICE */}

                        {selectedVariant && (
                          <p className="text-xs text-gray-400 font-medium">
                            Selected: {selectedVariant.option_name}
                          </p>
                        )}

                        {/* ADD TO ORDER */}

                        <button
                          onClick={(e) => handleAddToCart(item, e)}
                          className="w-full flex items-center justify-center gap-2 text-sm font-bold text-black py-3 rounded-xl hover:bg-gray-100 transition-all"
                        >
                          <ShoppingBag size={16} />
                          Add to Order
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* FLOATING CART */}

      <AnimatePresence>
        {cart.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleCartClick}
            className="fixed bottom-8 left-8 bg-black text-white px-5 py-4 rounded-2xl shadow-2xl z-50 flex items-center gap-4 cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="text-sm font-semibold">
                {totalItems} item{totalItems !== 1 ? "s" : ""}
              </span>

              <span className="text-lg font-bold">
                ₱{totalPrice.toFixed(2)}
              </span>
            </div>

            <ShoppingBag className="w-5 h-5 opacity-80" />
          </motion.div>
        )}
      </AnimatePresence>

      {flyBlock}

      {/* SCROLL TO TOP */}

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 bg-black text-white p-4 rounded-full z-50 shadow-lg hover:bg-gray-800 transition"
            aria-label="Scroll to top"
          >
            <ArrowUp />
          </motion.button>
        )}
      </AnimatePresence>

      {loginPopup}
    </section>
  );
}
