import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import EmailConfirmedPage from "./page";

afterEach(cleanup);

test.each([
  ["ok", "Your email is confirmed"],
  ["expired", "This link has expired"],
  [undefined, "This link has expired"],
  ["<b>other</b>", "This link has expired"],
])("status %j shows %j and a way to sign in", async (status, heading) => {
  await act(async () => {
    render(
      <EmailConfirmedPage
        params={Promise.resolve({})}
        searchParams={Promise.resolve({ status })}
      />,
    );
  });

  expect(await screen.findByRole("heading", { name: heading })).toBeDefined();
  expect(
    screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
  ).toBe("/sign-in");
});
