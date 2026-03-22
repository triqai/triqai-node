import { describe, expect, it } from "vitest";
import {
  AuthenticationError,
  AuthorizationError,
  ClientDisconnectedError,
  ConnectionError,
  DuplicateRequestError,
  GatewayTimeoutError,
  InsufficientCreditsError,
  InternalServerError,
  NotFoundError,
  RateLimitError,
  ServiceUnavailableError,
  TimeoutError,
  TriqaiError,
  ValidationError,
} from "../src/errors.js";

describe("TriqaiError", () => {
  it("has the correct properties", () => {
    const err = new TriqaiError("Something broke", 500, {
      code: "internal_error",
      requestId: "req_abc",
    });
    expect(err.message).toBe("Something broke");
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe("internal_error");
    expect(err.requestId).toBe("req_abc");
    expect(err.name).toBe("TriqaiError");
    expect(err).toBeInstanceOf(Error);
  });

  it("defaults code to unknown_error", () => {
    const err = new TriqaiError("oops", 418);
    expect(err.code).toBe("unknown_error");
  });
});

describe("AuthenticationError", () => {
  it("sets status 401 and correct name", () => {
    const err = new AuthenticationError("Invalid key");
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("authentication_error");
    expect(err.name).toBe("AuthenticationError");
    expect(err).toBeInstanceOf(TriqaiError);
  });
});

describe("AuthorizationError", () => {
  it("sets status 403", () => {
    const err = new AuthorizationError("Forbidden");
    expect(err.statusCode).toBe(403);
    expect(err.name).toBe("AuthorizationError");
  });
});

describe("InsufficientCreditsError", () => {
  it("sets status 402", () => {
    const err = new InsufficientCreditsError("No credits");
    expect(err.statusCode).toBe(402);
    expect(err.code).toBe("insufficient_credits");
  });
});

describe("NotFoundError", () => {
  it("sets status 404", () => {
    const err = new NotFoundError("Resource not found");
    expect(err.statusCode).toBe(404);
    expect(err.name).toBe("NotFoundError");
  });
});

describe("ClientDisconnectedError", () => {
  it("sets status 499", () => {
    const err = new ClientDisconnectedError("Client disconnected");
    expect(err.statusCode).toBe(499);
    expect(err.name).toBe("ClientDisconnectedError");
  });
});

describe("ValidationError", () => {
  it("includes fieldErrors", () => {
    const err = new ValidationError("Validation failed", {
      title: ["Title is required"],
      country: ["Must be 2 characters"],
    });
    expect(err.statusCode).toBe(422);
    expect(err.fieldErrors.title).toEqual(["Title is required"]);
    expect(err.fieldErrors.country).toEqual(["Must be 2 characters"]);
  });

  it("defaults fieldErrors to empty object", () => {
    const err = new ValidationError("Bad request");
    expect(err.fieldErrors).toEqual({});
  });
});

describe("DuplicateRequestError", () => {
  it("includes state and retryAfter", () => {
    const err = new DuplicateRequestError("Duplicate", {
      state: "in_progress",
      retryAfter: 5,
      duplicateRequestId: "req_123",
    });
    expect(err.statusCode).toBe(409);
    expect(err.state).toBe("in_progress");
    expect(err.retryAfter).toBe(5);
    expect(err.duplicateRequestId).toBe("req_123");
  });
});

describe("RateLimitError", () => {
  it("includes rateLimitInfo", () => {
    const err = new RateLimitError("Rate limited", {
      limit: 10,
      remaining: 0,
      retryAfter: 30,
      scope: "rps",
    });
    expect(err.statusCode).toBe(429);
    expect(err.rateLimitInfo.limit).toBe(10);
    expect(err.rateLimitInfo.retryAfter).toBe(30);
  });
});

describe("InternalServerError", () => {
  it("sets status 500", () => {
    const err = new InternalServerError("Oops");
    expect(err.statusCode).toBe(500);
  });
});

describe("ServiceUnavailableError", () => {
  it("includes retryAfter", () => {
    const err = new ServiceUnavailableError("Down for maintenance", 60);
    expect(err.statusCode).toBe(503);
    expect(err.retryAfter).toBe(60);
  });
});

describe("GatewayTimeoutError", () => {
  it("sets status 504", () => {
    const err = new GatewayTimeoutError("Upstream timed out");
    expect(err.statusCode).toBe(504);
  });
});

describe("ConnectionError", () => {
  it("sets status 0 and correct name", () => {
    const err = new ConnectionError("Failed to connect");
    expect(err.statusCode).toBe(0);
    expect(err.name).toBe("ConnectionError");
  });
});

describe("TimeoutError", () => {
  it("sets status 0 and correct name", () => {
    const err = new TimeoutError("Timed out");
    expect(err.statusCode).toBe(0);
    expect(err.name).toBe("TimeoutError");
  });
});

describe("error hierarchy", () => {
  it("all errors are instanceof TriqaiError", () => {
    const errors = [
      new AuthenticationError("x"),
      new AuthorizationError("x"),
      new InsufficientCreditsError("x"),
      new NotFoundError("x"),
      new ClientDisconnectedError("x"),
      new ValidationError("x"),
      new DuplicateRequestError("x"),
      new RateLimitError("x", {}),
      new InternalServerError("x"),
      new ServiceUnavailableError("x"),
      new GatewayTimeoutError("x"),
      new ConnectionError("x"),
      new TimeoutError("x"),
    ];
    for (const err of errors) {
      expect(err).toBeInstanceOf(TriqaiError);
      expect(err).toBeInstanceOf(Error);
    }
  });
});
