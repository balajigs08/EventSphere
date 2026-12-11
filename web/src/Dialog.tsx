import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  api,
  money,
  type EventItem,
  type Booking,
  type Session,
} from "./model";
export type Action =
  | { kind: "book" | "edit" | "delete" | "seats"; event: EventItem }
  | { kind: "create" }
  | { kind: "cancel"; booking: Booking };
export function Dialog({
  action,
  session,
  close,
  done,
}: {
  action: Action;
  session: Session;
  close: () => void;
  done: (s: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [count, setCount] = useState("1");
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const kind = action.kind,
    ev = "event" in action ? action.event : undefined;
  const titles = {
    book: "Book tickets",
    edit: "Edit event",
    create: "Add event",
    delete: "Delete event",
    seats: "Add seats",
    cancel: "Cancel booking",
  };
  const labels = {
    book: "Confirm booking",
    edit: "Save changes",
    create: "Create event",
    delete: "Confirm deletion",
    seats: "Add seats",
    cancel: "Confirm cancellation",
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    setBusy(true);
    setError("");
    try {
      let message = "";
      if (kind === "book") {
        const b = await api<Booking>(
          "/events/" + ev!.id + "/book",
          session,
          "POST",
          { tickets: Number(count) },
        );
        message =
          "Booking confirmed · " +
          b.tickets +
          " ticket(s) · " +
          money(b.totalCents);
      } else if (action.kind === "cancel") {
        await api(
          "/bookings/" + action.booking.id + "/cancel",
          session,
          "POST",
        );
        message = "Booking cancelled. Seats returned.";
      } else if (kind === "delete") {
        await api("/events/" + ev!.id, session, "DELETE");
        message = "Event deleted.";
      } else if (kind === "seats") {
        await api("/events/" + ev!.id + "/add-seats", session, "POST", {
          seats: Number(count),
        });
        message = "Seats added.";
      } else {
        const data = {
          name: get("name"),
          venue: get("venue"),
          code: get("code"),
          category: get("category"),
          startsAt: new Date(get("startsAt")).toISOString(),
          priceCents: Math.round(Number(get("price")) * 100),
          ...(kind === "create" ? { seats: Number(get("seats")) } : {}),
        };
        await api(
          kind === "create" ? "/events" : "/events/" + ev!.id,
          session,
          kind === "create" ? "POST" : "PUT",
          data,
        );
        message = "Event saved.";
      }
      done(message);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  const date = ev ? new Date(ev.startsAt) : null;
  const local = date
    ? new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog-head">
          <h2 id="dialog-title">{titles[kind]}</h2>
          <button
            className="close"
            aria-label="Close"
            type="button"
            onClick={close}
            disabled={busy}
          >
            ×
          </button>
        </div>
        {ev && (
          <p>
            {ev.name} · {ev.venue}
          </p>
        )}
        {(kind === "book" || kind === "seats") && (
          <label>
            {kind === "book" ? "Tickets" : "Seats to add"}
            <input
              type="number"
              min="1"
              max={kind === "book" ? ev!.seats : 1000000}
              required
              step="1"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
        )}
        {kind === "book" && (
          <div className="total">
            <span>Total</span>
            <strong>{money(Number(count) * ev!.priceCents)}</strong>
          </div>
        )}
        {kind === "delete" && (
          <p>
            Remove this event from sale? Existing tickets stay in their owners’
            booking histories.
          </p>
        )}
        {action.kind === "cancel" && (
          <p>
            Return {action.booking.tickets} ticket(s) for{" "}
            {action.booking.event.name}? This booking will be marked cancelled.
          </p>
        )}
        {(kind === "create" || kind === "edit") && (
          <div className="fields">
            {(["name", "code", "venue", "category"] as const).map((k) => (
              <label key={k}>
                {k[0].toUpperCase() + k.slice(1)}
                <input
                  name={k}
                  required
                  maxLength={k === "code" ? 40 : 120}
                  defaultValue={ev?.[k]}
                  pattern={k === "code" ? "[a-zA-Z0-9\\-]{2,40}" : undefined}
                />
              </label>
            ))}
            <label>
              Local start time
              <input
                type="datetime-local"
                name="startsAt"
                required
                defaultValue={local}
              />
            </label>
            <label>
              Price (₹)
              <input
                type="number"
                name="price"
                step=".01"
                min="0"
                max="1000000"
                required
                defaultValue={ev ? ev.priceCents / 100 : undefined}
              />
            </label>
            {kind === "create" && (
              <label>
                Available seats
                <input
                  type="number"
                  name="seats"
                  min="0"
                  max="1000000"
                  required
                />
              </label>
            )}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : labels[kind]}
        </button>
      </form>
    </dialog>
  );
}
