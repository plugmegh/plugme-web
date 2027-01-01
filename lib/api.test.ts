import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { api } from "./api";

const API = "http://localhost:8000";
const CSRF = `${API}/sanctum/csrf-cookie`;

const fetchMock = vi.fn<typeof fetch>();

function answer(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
  });
}

function setToken(value: string) {
  document.cookie = `XSRF-TOKEN=${encodeURIComponent(value)}`;
}

function csrfAnswer(value: string) {
  return async () => {
    setToken(value);

    return answer(204);
  };
}

function calledUrls() {
  return fetchMock.mock.calls.map(([url]) => url);
}

function sentToken(call: number) {
  return new Headers(fetchMock.mock.calls[call][1]?.headers).get(
    "X-XSRF-TOKEN",
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  document.cookie = "XSRF-TOKEN=; max-age=0";
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("a read sends cookies and asks for no CSRF cookie", async () => {
  fetchMock.mockResolvedValueOnce(answer(200, { id: 1 }));

  await expect(api("/api/things")).resolves.toEqual({ id: 1 });

  expect(calledUrls()).toEqual([`${API}/api/things`]);
  expect(fetchMock.mock.calls[0][1]?.credentials).toBe("include");
});

test("two writes ask for the CSRF cookie once and send its decoded value", async () => {
  fetchMock
    .mockImplementationOnce(csrfAnswer("token="))
    .mockResolvedValueOnce(answer(202, {}))
    .mockResolvedValueOnce(answer(204));

  await api("/api/things", { method: "POST", body: { name: "Bag" } });
  await expect(
    api("/api/things/1", { method: "DELETE" }),
  ).resolves.toBeUndefined();

  expect(calledUrls()).toEqual([
    CSRF,
    `${API}/api/things`,
    `${API}/api/things/1`,
  ]);
  expect(sentToken(1)).toBe("token=");
  expect(sentToken(2)).toBe("token=");
  expect(fetchMock.mock.calls[1][1]?.body).toBe('{"name":"Bag"}');
});

test("an expired token is replaced and the write is tried once more", async () => {
  setToken("old");
  fetchMock
    .mockResolvedValueOnce(answer(419, { message: "CSRF token mismatch." }))
    .mockImplementationOnce(csrfAnswer("new"))
    .mockResolvedValueOnce(answer(200, { ok: true }));

  await expect(api("/api/things", { method: "POST" })).resolves.toEqual({
    ok: true,
  });

  expect(sentToken(0)).toBe("old");
  expect(sentToken(2)).toBe("new");
});

test("a token refused twice becomes a general message", async () => {
  setToken("old");
  fetchMock
    .mockResolvedValueOnce(answer(419))
    .mockImplementationOnce(csrfAnswer("new"))
    .mockResolvedValueOnce(answer(419));

  await expect(api("/api/things", { method: "POST" })).rejects.toMatchObject({
    kind: "general",
  });

  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("validation errors are kept by field", async () => {
  const errors = { email: ["Enter an email address."] };
  fetchMock.mockResolvedValueOnce(
    answer(422, { message: "SQLSTATE secret", errors }),
  );

  await expect(api("/api/things")).rejects.toMatchObject({
    kind: "validation",
    message: "Check the marked fields and try again.",
    fields: errors,
  });
});

test.each([
  [401, "signed-out", "Sign in to continue."],
  [404, "not-found", "We could not find that."],
  [422, "general", "Something went wrong. Please try again."],
  [429, "too-many-tries", "Too many tries. Wait a while and try again."],
  [500, "general", "Something went wrong. Please try again."],
])("a %i answer hides the server's text", async (status, kind, message) => {
  fetchMock.mockResolvedValueOnce(
    answer(status, { message: "SQLSTATE secret" }),
  );

  await expect(api("/api/things")).rejects.toMatchObject({
    kind,
    message,
    fields: {},
  });
});

test("no connection becomes a general message", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

  await expect(api("/api/things")).rejects.toMatchObject({
    kind: "general",
    message: "Something went wrong. Please try again.",
  });
});

test.each([
  ["http://backend:8000", "http://backend:8000/api/things"],
  ["", `${API}/api/things`],
])("the server uses the internal address %j", async (internalUrl, url) => {
  vi.stubEnv("API_INTERNAL_URL", internalUrl);
  vi.stubGlobal("window", undefined);
  vi.resetModules();
  const { api: serverApi } = await import("./api");
  fetchMock.mockResolvedValueOnce(answer(200, {}));

  await serverApi("/api/things", { method: "POST" });

  expect(calledUrls()).toEqual([url]);
  expect(fetchMock.mock.calls[0][1]?.credentials).toBeUndefined();
});
