import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SignInForm } from "./sign-in-form";

const WRONG = "The email or password is not correct.";

const fetchMock = vi.fn<typeof fetch>();
const replace = vi.fn();

beforeEach(() => {
  document.cookie = "XSRF-TOKEN=token";
  vi.stubGlobal("fetch", fetchMock);
  openedWith("");
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  replace.mockReset();
  vi.unstubAllGlobals();
});

function openedWith(search: string) {
  vi.stubGlobal("location", { search, replace });
}

function answer(status: number, body: unknown = {}) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), { status }),
  );
}

function box(label: string) {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function submit(email = "ama@example.com", password = "quiet-river-lamp-42") {
  fireEvent.change(box("Email"), { target: { value: email } });
  fireEvent.change(box("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

test("the form helps password managers and keeps the password out of the address", () => {
  const { container } = render(<SignInForm />);

  expect(box("Email").autocomplete).toBe("email");
  expect(box("Password").autocomplete).toBe("current-password");
  expect(box("Password").type).toBe("password");
  expect(container.querySelector("form")?.method).toBe("post");
});

test.each([
  ["", "http://localhost:3000/account"],
  ["?next=%2Fbrowse%3Fq%3Dbag", "http://localhost:3000/browse?q=bag"],
  ["?next=merchant", "http://localhost:8000/merchant"],
  ["?next=https://evil.example", "http://localhost:3000/account"],
])("signing in with %j leads to %s", async (search, destination) => {
  openedWith(search);
  answer(200, { data: {} });
  render(<SignInForm />);

  submit(" ama@example.com ");

  await waitFor(() =>
    expect(replace).toHaveBeenCalledExactlyOnceWith(destination),
  );
  expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/login");
  expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
    email: "ama@example.com",
    password: "quiet-river-lamp-42",
  });
  expect(
    await screen.findByRole("button", { name: "Signing in..." }),
  ).toHaveProperty("disabled", true);
});

test("a wrong password is explained, and only the password is cleared", async () => {
  answer(422, { message: WRONG, errors: { email: [WRONG] } });
  render(<SignInForm />);

  submit();

  expect((await screen.findByRole("alert")).textContent).toBe(WRONG);
  expect(box("Email").value).toBe("ama@example.com");
  expect(box("Password").value).toBe("");
  expect(document.activeElement).toBe(box("Password"));
  expect(screen.getByRole("button", { name: "Sign in" })).toHaveProperty(
    "disabled",
    false,
  );
  expect(replace).not.toHaveBeenCalled();
});

test.each([
  [429, "Too many tries. Wait 30 minutes or reset your password."],
  [500, "Something went wrong. Please try again."],
])("a %i answer is explained without details", async (status, text) => {
  answer(status, { message: "SQLSTATE secret" });
  render(<SignInForm />);

  submit();

  expect((await screen.findByRole("alert")).textContent).toBe(text);
  expect(box("Password").value).toBe("quiet-river-lamp-42");
});

test("after no connection, the same details can be sent again", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  render(<SignInForm />);

  submit();
  await screen.findByRole("alert");

  answer(200, { data: {} });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  await waitFor(() => expect(replace).toHaveBeenCalledOnce());
  expect(screen.queryByRole("alert")).toBeNull();
});

test("empty boxes are explained without calling the backend", async () => {
  render(<SignInForm />);

  submit("", "");

  expect(await screen.findByText("Enter a valid email address")).toBeDefined();
  expect(screen.getByText("Enter your password")).toBeDefined();
  expect(fetchMock).not.toHaveBeenCalled();
});
