import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Suspense } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { queryClient } from "@/lib/me";

import { AccountLink } from "./account-link";

const ME = {
  name: "Ama Mensah",
  email: "ama@example.com",
  email_confirmed: true,
};

const fetchMock = vi.fn<typeof fetch>();
const assign = vi.fn();
const address = vi.hoisted(() => ({ pathname: "/", search: "" }));

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  usePathname: () => address.pathname,
  useSearchParams: () => new URLSearchParams(address.search),
}));

beforeEach(() => {
  document.cookie = "XSRF-TOKEN=token";
  Object.assign(address, { pathname: "/", search: "" });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("location", { href: "http://localhost:3000/", assign });
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  fetchMock.mockReset();
  assign.mockReset();
  vi.unstubAllGlobals();
});

function answer(status: number, body: unknown = {}) {
  fetchMock.mockResolvedValueOnce(
    new Response(status === 204 ? null : JSON.stringify(body), { status }),
  );
}

async function renderLink() {
  await act(async () => {
    render(
      <Suspense>
        <AccountLink />
        <a href="/elsewhere">Elsewhere</a>
      </Suspense>,
    );
  });
}

async function openMenu() {
  answer(200, { data: ME });
  await renderLink();

  const button = await screen.findByRole("button", { name: /^Ama Mensah/ });
  fireEvent.click(button);

  return button;
}

function signInAddress() {
  return screen.getByRole("link", { name: "Sign in" }).getAttribute("href");
}

test("the prepared page shows neither state", () => {
  expect(
    renderToStaticMarkup(
      <Suspense>
        <AccountLink />
      </Suspense>,
    ),
  ).not.toMatch(/Sign in|Account/);
});

test("a visitor without the backend's cookie gets the link and no request", async () => {
  document.cookie = "XSRF-TOKEN=; max-age=0";
  Object.assign(address, { pathname: "/browse", search: "q=red bag" });
  await renderLink();

  expect(signInAddress()).toBe(
    `/sign-in?next=${encodeURIComponent("/browse?q=red+bag")}`,
  );
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each(["/sign-in", "/sign-up", "/email-confirmed"])(
  "signing in from %s does not lead back there",
  async (pathname) => {
    document.cookie = "XSRF-TOKEN=; max-age=0";
    Object.assign(address, { pathname, search: "status=ok" });
    await renderLink();

    expect(signInAddress()).toBe("/sign-in");
  },
);

test("an ended session shows the link", async () => {
  answer(401);
  await renderLink();

  expect(await screen.findByRole("link", { name: "Sign in" })).toBeDefined();
});

test("a failed check claims neither state", async () => {
  answer(500);
  await renderLink();

  const link = await screen.findByRole("link", { name: "Account" });

  expect(link.getAttribute("href")).toBe("/account");
  expect(screen.queryByText("Sign in")).toBeNull();
});

test("the name opens a menu with the account page and sign out", async () => {
  const button = await openMenu();

  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(
    screen.getByRole("link", { name: "Your account" }).getAttribute("href"),
  ).toBe("/account");
  expect(screen.getByRole("button", { name: "Sign out" })).toBeDefined();

  fireEvent.click(button);

  expect(screen.queryByRole("link", { name: "Your account" })).toBeNull();
});

test("Escape closes the menu and returns to its button", async () => {
  const button = await openMenu();
  screen.getByRole("button", { name: "Sign out" }).focus();

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });

  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(button);
});

test("pressing or moving elsewhere closes the menu", async () => {
  const button = await openMenu();

  fireEvent.pointerDown(document.body);
  expect(button.getAttribute("aria-expanded")).toBe("false");

  fireEvent.click(button);
  act(() => screen.getByRole("button", { name: "Sign out" }).focus());
  expect(button.getAttribute("aria-expanded")).toBe("true");

  act(() => screen.getByRole("link", { name: "Elsewhere" }).focus());
  expect(button.getAttribute("aria-expanded")).toBe("false");
});

test.each([204, 401])(
  "signing out with a %i answer leaves for the home page",
  async (status) => {
    await openMenu();
    answer(status);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() =>
      expect(assign).toHaveBeenCalledExactlyOnceWith("http://localhost:3000"),
    );
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/logout");
  },
);

test("a failed sign-out says so and can be tried again", async () => {
  await openMenu();
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "You are still signed in. Check your connection and try again.",
  );
  expect(assign).not.toHaveBeenCalled();

  answer(204);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  await waitFor(() => expect(assign).toHaveBeenCalledOnce());
});

test("returning to the tab checks again", async () => {
  await openMenu();
  answer(401);
  act(() => {
    window.dispatchEvent(new Event("visibilitychange"));
  });

  expect(await screen.findByRole("link", { name: "Sign in" })).toBeDefined();
});

test("a page brought back by the Back button forgets the name at once", async () => {
  await openMenu();
  let respond: (response: Response) => void = () => {};
  fetchMock.mockReturnValueOnce(
    new Promise((resolve) => {
      respond = resolve;
    }),
  );

  act(() => {
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await waitFor(() => expect(screen.queryByText("Ama Mensah")).toBeNull());

  respond(new Response("{}", { status: 401 }));
  expect(await screen.findByRole("link", { name: "Sign in" })).toBeDefined();
});
