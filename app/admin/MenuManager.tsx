"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { pick } from "@/lib/i18n";
import {
  api,
  blank,
  CategoryModal,
  DishGlyph,
  LANGS,
  PencilIcon,
  SearchIcon,
  SkelCardGrid,
  TrashIcon,
  type Cat,
  type I18n,
  type Item,
} from "./menuShared";

export default function MenuManager({
  initialCats,
  initialItems,
}: {
  initialCats?: Cat[];
  initialItems?: Item[];
}) {
  const hasInitial = initialCats !== undefined && initialItems !== undefined;
  const [cats, setCats] = useState<Cat[]>(initialCats ?? []);
  const [items, setItems] = useState<Item[]>(initialItems ?? []);
  const [loading, setLoading] = useState(!hasInitial);
  const [error, setError] = useState("");
  const [catEdit, setCatEdit] = useState<{ id?: string; name: I18n; imageUrl?: string } | null>(null);
  const [q, setQ] = useState("");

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
    if (!hasInitial) load();
  }, [hasInitial]);

  async function delCat(c: Cat) {
    const n = items.filter((i) => i.categoryId === c._id).length;
    const label = pick(c.name, "en") || pick(c.name, "ta") || pick(c.name, "si");
    if (!confirm(`Delete category "${label}"${n ? ` and its ${n} item(s)` : ""}?`)) return;
    try {
      await api(`/api/admin/categories/${c._id}`, "DELETE");
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  const query = q.trim().toLowerCase();
  const filteredCats = query
    ? cats.filter((c) => LANGS.some((l) => c.name[l]?.toLowerCase().includes(query)))
    : cats;

  return (
    <main className="container stack">
      <div className="row spread">
        <div>
          <h1>Menu</h1>
          <div className="muted">Choose a category to view and manage its dishes, or add and organize categories.</div>
        </div>
        <div className="row mn-head-actions">
          <button className="btn" onClick={() => setCatEdit({ name: blank(), imageUrl: "" })}>
            + Category
          </button>
        </div>
      </div>

      {error && (
        <div className="err" onClick={() => setError("")}>
          {error}
        </div>
      )}

      {!loading && cats.length > 0 && (
        <div className="mn-bar">
          <div className="mn-search">
            <SearchIcon />
            <input
              className="input"
              placeholder="Search categories..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      )}

      {loading && <SkelCardGrid label="Loading categories" />}

      {!loading && cats.length === 0 && (
        <div className="card mn-empty-card">
          <h3>No categories yet</h3>
          <p className="muted">Start by adding a category like &ldquo;Short Eats&rdquo;, &ldquo;Mojito&rdquo; or &ldquo;Milkshakes&rdquo;.</p>
          <button className="btn" onClick={() => setCatEdit({ name: blank(), imageUrl: "" })}>
            + Add first category
          </button>
        </div>
      )}

      {!loading && cats.length > 0 && filteredCats.length === 0 && (
        <div className="card mn-empty-card">
          <h3>No categories match &ldquo;{q.trim()}&rdquo;</h3>
          <p className="muted">Try a different search term or clear the filter to see all categories.</p>
          <button className="btn ghost" onClick={() => setQ("")}>
            Clear search
          </button>
        </div>
      )}

      {!loading && filteredCats.length > 0 && (
        <div className="mn-cat-grid">
          {filteredCats.map((c) => {
            const catItems = items.filter((i) => i.categoryId === c._id);
            const liveCount = catItems.filter((i) => i.available && !i.hidden).length;
            const coverUrl = c.imageUrl || catItems.find((i) => i.imageUrl)?.imageUrl || "";
            const title = pick(c.name, "en") || pick(c.name, "ta") || pick(c.name, "si");
            const statusClass = catItems.length === 0 ? "" : liveCount > 0 ? "on" : "warn";
            const statusText = catItems.length === 0 ? "Empty" : liveCount > 0 ? `Active · ${liveCount} live` : "Inactive";

            return (
              <article className="mn-cat-card" key={c._id}>
                <div className="mn-cat-media">
                  <Link href={`/admin/menu/${c._id}`} className="mn-cat-img-link" aria-label={`Open ${title}`}>
                    {coverUrl ? (
                      <img className="mn-cat-cover" src={coverUrl} alt={title} />
                    ) : (
                      <div className="mn-cat-placeholder" aria-hidden>
                        <DishGlyph />
                      </div>
                    )}
                  </Link>
                  <span className={`mn-pill mn-cat-status ${statusClass}`}>{statusText}</span>
                  <div className="mn-cat-tools">
                    <button
                      type="button"
                      className="mn-glass-btn"
                      title="Edit category"
                      aria-label={`Edit ${title}`}
                      onClick={() => setCatEdit({ id: c._id, name: { ...blank(), ...c.name }, imageUrl: c.imageUrl || "" })}
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      className="mn-glass-btn danger"
                      title="Delete category"
                      aria-label={`Delete ${title}`}
                      onClick={() => delCat(c)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>

                <Link href={`/admin/menu/${c._id}`} className="mn-cat-body">
                  <h2 className="mn-cat-name">{title}</h2>
                  <span className="mn-cat-items">
                    {catItems.length} {catItems.length === 1 ? "item" : "items"}
                  </span>
                  <span className="mn-cat-cta">View Items</span>
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {catEdit && (
        <CategoryModal
          catEdit={catEdit}
          cats={cats}
          onClose={() => setCatEdit(null)}
          onSaved={() => {
            setCatEdit(null);
            load();
          }}
        />
      )}
    </main>
  );
}
