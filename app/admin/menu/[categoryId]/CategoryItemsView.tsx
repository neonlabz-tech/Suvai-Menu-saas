"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { pick, rs } from "@/lib/i18n";
import {
  api,
  blank,
  DishGlyph,
  ItemForm,
  LANGS,
  PencilIcon,
  SearchIcon,
  SkelCardGrid,
  TrashIcon,
  type Cat,
  type I18n,
  type Item,
} from "../../menuShared";

type AvailFilter = "all" | "available" | "soldout";
type VisFilter = "all" | "shown" | "hidden";

export default function CategoryItemsView({ categoryId }: { categoryId: string }) {
  const [cats, setCats] = useState<Cat[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [itemEdit, setItemEdit] = useState<(Partial<Item> & { name: I18n; description: I18n }) | null>(null);
  const [q, setQ] = useState("");
  const [availFilter, setAvailFilter] = useState<AvailFilter>("all");
  const [visFilter, setVisFilter] = useState<VisFilter>("all");

  async function load() {
    try {
      const [c, i] = await Promise.all([api("/api/admin/categories", "GET"), api("/api/admin/items", "GET")]);
      setCats(c.categories);
      setItems(i.items);
    } catch (e: any) {
      setError(e.message);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [categoryId]);

  const category = cats.find((c) => c._id === categoryId);
  const categoryName = category ? pick(category.name, "en") || pick(category.name, "ta") || pick(category.name, "si") : "Category";
  const categoryItems = items.filter((i) => i.categoryId === categoryId);

  const query = q.trim().toLowerCase();
  const filteredItems = categoryItems.filter((i) => {
    if (query) {
      const matchesText = LANGS.some(
        (l) => i.name[l]?.toLowerCase().includes(query) || i.description[l]?.toLowerCase().includes(query)
      );
      if (!matchesText) return false;
    }
    if (availFilter === "available" && !i.available) return false;
    if (availFilter === "soldout" && i.available) return false;
    if (visFilter === "shown" && i.hidden) return false;
    if (visFilter === "hidden" && !i.hidden) return false;
    return true;
  });

  const hasFilters = Boolean(query || availFilter !== "all" || visFilter !== "all");

  function openNewItem() {
    setItemEdit({
      categoryId,
      name: blank(),
      description: blank(),
      available: true,
      hidden: false,
      price: undefined,
    });
  }

  async function delItem(i: Item) {
    const label = pick(i.name, "en") || pick(i.name, "ta") || pick(i.name, "si");
    if (!confirm(`Delete "${label}"?`)) return;
    try {
      await api(`/api/admin/items/${i._id}`, "DELETE");
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function toggle(i: Item, field: "available" | "hidden") {
    try {
      await api(`/api/admin/items/${i._id}`, "PATCH", { [field]: !i[field] });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  if (!loading && !category) {
    return (
      <main className="container stack">
        <div className="mn-crumb-row">
          <Link className="btn small ghost" href="/admin">
            ← Back to categories
          </Link>
        </div>
        {error && (
          <div className="err" onClick={() => setError("")}>
            {error}
          </div>
        )}
        <div className="card mn-empty-card">
          <h3>Category not found</h3>
          <p className="muted">This category may have been deleted or the link is invalid.</p>
          <Link className="btn" href="/admin">
            Back to categories
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container stack">
      <div className="mn-crumb-row">
        <Link className="btn small ghost" href="/admin">
          ← Back to categories
        </Link>
      </div>

      <div className="row spread">
        <div>
          <div className="row" style={{ gap: 10 }}>
            <h1>{loading ? "Loading..." : categoryName}</h1>
            {!loading && (
              <span className="mn-count">
                {categoryItems.length} {categoryItems.length === 1 ? "item" : "items"}
              </span>
            )}
          </div>
          <div className="muted">Add, edit, search and manage availability for items in this category.</div>
        </div>
        {!loading && category && (
          <div className="row">
            <button className="btn" onClick={openNewItem}>
              + Add Item
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="err" onClick={() => setError("")}>
          {error}
        </div>
      )}

      {!loading && (
        <div className="mn-bar">
          <div className="mn-search">
            <SearchIcon />
            <input
              className="input"
              placeholder="Search items by name..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="mn-filters">
            <select
              className="input mn-select"
              aria-label="Filter by availability"
              value={availFilter}
              onChange={(e) => setAvailFilter(e.target.value as AvailFilter)}
            >
              <option value="all">All availability</option>
              <option value="available">Available</option>
              <option value="soldout">Sold out</option>
            </select>
            <select
              className="input mn-select"
              aria-label="Filter by visibility"
              value={visFilter}
              onChange={(e) => setVisFilter(e.target.value as VisFilter)}
            >
              <option value="all">All visibility</option>
              <option value="shown">Shown</option>
              <option value="hidden">Hidden</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                className="btn small ghost"
                onClick={() => {
                  setQ("");
                  setAvailFilter("all");
                  setVisFilter("all");
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {loading && <SkelCardGrid label="Loading items" />}

      {!loading && categoryItems.length === 0 && (
        <div className="card mn-empty-card">
          <h3>No items in {categoryName} yet</h3>
          <p className="muted">Add your first dish or drink to start showing items in this category.</p>
          <button className="btn" onClick={openNewItem}>
            + Add first item
          </button>
        </div>
      )}

      {!loading && categoryItems.length > 0 && filteredItems.length === 0 && (
        <div className="card mn-empty-card">
          <h3>No matching items</h3>
          <p className="muted">No items match your current search or filter settings.</p>
          <button
            className="btn ghost"
            onClick={() => {
              setQ("");
              setAvailFilter("all");
              setVisFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      )}

      {!loading && filteredItems.length > 0 && (
        <div className="mn-cat-grid mn-item-grid">
          {filteredItems.map((i) => {
            const itemName = pick(i.name, "en") || pick(i.name, "ta") || pick(i.name, "si");
            return (
              <article className={`mn-cat-card mn-item-card${i.hidden ? " is-hidden" : ""}`} key={i._id}>
                <div className="mn-cat-media">
                  <button
                    type="button"
                    className="mn-cat-img-btn"
                    onClick={() => setItemEdit(i)}
                    aria-label={`Edit ${itemName}`}
                  >
                    {i.imageUrl ? (
                      <img className="mn-cat-cover" src={i.imageUrl} alt={itemName} />
                    ) : (
                      <div className="mn-cat-placeholder" aria-hidden>
                        <DishGlyph />
                      </div>
                    )}
                  </button>
                  <div className="mn-cat-tools">
                    <button
                      type="button"
                      className="mn-glass-btn"
                      onClick={() => setItemEdit(i)}
                      title="Edit item"
                      aria-label={`Edit ${itemName}`}
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      className="mn-glass-btn danger"
                      onClick={() => delItem(i)}
                      title="Delete item"
                      aria-label={`Delete ${itemName}`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>

                <div className="mn-cat-body">
                  <h2 className="mn-cat-name">{itemName}</h2>
                  <div className="mn-item-card-price">{rs(i.price)}</div>
                  <div className="mn-item-card-pills">
                    <button
                      type="button"
                      className={`mn-pill ${i.available ? "on" : "warn"}`}
                      onClick={() => toggle(i, "available")}
                      title="Toggle availability"
                    >
                      {i.available ? "Available" : "Sold out"}
                    </button>
                    <button
                      type="button"
                      className={`mn-pill ${i.hidden ? "" : "on"}`}
                      onClick={() => toggle(i, "hidden")}
                      title="Toggle visibility"
                    >
                      {i.hidden ? "Hidden" : "Shown"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {itemEdit && (
        <ItemForm
          cats={cats}
          item={itemEdit}
          onClose={() => setItemEdit(null)}
          onSaved={() => {
            setItemEdit(null);
            load();
          }}
        />
      )}
    </main>
  );
}
