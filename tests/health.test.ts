import request from "supertest";
import { buildContainer } from "../src/container.js";

describe("GET /health", () => {
  const { app } = buildContainer();

  it("returns 200 with no auth required", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
  });
});
