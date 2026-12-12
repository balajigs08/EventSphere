import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createDbClient } from "../server/db-client";
import { testDatabaseUrl } from "../scripts/test-database";
import { createApp } from "../server/app";

const db = createDbClient(testDatabaseUrl());
const api = request(createApp());
const prefix = randomUUID().slice(0, 8);
const credentials = {
  email: prefix + "@example.test",
  password: "local-test-password",
};
let token: string;

describe("identity", () => {
  it("registers a customer, ignores an attempted role assignment and stores a hash", async () => {
    const email = prefix + "-new@example.test";
    const res = await api
      .post("/api/auth/register")
      .send({ ...credentials, email, role: "ADMIN" })
      .expect(201);
    expect(res.body.user.role).toBe("CUSTOMER");
    expect(res.body.user.hash).toBeUndefined();
    expect(res.body.token).toBeTruthy();
    expect(
      (await db.user.findUniqueOrThrow({ where: { email } })).hash,
    ).toMatch(/^\$2/);
  });
  it("rejects duplicate addresses after normalization", async () => {
    await api
      .post("/api/auth/register")
      .send({ ...credentials, email: credentials.email.toUpperCase() })
      .expect(409);
  });
  it("validates registration, signs in, and rejects incorrect credentials", async () => {
    await api
      .post("/api/auth/register")
      .send({ email: "bad", password: "x" })
      .expect(400);
    await api.post("/api/auth/login").send(credentials).expect(200);
    await api
      .post("/api/auth/login")
      .send({ ...credentials, password: "incorrect-password" })
      .expect(401);
  });
  it("requires a valid bearer token for event discovery", async () => {
    await api.get("/api/events").expect(401);
    await api
      .get("/api/events/search")
      .set("Authorization", "Bearer invalid")
      .expect(401);
  });
});

const base = {
  name: "Night Signals",
  category: "Music",
  venue: "Courtyard",
  startsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  priceCents: 12550,
  seats: 3,
};
let adminToken: string;
const bearer = (value: string) => ({ Authorization: "Bearer " + value });
let seq = 0;
const code = () => prefix.toUpperCase() + "-" + ++seq;
const fixture = (data: Partial<typeof base> = {}) =>
  db.event.create({ data: { ...base, ...data, code: code() } });
beforeAll(async () => {
  token = (await api.post("/api/auth/register").send(credentials).expect(201))
    .body.token;
  const adminCred = { ...credentials, email: prefix + "-admin@example.test" };
  const res = await api.post("/api/auth/register").send(adminCred);
  await db.user.update({
    where: { email: adminCred.email },
    data: { role: "ADMIN" },
  });
  adminToken = res.body.token;
});
afterAll(async () => {
  await db.booking.deleteMany({
    where: { user: { email: { startsWith: prefix } } },
  });
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await db.event.deleteMany({
    where: { code: { startsWith: prefix.toUpperCase() } },
  });
  await db.$disconnect();
});
describe("event catalogue", () => {
  it("restricts every inventory management operation to administrators", async () => {
    const ev = await fixture();
    for (const r of [
      api.post("/api/events"),
      api.put("/api/events/" + ev.id),
      api.delete("/api/events/" + ev.id),
      api.post("/api/events/" + ev.id + "/add-seats"),
    ])
      await r.set(bearer(token)).send({}).expect(403);
  });
  it("creates, revises, adds seats and removes an event", async () => {
    const data = { ...base, code: code() };
    const created = await api
      .post("/api/events")
      .set(bearer(adminToken))
      .send(data)
      .expect(201);
    const path = "/api/events/" + created.body.id;
    await api
      .put(path)
      .set(bearer(adminToken))
      .send({ name: "New title" })
      .expect(200);
    expect(
      (
        await api
          .post(path + "/add-seats")
          .set(bearer(adminToken))
          .send({ seats: 2 })
          .expect(200)
      ).body.seats,
    ).toBe(5);
    await api.delete(path).set(bearer(adminToken)).expect(204);
    await book(created.body.id, 1).expect(404);
  });
  it("rejects duplicate codes on create and update", async () => {
    const a = await fixture(),
      b = await fixture();
    await api
      .post("/api/events")
      .set(bearer(adminToken))
      .send({ ...base, code: a.code.toLowerCase() })
      .expect(409);
    await api
      .put("/api/events/" + b.id)
      .set(bearer(adminToken))
      .send({ code: a.code })
      .expect(409);
  });
  it("lists upcoming events and combines all search criteria inclusively", async () => {
    const name = "Search " + prefix;
    const a = await fixture({ name }),
      past = await fixture({ name, startsAt: "2000-01-01T00:00:00Z" });
    await fixture({ name, priceCents: 13000 });
    const list = await api.get("/api/events").set(bearer(token)).expect(200);
    expect(list.body.map((e: { id: string }) => e.id)).not.toContain(past.id);
    const search = await api
      .get("/api/events/search")
      .set(bearer(token))
      .query({
        name: name.toLowerCase(),
        venue: "court",
        category: "music",
        from: base.startsAt,
        to: base.startsAt,
        minPriceCents: 12550,
        maxPriceCents: 12550,
      })
      .expect(200);
    expect(search.body.map((e: { id: string }) => e.id)).toEqual([a.id]);
    await api
      .get("/api/events/search")
      .set(bearer(token))
      .query({ from: "oops" })
      .expect(400);
    await api
      .get("/api/events/search")
      .set(bearer(token))
      .query({ minPriceCents: 20, maxPriceCents: 10 })
      .expect(400);
  });
});

const book = (eventId: string, tickets: unknown) =>
  api
    .post("/api/events/" + eventId + "/book")
    .set(bearer(token))
    .send({ tickets });
const cancel = (id: string, owner = token) =>
  api.post("/api/bookings/" + id + "/cancel").set(bearer(owner));
const seats = async (id: string) =>
  (await db.event.findUniqueOrThrow({ where: { id } })).seats;
describe("booking ledger", () => {
  it("records immutable purchase values and isolates each user's history", async () => {
    const ev = await fixture();
    const { body: b } = await book(ev.id, 2).expect(201);
    expect(b).toMatchObject({
      tickets: 2,
      unitPriceCents: 12550,
      totalCents: 25100,
      status: "CONFIRMED",
      eventId: ev.id,
    });
    expect(Date.parse(b.bookedAt)).toBeGreaterThan(0);
    await api
      .put("/api/events/" + ev.id)
      .set(bearer(adminToken))
      .send({ priceCents: 1 })
      .expect(200);
    expect((await api.get("/api/bookings/me").set(bearer(token))).body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: b.id, totalCents: 25100 }),
      ]),
    );
    expect(
      (await api.get("/api/bookings/me").set(bearer(adminToken))).body,
    ).toEqual([]);
    await cancel(b.id, adminToken).expect(403);
    expect(await seats(ev.id)).toBe(1);
  });
  it("rejects invalid requests without touching inventory", async () => {
    const ev = await fixture();
    for (const n of [0, -1, 1.5, "2", null]) await book(ev.id, n).expect(400);
    await book(ev.id, 4).expect(409);
    expect(await seats(ev.id)).toBe(3);
    expect(await db.booking.count({ where: { eventId: ev.id } })).toBe(0);
  });
  it("serializes purchases for the last seat and repeated cancellation", async () => {
    const ev = await fixture({ seats: 1 });
    const results = await Promise.all([book(ev.id, 1), book(ev.id, 1)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await seats(ev.id)).toBe(0);
    const id = results.find((r) => r.status === 201)!.body.id;
    const cancelled = await Promise.all([cancel(id), cancel(id)]);
    expect(cancelled.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seats(ev.id)).toBe(1);
    expect((await db.booking.findUniqueOrThrow({ where: { id } })).status).toBe(
      "CANCELLED",
    );
  });
  it("closes both booking and cancellation when the event starts", async () => {
    const ev = await fixture();
    const { body: b } = await book(ev.id, 1).expect(201);
    await db.event.update({
      where: { id: ev.id },
      data: { startsAt: new Date(0) },
    });
    await book(ev.id, 1).expect(409);
    await cancel(b.id).expect(409);
    expect(await seats(ev.id)).toBe(2);
  });
});

it("identifies the duplicate field in the error returned to the editor", async () => {
  const ev = await fixture();
  const res = await api
    .post("/api/events")
    .set(bearer(adminToken))
    .send({ ...base, code: ev.code })
    .expect(409);
  expect(res.body.error).toMatch(/event code/i);
  expect(res.body.error).not.toMatch(/email/i);
});

describe("inventory boundaries", () => {
  it("rejects missing events, invalid seat additions and over-capacity releases", async () => {
    await book("missing-event", 1).expect(404);
    const ev = await fixture({ seats: 1000000 });
    await book(ev.id, 1).expect(201);
    for (const n of [0, -1, 1.5])
      await api
        .post("/api/events/" + ev.id + "/add-seats")
        .set(bearer(adminToken))
        .send({ seats: n })
        .expect(400);
    await api
      .post("/api/events/" + ev.id + "/add-seats")
      .set(bearer(adminToken))
      .send({ seats: 1 })
      .expect(409);
    expect(await seats(ev.id)).toBe(999999);
  });
  it("filters out non-matching venues, categories, dates and prices independently", async () => {
    const ev = await fixture({ name: "Filter " + prefix });
    for (const q of [
      { venue: "different" },
      { category: "different" },
      { from: "2099-01-01T00:00:00Z" },
      { to: "2000-01-01T00:00:00Z" },
      { minPriceCents: 12551 },
      { maxPriceCents: 12549 },
    ]) {
      const res = await api
        .get("/api/events/search")
        .set(bearer(token))
        .query({ name: ev.name, ...q })
        .expect(200);
      expect(res.body).toEqual([]);
    }
  });
});

it("removes a booked event from sale and preserves the owner's ticket and cancellation rights", async () => {
  const ev = await fixture();
  const { body: b } = await book(ev.id, 1).expect(201);
  const path = "/api/events/" + ev.id;
  await api.delete(path).set(bearer(adminToken)).expect(204);
  for (const url of ["/api/events", "/api/events/search"]) {
    const list = await api.get(url).set(bearer(token)).expect(200);
    expect(list.body.map((e: { id: string }) => e.id)).not.toContain(ev.id);
  }
  await book(ev.id, 1).expect(404);
  await api
    .put(path)
    .set(bearer(adminToken))
    .send({ name: "Revive" })
    .expect(404);
  await api
    .post(path + "/add-seats")
    .set(bearer(adminToken))
    .send({ seats: 2 })
    .expect(404);
  const mine = await api.get("/api/bookings/me").set(bearer(token)).expect(200);
  expect(mine.body.some((item: { id: string }) => item.id === b.id)).toBe(true);
  await cancel(b.id).expect(200);
  expect(await seats(ev.id)).toBe(3);
});
