import { useState, type FormEvent } from "react";
export function Filters({ apply }: { apply: (query: string) => void }) {
  const [more, setMore] = useState(false);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget)) {
      const s = String(v).trim();
      if (!s) continue;
      if (k === "from" || k === "to")
        q.set(
          k,
          new Date(
            s + (k === "from" ? "T00:00:00" : "T23:59:59.999"),
          ).toISOString(),
        );
      else if (k === "minPrice" || k === "maxPrice")
        q.set(k + "Cents", String(Math.round(Number(s) * 100)));
      else q.set(k, s);
    }
    apply(q.toString());
  }
  return (
    <form className="filters" onSubmit={submit}>
      <div className="filter-row">
        <label className="grow">
          <span className="sr-only">Event name</span>
          <input name="name" placeholder="Search event names…" type="search" />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <input name="category" list="genres" placeholder="All categories" />
          <datalist id="genres">
            {["Music", "Design", "Sports", "Theatre", "Art", "Conference"].map(
              (c) => (
                <option key={c}>{c}</option>
              ),
            )}
          </datalist>
        </label>
        <button
          type="button"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          Filters {more ? "−" : "+"}
        </button>
        <button className="dark">Search</button>
      </div>
      <div className="extra" hidden={!more}>
        <label>
          Venue
          <input name="venue" />
        </label>
        <label>
          From
          <input type="date" name="from" />
        </label>
        <label>
          Through
          <input type="date" name="to" />
        </label>
        <label>
          Min ₹<input type="number" min="0" step=".01" name="minPrice" />
        </label>
        <label>
          Max ₹<input type="number" min="0" step=".01" name="maxPrice" />
        </label>
      </div>
      <button className="link reset" type="reset" onClick={() => apply("")}>
        Clear filters
      </button>
    </form>
  );
}
