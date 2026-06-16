import request from "supertest";
import { buildContainer } from "../src/container.js";

const { app } = buildContainer();
const INTERNAL_TOKEN = "test-internal-token";

describe("example module", () => {
  it("rejects requests with no credentials (401)", async () => {
    const res = await request(app).get("/v1/examples");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("authenticates via the orchestrator shared secret and lists canned data", async () => {
    const res = await request(app)
      .get("/v1/examples")
      .set("orchestrator_security_token", INTERNAL_TOKEN);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("rejects invalid input via zod validation (400)", async () => {
    const res = await request(app)
      .post("/v1/examples")
      .set("orchestrator_security_token", INTERNAL_TOKEN)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid request body");
  });

  it("returns the success envelope on the happy path (201)", async () => {
    const res = await request(app)
      .post("/v1/examples")
      .set("orchestrator_security_token", INTERNAL_TOKEN)
      .send({ name: "Demo" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      success: true,
      statusCode: 201,
      data: { name: "Demo" },
    });
  });
});
