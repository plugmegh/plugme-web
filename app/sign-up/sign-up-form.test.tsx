import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SignUpForm } from "./sign-up-form";

const fetchMock = vi.fn<typeof fetch>();

const ANSWERS = {
  Name: "Ama Mensah",
  Email: "ama@example.com",
  Password: "quiet-river-lamp-42",
};

beforeEach(() => {
  document.cookie = "XSRF-TOKEN=token";
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

function answer(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), { status }),
  );
}

function box(label: string) {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function submit(answers: Partial<typeof ANSWERS> = {}) {
  for (const [label, value] of Object.entries({ ...ANSWERS, ...answers })) {
    fireEvent.change(box(label), { target: { value } });
  }

  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

test("it asks for name, email and password only, with password manager hints", () => {
  const { container } = render(<SignUpForm />);
  const boxes = [...container.querySelectorAll("input")];

  expect(boxes.map((input) => [input.name, input.autocomplete])).toEqual([
    ["name", "name"],
    ["email", "email"],
    ["password", "new-password"],
  ]);
  expect(box("Password").type).toBe("password");
});

test("a submit before the page has loaded cannot put the password in the address", () => {
  const { container } = render(<SignUpForm />);

  expect(container.querySelector("form")?.method).toBe("post");
});

test("wrong answers are explained without calling the backend", async () => {
  render(<SignUpForm />);

  submit({ Name: "  ", Email: "ama@", Password: "short" });

  expect(await screen.findByText("Enter your name")).toBeDefined();
  expect(screen.getByText("Enter a valid email address")).toBeDefined();
  expect(screen.getByText("Use at least 8 characters")).toBeDefined();
  expect(document.activeElement).toBe(box("Name"));
  expect(fetchMock).not.toHaveBeenCalled();
});

test("a refused password is explained under its box and the other answers stay", async () => {
  const message = "This password is too common.";
  answer(422, { message, errors: { password: [message] } });
  render(<SignUpForm />);

  submit({ Password: "password123" });

  const error = await screen.findByText(message);

  expect(box("Password").getAttribute("aria-describedby")).toContain(error.id);
  expect(document.activeElement).toBe(box("Password"));
  expect(box("Name").value).toBe(ANSWERS.Name);
  expect(box("Email").value).toBe(ANSWERS.Email);
});

test.each([
  [429, "Too many tries. Wait a while and try again."],
  [500, "Something went wrong. Please try again."],
])("a %i answer is announced and can be tried again", async (status, text) => {
  answer(status, { message: "SQLSTATE secret" });
  render(<SignUpForm />);

  submit();

  expect((await screen.findByRole("alert")).textContent).toBe(text);

  answer(202, { message: "Check your email" });
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));

  expect(
    await screen.findByRole("heading", { name: "Check your email" }),
  ).toBeDefined();
});

test("the button is busy while sending, then the person is told to check their email", async () => {
  let respond: (response: Response) => void = () => {};
  fetchMock.mockReturnValueOnce(
    new Promise((resolve) => {
      respond = resolve;
    }),
  );
  render(<SignUpForm />);

  submit({ Email: " ama@example.com " });

  const button = await screen.findByRole("button", {
    name: "Creating account...",
  });
  expect(button).toHaveProperty("disabled", true);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
    name: "Ama Mensah",
    email: "ama@example.com",
    password: "quiet-river-lamp-42",
  });

  respond(new Response("{}", { status: 202 }));

  const heading = await screen.findByRole("heading", {
    name: "Check your email",
  });
  expect(document.activeElement).toBe(heading);
  expect(screen.getByText("ama@example.com")).toBeDefined();
  expect(screen.queryByRole("textbox")).toBeNull();
});
