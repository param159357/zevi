import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  lookup: vi.fn(),
  signup: vi.fn(),
  setCookie: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: async () => ({ get: () => null }),
  cookies: async () => ({ set: mocks.setCookie }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(`redirect:${path}`); },
}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceRoleClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ not: () => ({ limit: mocks.lookup }) }) }) }),
  }),
  createClient: async () => ({ auth: { signUp: mocks.signup } }),
}));
vi.mock("@/lib/env", () => ({ getSiteUrl: () => "http://localhost:3000" }));

import { signUpAsClient, signUpAsWorker } from "./actions";
import { IDLE_FORM_STATE } from "./types";

function details() {
  const data = new FormData();
  data.set("fullName", "Signup Test");
  data.set("email", "signup@example.com");
  data.set("mobile", "9876543210");
  data.set("password", "test-password-only");
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.lookup.mockResolvedValue({ data: [], error: null });
  mocks.signup.mockResolvedValue({ error: null });
});
afterEach(() => vi.restoreAllMocks());

// These cover action error handling, not database constraints or email delivery.
describe.each([
  ["client", signUpAsClient],
  ["worker", signUpAsWorker],
] as const)("%s signup", (role, signup) => {
  it("returns a recoverable error on a failed lookup without creating a user", async () => {
    mocks.lookup.mockResolvedValue({ data: null, error: { code: "", message: "TypeError: fetch failed" } });
    const result = await signup(IDLE_FORM_STATE, details());
    expect(result.status).toBe("error");
    expect(result.error).toContain("connect to the signup service");
    expect(mocks.signup).not.toHaveBeenCalled();
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("still refuses a mobile number that is already verified", async () => {
    mocks.lookup.mockResolvedValue({ data: [{ id: "existing" }], error: null });
    const result = await signup(IDLE_FORM_STATE, details());
    expect(result.fieldErrors?.mobile).toBe("That mobile number is already registered.");
    expect(mocks.signup).not.toHaveBeenCalled();
  });

  it("continues to email verification after a successful signup response", async () => {
    await expect(signup(IDLE_FORM_STATE, details())).rejects.toThrow("redirect:/verify/email");
    expect(mocks.signup).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.objectContaining({ data: expect.objectContaining({ intended_role: role }) }),
    }));
    expect(mocks.setCookie).toHaveBeenCalled();
  });
});
