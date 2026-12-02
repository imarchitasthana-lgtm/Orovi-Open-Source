import { afterEach, describe, expect, it } from "vitest";

import { browserDeviceName, authHeader, clearToken, readToken, writeToken } from "@/lib/auth/session";
import { writePrincipal, readPrincipal } from "@/lib/auth/session";
import type { Principal } from "@/lib/auth/principals";

describe("session storage", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("round-trips a token", () => {
    writeToken("token-a");
    expect(readToken()).toBe("token-a");
    clearToken();
    expect(readToken()).toBeNull();
  });

  it("round-trips a principal", () => {
    const p: Principal = {
      kind: "user",
      profile_id: "p1",
      household_id: null,
      user_id: "p1",
      email: "ada@example.com",
      role: "member",
      display_name: "Ada",
    };
    writePrincipal(p);
    expect(readPrincipal()).toMatchObject({ kind: "user", profile_id: "p1" });
  });

  it("builds a Bearer authorization header when a token is present", () => {
    writeToken("token-b");
    expect(authHeader()).toEqual({ Authorization: "Bearer token-b" });
  });

  it("returns an empty header object when no token is set", () => {
    clearToken();
    expect(authHeader()).toEqual({});
  });

  describe("readPrincipal corruption handling", () => {
    it("returns null instead of throwing when the stored value is not valid JSON", () => {
      window.localStorage.setItem("orovi.session.principal.v1", "{not-json");
      let result: Principal | null = null;
      expect(() => {
        result = readPrincipal();
      }).not.toThrow();
      expect(result).toBeNull();
    });

    it("returns null when the stored JSON is structurally valid but does not match the schema", () => {
      window.localStorage.setItem(
        "orovi.session.principal.v1",
        JSON.stringify({ foo: "bar" }),
      );
      expect(readPrincipal()).toBeNull();
    });

    it("returns null when the stored JSON is an array instead of an object", () => {
      window.localStorage.setItem(
        "orovi.session.principal.v1",
        JSON.stringify([1, 2, 3]),
      );
      expect(readPrincipal()).toBeNull();
    });

    it("returns null when the stored JSON's `kind` is an unknown variant", () => {
      window.localStorage.setItem(
        "orovi.session.principal.v1",
        JSON.stringify({ kind: "garfield", profile_id: "p1", household_id: null }),
      );
      expect(readPrincipal()).toBeNull();
    });

    it("still returns a principal when the stored JSON is valid and matches the schema", () => {
      const p: Principal = {
        kind: "user",
        profile_id: "p1",
        household_id: null,
        user_id: "p1",
        email: null,
        role: null,
        display_name: null,
      };
      writePrincipal(p);
      const result = readPrincipal();
      expect(result).not.toBeNull();
      expect(result?.kind).toBe("user");
      expect(result?.profile_id).toBe("p1");
    });
  });
});


describe("browser device identity", () => {
  afterEach(() => window.localStorage.clear());
  it("is stable across sign-out and distinct for an independent browser", () => {
    const first = browserDeviceName();
    expect(first).toMatch(/^Web Dashboard [0-9a-f-]{36}$/i);
    expect(browserDeviceName()).toBe(first);
    clearToken();
    expect(browserDeviceName()).toBe(first);
    window.localStorage.clear();
    expect(browserDeviceName()).not.toBe(first);
  });
});
