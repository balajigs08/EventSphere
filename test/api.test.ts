import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { createApp } from "../server/app";

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("_test")) throw new Error("Use a dedicated TEST_DATABASE_URL ending in _test");
process.env.DATABASE_URL = url;
process.env.JWT_SECRET = randomUUID() + randomUUID();
const db = new PrismaClient();
const api = request(createApp());
const prefix = randomUUID().slice(0,8);
const credentials = {email: prefix+"@example.test",password:"local-test-password"};
let token: string;
afterAll(async () => { await db.user.deleteMany({where:{email:{startsWith:prefix}}}); await db.$disconnect(); });

describe("identity", () => {
  it("registers a customer, ignores an attempted role assignment and stores a hash", async () => {
    const res = await api.post("/api/auth/register").send({...credentials,role:"ADMIN"}).expect(201);
    expect(res.body.user.role).toBe("CUSTOMER");
    expect(res.body.user.hash).toBeUndefined();
    token = res.body.token;
    expect((await db.user.findUniqueOrThrow({where:{email:credentials.email}})).hash).toMatch(/^\$2/);
  });
  it("rejects duplicate addresses after normalization", async () => {
    await api.post("/api/auth/register").send({...credentials,email:credentials.email.toUpperCase()}).expect(409);
  });
  it("validates registration, signs in, and rejects incorrect credentials", async () => {
    await api.post("/api/auth/register").send({email:"bad",password:"x"}).expect(400);
    await api.post("/api/auth/login").send(credentials).expect(200);
    await api.post("/api/auth/login").send({...credentials,password:"incorrect-password"}).expect(401);
  });
  it("requires a valid bearer token for event discovery", async () => {
    await api.get("/api/events").expect(401);
    await api.get("/api/events/search").set("Authorization","Bearer invalid").expect(401);
  });
});
