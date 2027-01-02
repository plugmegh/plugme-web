import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { queryClient } from "@/lib/me";

import { AccountDetails } from "./account-details";

const ME = {
  name: "Ama Mensah",
  email: "ama@example.com",
  email_confirmed: true,
  phone: null,
};

const fetchMock = vi.fn<typeof fetch>();
const router = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => router,
}));

beforeEach(() => {
  document.cookie = "XSRF-TOKEN=token";
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  fetchMock.mockReset();
  router.replace.mockReset();
  vi.unstubAllGlobals();
});

function answer(status: number, body: unknown = {}) {
  fetchMock.mockResolvedValueOnce(
    new Response(status === 204 ? null : JSON.stringify(body), { status }),
  );
}

test("a confirmed person sees their name and email, and no notice", async () => {
  answer(200, { data: ME });
  render(<AccountDetails />);

  expect(screen.getByText("Loading your account...")).toBeDefined();
  expect(await screen.findByDisplayValue("Ama Mensah")).toBeDefined();
  expect(screen.getByText("ama@example.com")).toBeDefined();
  expect(screen.queryByText("Confirm your email")).toBeNull();
  expect(router.replace).not.toHaveBeenCalled();
});

test("signed-out visitors go to sign-in and back", async () => {
  answer(401);
  render(<AccountDetails />);

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledExactlyOnceWith(
      "/sign-in?next=/account",
    ),
  );
});

test("without a connection the page offers to try again", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  render(<AccountDetails />);

  expect((await screen.findByRole("alert")).textContent).toContain(
    "We could not load your account.",
  );

  answer(200, { data: ME });
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByDisplayValue("Ama Mensah")).toBeDefined();
  expect(router.replace).not.toHaveBeenCalled();
});

test.each([
  [204, "We sent you a new link. Check your email."],
  [429, "Too many tries. Wait a while and try again."],
  [500, "Something went wrong. Please try again."],
])("sending the link again with a %i answer says %j", async (status, text) => {
  answer(200, { data: { ...ME, email_confirmed: false } });
  render(<AccountDetails />);
  await screen.findByRole("heading", { name: "Confirm your email" });

  answer(status, { message: "SQLSTATE secret" });
  fireEvent.click(screen.getByRole("button", { name: "Send again" }));

  expect((await screen.findByText(text)).role).toBe("status");
  expect(fetchMock.mock.calls[1][0]).toBe(
    "http://localhost:8000/api/email/verification-notification",
  );
  expect(screen.getByRole("button", { name: "Send again" })).toHaveProperty(
    "disabled",
    false,
  );
});

test("a background check keeps what was typed, unless the person changed", async () => {
  answer(200, { data: ME });
  render(<AccountDetails />);
  const typed = { target: { value: "024 123 4567" } };
  fireEvent.change(await screen.findByLabelText("Phone number"), typed);

  answer(200, { data: { ...ME, email_confirmed: false } });
  await act(() => queryClient.refetchQueries());

  await screen.findByRole("heading", { name: "Confirm your email" });
  expect(screen.getByLabelText("Phone number")).toHaveProperty(
    "value",
    "024 123 4567",
  );

  const other = { name: "Kofi Owusu", email: "kofi@example.com" };
  answer(200, { data: { ...ME, ...other } });
  await act(() => queryClient.refetchQueries());

  expect(await screen.findByDisplayValue("Kofi Owusu")).toBeDefined();
  expect(screen.getByLabelText("Phone number")).toHaveProperty("value", "");
});

test("saving after the session ended leads to sign-in and back", async () => {
  answer(200, { data: ME });
  render(<AccountDetails />);
  await screen.findByDisplayValue("Ama Mensah");

  answer(401);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledExactlyOnceWith(
      "/sign-in?next=/account",
    ),
  );
});
