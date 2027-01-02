import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { queryClient } from "@/lib/me";

import { AccountForm } from "./account-form";

const ME = {
  name: "Ama Mensah",
  email: "ama@example.com",
  email_confirmed: true,
  phone: null,
};
const SAVED = { ...ME, phone: "+233241234567" };
const WRONG = "Enter a valid Ghana phone number";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  document.cookie = "XSRF-TOKEN=token";
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

function answer(status: number, body: unknown = {}) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), { status }),
  );
}

function box(label: string) {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function type(label: string, value: string) {
  fireEvent.change(box(label), { target: { value } });
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

function sent() {
  return JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
}

test("the phone box opens the phone keyboard and explains itself", () => {
  render(<AccountForm me={ME} />);

  const phone = box("Phone number");

  expect(phone.type).toBe("tel");
  expect(phone.autocomplete).toBe("tel");
  expect(
    document.getElementById(phone.getAttribute("aria-describedby") ?? "")
      ?.textContent,
  ).toBe("Needed to open a shop. We never use it to sign you in.");
  expect(screen.getByRole("status").textContent).toBe("");
});

test("saving shows the returned number until something is edited", async () => {
  answer(200, { data: SAVED });
  render(<AccountForm me={ME} />);

  type("Phone number", " 024 123 4567 ");
  save();

  expect(await screen.findByText("Saved")).toBeDefined();
  expect(box("Phone number").value).toBe("+233241234567");
  expect(screen.getByRole("status").textContent).toBe("Saved");
  expect(queryClient.getQueryData(["me"])).toEqual(SAVED);

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("http://localhost:8000/api/me");
  expect(init?.method).toBe("PATCH");
  expect(sent()).toEqual({ name: "Ama Mensah", phone: "024 123 4567" });

  type("Phone number", "+23324123456");
  await waitFor(() => expect(screen.queryByText("Saved")).toBeNull());
});

test("a refused number is explained under its box and stays typed", async () => {
  answer(422, { message: WRONG, errors: { phone: [WRONG] } });
  render(<AccountForm me={ME} />);

  type("Phone number", "0241");
  save();

  const error = await screen.findByText(WRONG);
  expect(box("Phone number").getAttribute("aria-describedby")).toContain(
    error.id,
  );
  expect(box("Phone number").value).toBe("0241");
  expect(document.activeElement).toBe(box("Phone number"));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText("Saved")).toBeNull();
});

test("the button is busy while saving", async () => {
  let finish: (response: Response) => void = () => {};
  fetchMock.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  render(<AccountForm me={ME} />);

  save();

  expect(
    await screen.findByRole("button", { name: "Saving..." }),
  ).toHaveProperty("disabled", true);

  finish(new Response(JSON.stringify({ data: ME })));

  expect(await screen.findByRole("button", { name: "Save" })).toHaveProperty(
    "disabled",
    false,
  );
});

test.each([
  [429, "Too many tries. Wait a while and try again."],
  [500, "Something went wrong. Please try again."],
])("a %i answer is explained without details", async (status, text) => {
  answer(status, { message: "SQLSTATE secret" });
  render(<AccountForm me={ME} />);

  type("Phone number", "024 123 4567");
  save();

  expect((await screen.findByRole("alert")).textContent).toBe(text);
  expect(box("Phone number").value).toBe("024 123 4567");
});

test("after no connection, the same details can be saved again", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  render(<AccountForm me={ME} />);

  type("Phone number", "024 123 4567");
  save();
  await screen.findByRole("alert");

  answer(200, { data: SAVED });
  save();

  expect(await screen.findByText("Saved")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("an empty name is refused without calling the backend", async () => {
  render(<AccountForm me={ME} />);

  type("Name", "  ");
  save();

  expect(await screen.findByText("Enter your name")).toBeDefined();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("an empty phone removes the number", async () => {
  answer(200, { data: ME });
  render(<AccountForm me={SAVED} />);

  expect(box("Phone number").value).toBe("+233241234567");
  type("Phone number", "");
  save();

  expect(await screen.findByText("Saved")).toBeDefined();
  expect(sent().phone).toBe("");
});
