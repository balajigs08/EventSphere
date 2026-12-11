export type EventItem = {
  id: string;
  code: string;
  name: string;
  category: string;
  venue: string;
  startsAt: string;
  priceCents: number;
  seats: number;
};
export type Booking = {
  id: string;
  event: EventItem;
  eventId: string;
  tickets: number;
  unitPriceCents: number;
  totalCents: number;
  status: "CONFIRMED" | "CANCELLED";
  bookedAt: string;
};
export type Session = {
  token: string;
  user: { email: string; role: "ADMIN" | "CUSTOMER" };
};
export const money = (cents: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
export const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
export const readSession = (): Session | null => {
  try {
    const s = JSON.parse(
      sessionStorage.getItem("eventsphere.session") ?? "null",
    );
    return s?.token && s.user?.email ? s : null;
  } catch {
    return null;
  }
};
export async function api<T>(
  path: string,
  session: Session | null,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch("/api" + path, {
    method,
    signal,
    headers: {
      ...(session ? { Authorization: "Bearer " + session.token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    if (session && res.status === 401)
      window.dispatchEvent(new Event("eventsphere.expired"));
    throw new Error(
      (await res.json().catch(() => ({}))).error ??
        "Request failed. Please try again.",
    );
  }
  return res.status === 204 ? (undefined as T) : res.json();
}
