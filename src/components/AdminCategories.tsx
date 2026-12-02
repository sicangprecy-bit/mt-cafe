
import { useEffect, useState, type FormEvent } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  FolderOpen,
  Coffee,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { API_ORIGIN } from "../config";

const API_URL = `${API_ORIGIN}/api`;

type Category = {
  id: number;
  category_name: string;
  description: string | null;
};

type Product = {
  id: number;
  category_id: number;
};

const emptyForm = {
  category_name: "",
  description: "",
};

export default function AdminCategories() {
  const { confirm, dialog } = useDialog();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("mtCafeToken") || ""}`,
    "Content-Type": "application/json",
  });

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [categoryResponse, productResponse] = await Promise.all([
        fetch(`${API_URL}/categories`),
        fetch(`${API_URL}/products`),
      ]);

      const categoryData = await categoryResponse.json();
      const productData = await productResponse.json();

      if (!categoryResponse.ok || !categoryData.success) {
        throw new Error(
          categoryData.message || "Unable to load categories."
        );
      }

      if (!productResponse.ok || !productData.success) {
        throw new Error(
          productData.message || "Unable to load products."
        );
      }

      setCategories(categoryData.categories || []);
      setProducts(productData.products || []);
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

  const filteredCategories = categories.filter((category) =>
    category.category_name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const getProductCount = (categoryId: number) =>
    products.filter(
      (product) => Number(product.category_id) === categoryId
    ).length;

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (category: Category) => {
    setEditingId(category.id);
    setForm({
      category_name: category.category_name,
      description: category.description || "",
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

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.category_name.trim()) {
      setError("Please enter a category name.");
      return;
    }

    setSaving(true);

    try {
      const url = editingId
        ? `${API_URL}/staff/categories/${editingId}`
        : `${API_URL}/staff/categories`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          category_name: form.category_name.trim(),
          description: form.description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save category.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      setMessage(
        editingId
          ? "Category updated successfully."
          : "Category added successfully."
      );

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: Category) => {
    const productCount = getProductCount(category.id);

    if (productCount > 0) {
      setError(
        `Cannot delete "${category.category_name}" because it has ${productCount} product(s). Move those products to another category first.`
      );
      setMessage("");
      return;
    }

    const confirmed = await confirm({
      title: "Delete this category?",
      message: `"${category.category_name}" will be removed. This cannot be undone.`,
      confirmLabel: "Yes, delete",
      tone: "danger",
    });

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/staff/categories/${category.id}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete category.");
      }

      setMessage("Category deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete category."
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
              Category Management
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Add, edit, and organize your M&T Cafe menu categories.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 bg-black text-white px-4 py-3 rounded-xl text-sm font-bold hover:bg-gray-800 transition"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Add Category</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">
        {error && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Total Categories</p>
            <h2 className="text-3xl font-black mt-2">
              {categories.length}
            </h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Total Products</p>
            <h2 className="text-3xl font-black mt-2">
              {products.length}
            </h2>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:border-black"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
            <FolderOpen
              size={40}
              className="mx-auto text-gray-300 mb-4"
            />
            <h3 className="font-bold text-lg">No categories found</h3>
            <p className="text-sm text-gray-500 mt-2">
              Try another search or add a new category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCategories.map((category) => {
              const count = getProductCount(category.id);

              return (
                <div
                  key={category.id}
                  className="bg-white border border-gray-200 rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                        <Coffee size={23} className="text-gray-700" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-bold text-lg break-words">
                          {category.category_name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">
                          Category ID: {category.id}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-gray-500 mt-4 min-h-10">
                    {category.description || "No description provided."}
                  </p>

                  <div className="mt-3 p-3 rounded-xl bg-gray-50 flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      Products
                    </span>
                    <span className="font-bold">{count}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <button
                      onClick={() => openEditForm(category)}
                      className="flex items-center justify-center gap-2 border border-gray-200 rounded-xl py-2.5 text-sm font-bold hover:bg-gray-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => deleteCategory(category)}
                      className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-red-50 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 p-3 md:p-6 flex items-center justify-center">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black">
                  {editingId ? "Edit Category" : "Add New Category"}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Category details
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

            <form onSubmit={saveCategory} className="p-5 space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold mb-2">
                  Category Name
                </label>
                <input
                  value={form.category_name}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      category_name: e.target.value,
                    }))
                  }
                  required
                  placeholder="Example: Coffee"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      description: e.target.value,
                    }))
                  }
                  rows={4}
                  placeholder="Describe this category..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-black resize-none"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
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
                  {saving && (
                    <Loader2 size={17} className="animate-spin" />
                  )}
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Add Category"}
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
