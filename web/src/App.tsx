import { useEffect, useState } from "react";
import {
  api,
  dateTime,
  money,
  readSession,
  type Booking,
  type EventItem,
  type Session,
} from "./model";
import { Auth } from "./Auth";
import { Brand, Hero, Poster } from "./Poster";
import { Filters } from "./Filters";
import { Dialog, type Action } from "./Dialog";
type Page = "Explore" | "My bookings" | "Manage events";
export default function App() {
  const [session, setSession] = useState(readSession),
    [notice, setNotice] = useState("");
  function logout(message = "") {
    sessionStorage.removeItem("eventsphere.session");
    setSession(null);
    setNotice(message);
  }
  useEffect(() => {
    const expired = () => logout("Your session expired. Sign in again.");
    window.addEventListener("eventsphere.expired", expired);
    return () => window.removeEventListener("eventsphere.expired", expired);
  }, []);
  if (!session)
    return (
      <Auth
        notice={notice}
        onSuccess={(s) => {
          sessionStorage.setItem("eventsphere.session", JSON.stringify(s));
          setSession(s);
          setNotice("");
        }}
      />
    );
  return <Dashboard session={session} logout={() => logout()} />;
}
function Dashboard({
  session,
  logout,
}: {
  session: Session;
  logout: () => void;
}) {
  const [page, setPage] = useState<Page>("Explore"),
    [events, setEvents] = useState<EventItem[]>([]),
    [bookings, setBookings] = useState<Booking[]>([]);
  const [query, setQuery] = useState(""),
    [revision, setRevision] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [action, setAction] = useState<Action | null>(null),
    [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    async function load() {
      try {
        if (page === "My bookings") {
          const rows = await api<Booking[]>(
            "/bookings/me",
            session,
            "GET",
            undefined,
            controller.signal,
          );
          if (live) setBookings(rows);
        } else {
          const rows = await api<EventItem[]>(
            page === "Explore" && query ? "/events/search?" + query : "/events",
            session,
            "GET",
            undefined,
            controller.signal,
          );
          if (live) setEvents(rows);
        }
      } catch (e) {
        if (live) setError((e as Error).message);
      } finally {
        if (live) setLoading(false);
      }
    }
    void load();
    return () => {
      live = false;
      controller.abort();
    };
  }, [session, page, query, revision]);
  const pages: Page[] =
    session.user.role === "ADMIN"
      ? ["Explore", "My bookings", "Manage events"]
      : ["Explore", "My bookings"];
  return (
    <>
      <nav>
        <Brand />
        <div className="tabs">
          {pages.map((p) => (
            <button
              key={p}
              aria-current={page === p ? "page" : undefined}
              onClick={() => {
                if (page !== p) setQuery("");
                setPage(p);
                setMessage("");
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <button className="signout" onClick={logout}>
          Sign out
        </button>
      </nav>
      <main className="wrap">
        {page === "Explore" ? (
          <Hero />
        ) : (
          <header className="section-intro">
            <span className="eyebrow">
              {page === "My bookings" ? "YOUR ACCOUNT" : "ORGANISER DESK"}
            </span>
            <h1>{page}</h1>
            <p>
              {page === "My bookings"
                ? "Your ticket confirmations and booking history."
                : "Manage upcoming events, prices, and available seats."}
            </p>
          </header>
        )}
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        <div className="section-title">
          <h2>
            {page === "Explore"
              ? "Upcoming events"
              : page === "My bookings"
                ? "Ticket wallet"
                : "Event inventory"}
          </h2>
          {page === "Manage events" && (
            <button
              className="primary"
              onClick={() => setAction({ kind: "create" })}
            >
              Add event
            </button>
          )}
        </div>
        {page === "Explore" && (
          <Filters
            apply={(q) => {
              setQuery(q);
              setRevision((n) => n + 1);
            }}
          />
        )}
        {loading ? (
          <p role="status">
            Loading {page === "My bookings" ? "bookings" : "events"}…
          </p>
        ) : error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => setRevision((n) => n + 1)}>Retry</button>
          </>
        ) : page === "My bookings" ? (
          <div className="ledger">
            {bookings.length === 0 && <p>You have no bookings yet.</p>}
            {bookings.map((b) => (
              <article key={b.id} className="receipt">
                <div className="stub">
                  <small>ADMIT</small>
                  <strong>{String(b.tickets).padStart(2, "0")}</strong>
                </div>
                <div className="grow">
                  <b className="eyebrow">{b.status}</b>
                  <h3>{b.event.name}</h3>
                  <p>
                    {dateTime(b.event.startsAt)} · {b.event.venue}
                  </p>
                  <small>
                    Booked {dateTime(b.bookedAt)} · {b.tickets} ×{" "}
                    {money(b.unitPriceCents)}
                  </small>
                </div>
                <strong>{money(b.totalCents)}</strong>
                {b.status === "CONFIRMED" &&
                  Date.parse(b.event.startsAt) > now && (
                    <button
                      onClick={() => setAction({ kind: "cancel", booking: b })}
                    >
                      Cancel booking
                    </button>
                  )}
              </article>
            ))}
          </div>
        ) : (
          <div className="card-grid">
            {events.length === 0 && (
              <p>No upcoming events match your filters.</p>
            )}
            {events.map((ev) => {
              const started = Date.parse(ev.startsAt) <= now,
                sold = ev.seats === 0;
              return (
                <article className="event-card" key={ev.id}>
                  <Poster event={ev} />
                  <div className="card-body">
                    <div className="category">
                      <b>{ev.category}</b>
                      <span>
                        {sold ? "Sold out" : ev.seats + " seats left"}
                      </span>
                    </div>
                    <h3>{ev.name}</h3>
                    <p>{dateTime(ev.startsAt)}</p>
                    <p>{ev.venue}</p>
                    <div className="card-foot">
                      <strong>{money(ev.priceCents)}</strong>
                      {page === "Explore" ? (
                        <button
                          disabled={started || sold}
                          onClick={() => setAction({ kind: "book", event: ev })}
                        >
                          {started
                            ? "Event started"
                            : sold
                              ? "Sold out"
                              : "Book tickets"}
                        </button>
                      ) : (
                        <div className="tools">
                          {(["edit", "seats", "delete"] as const).map(
                            (kind, i) => (
                              <button
                                key={kind}
                                onClick={() => setAction({ kind, event: ev })}
                              >
                                {["Edit", "Add seats", "Delete"][i]}
                              </button>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      {action && (
        <Dialog
          action={action}
          session={session}
          close={() => setAction(null)}
          done={(m) => {
            setAction(null);
            setMessage(m);
            setRevision((n) => n + 1);
          }}
        />
      )}
    </>
  );
}
