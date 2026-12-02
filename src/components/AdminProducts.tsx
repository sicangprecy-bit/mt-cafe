
import { useEffect, useState, type FormEvent } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  X,
  Coffee,
  Image as ImageIcon,
  Check,
  Loader2,
  Trash2,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { API_ORIGIN } from "../config";


const API_URL = `${API_ORIGIN}/api`;


type Variant = {
  id?: number;
  option_name: string;
  price: number;
};

type Product = {
  id: number;
  category_id: number;
  category_name: string;
  product_name: string;
  description: string | null;
  price: number | string;
  image_url: string | null;
  availability: string;
  variants: Variant[];
};

type Category = {
  id: number;
  category_name: string;
};

type ProductForm = {
  category_id: string;
  product_name: string;
  description: string;
  price: string;
  image_url: string;
  availability: "available" | "unavailable";
  variants: Variant[];
};

const emptyForm: ProductForm = {
  category_id: "",
  product_name: "",
  description: "",
  price: "",
  image_url: "",
  availability: "available",
  variants: [],
};

function getToken() {
  return sessionStorage.getItem("mtCafeToken") || "";
}

function formatPrice(value: number | string) {
  return `₱${Number(value || 0).toFixed(2)}`;
}

export default function AdminProducts() {
  const { confirm, dialog } = useDialog();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const headers = {
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json",
  };

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch(`${API_URL}/products`),
        fetch(`${API_URL}/categories`),
      ]);

      const productData = await productResponse.json();
      const categoryData = await categoryResponse.json();

      if (!productResponse.ok || !productData.success) {
        throw new Error(productData.message || "Unable to load products.");
      }

      if (!categoryResponse.ok || !categoryData.success) {
        throw new Error(categoryData.message || "Unable to load categories.");
      }

      setProducts(productData.products || []);
      setCategories(categoryData.categories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.product_name.toLowerCase().includes(search.toLowerCase()) ||
      (product.category_name || "").toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" ||
      product.category_name === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      category_id: categories[0]?.id.toString() || "",
    });
    setError("");
    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (product: Product) => {
    setEditingId(product.id);

    setForm({
      category_id: String(product.category_id || ""),
      product_name: product.product_name,
      description: product.description || "",
      price: String(product.price ?? ""),
      image_url: product.image_url || "",
      availability:
        product.availability === "unavailable"
          ? "unavailable"
          : "available",
      variants: (product.variants || []).map((variant) => ({
        id: variant.id,
        option_name: variant.option_name,
        price: Number(variant.price),
      })),
    });

    setError("");
    setMessage("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const updateForm = (field: keyof ProductForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const addVariant = () => {
    setForm((previous) => ({
      ...previous,
      variants: [
        ...previous.variants,
        { option_name: "", price: 0 },
      ],
    }));
  };

  const updateVariant = (
    index: number,
    field: "option_name" | "price",
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      variants: previous.variants.map((variant, i) =>
        i === index
          ? {
              ...variant,
              [field]: field === "price" ? Number(value) : value,
            }
          : variant
      ),
    }));
  };

  const removeVariant = (index: number) => {
    setForm((previous) => ({
      ...previous,
      variants: previous.variants.filter((_, i) => i !== index),
    }));
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.category_id) {
      setError("Please select a category.");
      return;
    }

    if (!form.product_name.trim()) {
      setError("Please enter a product name.");
      return;
    }

    if (form.price === "" || Number(form.price) < 0) {
      setError("Please enter a valid product price.");
      return;
    }

    const invalidVariant = form.variants.some(
      (variant) =>
        !variant.option_name.trim() ||
        !Number.isFinite(Number(variant.price)) ||
        Number(variant.price) < 0
    );

    if (invalidVariant) {
      setError("Please complete every variant and enter a valid price.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        category_id: Number(form.category_id),
        product_name: form.product_name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        image_url: form.image_url.trim(),
        availability: form.availability,
        variants: form.variants.map((variant) => ({
          option_name: variant.option_name.trim(),
          price: Number(variant.price),
        })),
      };

      const url = editingId
        ? `${API_URL}/staff/products/${editingId}`
        : `${API_URL}/staff/products`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save product.");
      }

      setMessage(
        editingId
          ? "Product updated successfully."
          : "Product added successfully."
      );

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (product: Product) => {
    const nextAvailability =
      product.availability === "available"
        ? "unavailable"
        : "available";

    const confirmed = await confirm({
      title: `Mark as ${nextAvailability}?`,
      message: `"${product.product_name}" will be shown to customers as ${nextAvailability}.`,
      confirmLabel: `Yes, mark ${nextAvailability}`,
      tone: nextAvailability === "available" ? "success" : "warning",
    });

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/staff/products/${product.id}/availability`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            availability: nextAvailability,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update availability.");
      }

      setMessage(`${product.product_name} is now ${nextAvailability}.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update product."
      );
    }
  };

  return (
    <AdminShell>
      <header className="admin-hero">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-3 admin-back"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-2xl md:text-3xl font-black text-gray-900">
              Product Management
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Add, edit, and manage your M&T Cafe menu products.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 bg-black text-white px-4 py-3 rounded-xl text-sm font-bold hover:bg-gray-800 transition"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Add Product</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">
        {error && !showForm && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 md:gap-4 mb-5 md:mb-7">
          <div className="bg-white rounded-2xl border border-gray-200 p-3 md:p-5">
            <p className="text-xs md:text-sm text-gray-500">Total Products</p>
            <h2 className="text-2xl md:text-3xl font-black mt-1 md:mt-2">{products.length}</h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-3 md:p-5">
            <p className="text-xs md:text-sm text-gray-500">Available</p>
            <h2 className="text-2xl md:text-3xl font-black text-green-600 mt-1 md:mt-2">
              {products.filter((p) => p.availability === "available").length}
            </h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-3 md:p-5">
            <p className="text-xs md:text-sm text-gray-500">Unavailable</p>
            <h2 className="text-2xl md:text-3xl font-black text-red-500 mt-1 md:mt-2">
              {products.filter((p) => p.availability === "unavailable").length}
            </h2>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:border-black"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black bg-white"
          >
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.category_name}>
                {category.category_name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
            <Coffee size={40} className="mx-auto text-gray-300 mb-4" />
            <h3 className="font-bold text-lg">No products found</h3>
            <p className="text-sm text-gray-500 mt-2">
              Try another search or add a new product.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-5">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex md:block"
              >
                <div className="w-28 md:w-full md:h-48 shrink-0 bg-gray-100 flex items-center justify-center overflow-hidden">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.product_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon size={42} className="text-gray-300" />
                  )}
                </div>

                <div className="flex-1 min-w-0 p-3 md:p-5">
                  <div className="flex items-start justify-between gap-2 md:gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">
                        {product.category_name || "Uncategorized"}
                      </p>
                      <h3 className="font-bold text-base md:text-lg mt-0.5 md:mt-1 leading-tight">
                        {product.product_name}
                      </h3>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] md:text-xs font-bold px-2 md:px-3 py-1 rounded-full capitalize ${
                        product.availability === "available"
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {product.availability}
                    </span>
                  </div>

                  <p className="font-black text-lg md:text-xl mt-1.5 md:mt-3">
                    {formatPrice(product.price)}
                  </p>

                  {product.variants?.length > 0 && (
                    <div className="mt-2 md:mt-3 flex flex-wrap gap-1.5 md:gap-2">
                      {product.variants.map((variant, index) => (
                        <span
                          key={variant.id || index}
                          className="text-[11px] md:text-xs bg-gray-100 rounded-lg px-2 py-0.5 md:py-1 text-gray-600"
                        >
                          {variant.option_name}: {formatPrice(variant.price)}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 mt-3 md:mt-5">
                    <button
                      onClick={() => openEditForm(product)}
                      className="flex items-center justify-center gap-2 border border-gray-200 rounded-xl py-2 md:py-2.5 text-sm font-bold hover:bg-gray-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => toggleAvailability(product)}
                      className={`flex items-center justify-center gap-2 rounded-xl py-2 md:py-2.5 text-sm font-bold ${
                        product.availability === "available"
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-green-50 text-green-700 hover:bg-green-100"
                      }`}
                    >
                      {product.availability === "available" ? (
                        <>
                          <X size={15} />
                          Disable
                        </>
                      ) : (
                        <>
                          <Check size={15} />
                          Enable
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 md:p-6 flex items-end md:items-center justify-center">
          <div className="bg-white rounded-t-3xl md:rounded-2xl w-full max-w-2xl max-h-[94vh] md:max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-5 flex items-center justify-between z-10">
              <div>
                <h2 className="text-xl font-black">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Product details and pricing
                </p>
              </div>

              <button
                onClick={closeForm}
                disabled={saving}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="p-5 pb-0 md:pb-5 space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold mb-2">
                  Product Name
                </label>
                <input
                  value={form.product_name}
                  onChange={(e) =>
                    updateForm("product_name", e.target.value)
                  }
                  required
                  placeholder="Example: Iced Matcha"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">
                  Category
                </label>
                <select
                  value={form.category_id}
                  onChange={(e) =>
                    updateForm("category_id", e.target.value)
                  }
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white outline-none focus:border-black"
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    updateForm("description", e.target.value)
                  }
                  rows={3}
                  placeholder="Describe the product..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">
                  Image URL
                </label>
                <input
                  value={form.image_url}
                  onChange={(e) =>
                    updateForm("image_url", e.target.value)
                  }
                  placeholder="Paste your Cloudinary image URL"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black"
                />
                {form.image_url && (
                  <img
                    src={form.image_url}
                    alt="Product preview"
                    className="mt-3 w-28 h-28 object-cover rounded-xl bg-gray-100"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">
                  Base Price
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => updateForm("price", e.target.value)}
                  required
                  placeholder="0.00"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This is the product price when no variants are used.
                </p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-bold">Product Variants</h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Example: Medium, Large, Ala Carte, With Fries
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addVariant}
                    className="flex items-center gap-1 text-sm font-bold bg-black text-white px-3 py-2 rounded-lg"
                  >
                    <Plus size={15} />
                    Add
                  </button>
                </div>

                {form.variants.length === 0 ? (
                  <p className="text-sm text-gray-400 py-3">
                    No variants added. This product will use its base price.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {form.variants.map((variant, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-[1fr_88px_40px] md:grid-cols-[1fr_110px_40px] gap-2"
                      >
                        <input
                          value={variant.option_name}
                          onChange={(e) =>
                            updateVariant(
                              index,
                              "option_name",
                              e.target.value
                            )
                          }
                          placeholder="Option name"
                          className="min-w-0 border border-gray-200 rounded-lg px-3 py-2 outline-none focus:border-black"
                        />

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={variant.price}
                          onChange={(e) =>
                            updateVariant(index, "price", e.target.value)
                          }
                          placeholder="Price"
                          className="w-full border border-gray-200 rounded-lg px-3 py-2 outline-none focus:border-black"
                        />

                        <button
                          type="button"
                          onClick={() => removeVariant(index)}
                          className="flex items-center justify-center rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">
                  Availability
                </label>
                <select
                  value={form.availability}
                  onChange={(e) =>
                    updateForm("availability", e.target.value)
                  }
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white outline-none focus:border-black"
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>

              <div className="sticky bottom-0 bg-white border-t border-gray-100 -mx-5 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:border-0 md:mx-0 md:px-0 md:pb-0 md:pt-2 flex flex-row gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="flex-1 border border-gray-200 rounded-xl py-3 font-bold hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-black text-white rounded-xl py-3 font-bold hover:bg-gray-800 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 size={17} className="animate-spin" />}
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {dialog}
    </AdminShell>
  );
}
