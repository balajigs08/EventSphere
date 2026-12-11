// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import App from "../web/src/App";
const ev = {
  id: "e1",
  code: "WAVE",
  name: "Wave Assembly",
  venue: "Town Hall",
  category: "Music",
  priceCents: 12500,
  seats: 4,
  startsAt: "2099-05-21T16:30:00Z",
};
const user = { email: "listener@example.test", role: "CUSTOMER" };
const session = { user, token: "token" };
const b = {
  id: "b1",
  event: ev,
  eventId: ev.id,
  tickets: 2,
  unitPriceCents: 12500,
  totalCents: 25000,
  status: "CONFIRMED",
  bookedAt: "2026-01-02T12:00:00Z",
};
let call: ReturnType<typeof vi.fn>;
beforeEach(() => {
  call = vi.fn(async (path: string, init: RequestInit = {}) => {
    let data: unknown = [ev];
    if (path.includes("auth/")) data = session;
    if (path.endsWith("/book")) data = b;
    if (path.endsWith("/me")) data = [b];
    if (path.endsWith("/cancel")) data = { ...b, status: "CANCELLED" };
    return new Response(JSON.stringify(data), { status: 200 });
  });
  vi.stubGlobal("fetch", call);
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
function start(role = "CUSTOMER") {
  sessionStorage.setItem(
    "eventsphere.session",
    JSON.stringify({ ...session, user: { ...user, role } }),
  );
  render(<App />);
}
it("registers, opens discovery and shows the returned event", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: user.email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "eight-or-more" },
  });
  fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
  expect(await screen.findByText(ev.name)).toBeTruthy();
  expect(call.mock.calls.some(([p]) => p.endsWith("/auth/register"))).toBe(
    true,
  );
});
it("quotes a quantity, confirms the purchase and opens personal bookings", async () => {
  start();
  fireEvent.click(await screen.findByRole("button", { name: "Book tickets" }));
  const dlg = within(screen.getByRole("dialog"));
  fireEvent.change(dlg.getByLabelText("Tickets"), { target: { value: "2" } });
  expect(dlg.getByText(/₹250/)).toBeTruthy();
  fireEvent.click(dlg.getByRole("button", { name: "Confirm booking" }));
  expect(await screen.findByText(/Booking confirmed/)).toBeTruthy();
  expect(
    call.mock.calls.some(
      ([p, i]) => p.endsWith("/book") && i?.body === '{"tickets":2}',
    ),
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "My bookings" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Cancel booking" }),
  );
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Confirm cancellation",
    }),
  );
  await waitFor(() =>
    expect(call.mock.calls.some(([p]) => p.endsWith("/cancel"))).toBe(true),
  );
});
it("disables sales on sold-out or started events and hides admin tools", async () => {
  call.mockResolvedValueOnce(
    new Response(
      JSON.stringify([
        { ...ev, seats: 0 },
        { ...ev, id: "past", startsAt: "2000-01-01Z" },
      ]),
    ),
  );
  start();
  await screen.findAllByText(ev.name);
  expect(
    (screen.getByRole("button", { name: "Sold out" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(
    (screen.getByRole("button", { name: "Event started" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(screen.queryByRole("button", { name: "Manage events" })).toBeNull();
});
it("applies filters to the catalogue and reports service errors", async () => {
  start();
  await screen.findByText(ev.name);
  fireEvent.change(screen.getByLabelText("Event name"), {
    target: { value: "jazz" },
  });
  call.mockResolvedValueOnce(
    new Response(JSON.stringify({ error: "Search failed" }), { status: 400 }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Search failed",
  );
  expect(call.mock.calls.some(([p]) => p.includes("name=jazz"))).toBe(true);
});
it("offers creation, edits, capacity and deletion to administrators", async () => {
  start("ADMIN");
  fireEvent.click(screen.getByRole("button", { name: "Manage events" }));
  await screen.findByText(ev.name);
  for (const label of ["Add event", "Edit", "Add seats", "Delete"]) {
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }),
    );
  }
});

it("returns to an unfiltered catalogue when navigation clears the search form", async () => {
  start();
  await screen.findByText(ev.name);
  fireEvent.change(screen.getByLabelText("Event name"), {
    target: { value: "jazz" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(call.mock.calls.at(-1)?.[0]).toContain("name=jazz"),
  );
  fireEvent.click(screen.getByRole("button", { name: "My bookings" }));
  await screen.findByText("Ticket wallet");
  fireEvent.click(screen.getByRole("button", { name: "Explore" }));
  await screen.findByText(ev.name);
  expect(call.mock.calls.at(-1)?.[0]).toBe("/api/events");
});
