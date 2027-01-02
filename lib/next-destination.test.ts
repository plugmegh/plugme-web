import { expect, test } from "vitest";

import { nextDestination } from "./next-destination";

const ACCOUNT = "http://localhost:3000/account";

test.each([
  ["merchant", "http://localhost:8000/merchant"],
  ["/", "http://localhost:3000/"],
  ["/browse?closing_soon=1", "http://localhost:3000/browse?closing_soon=1"],
])("%s is allowed", (next, destination) => {
  expect(nextDestination(next)).toBe(destination);
});

test.each([
  null,
  "",
  "https://evil.example",
  "//evil.example",
  "/\\evil.example",
  "/\t/evil.example",
  "//[",
  "javascript:alert(1)",
  "data:text/html,hi",
  "merchant.evil.example",
  "account",
])("%j leads to the account page", (next) => {
  expect(nextDestination(next)).toBe(ACCOUNT);
});

test("a path that hides a second address stays on this site", () => {
  expect(new URL(nextDestination("/.//evil.example")).origin).toBe(
    "http://localhost:3000",
  );
});
