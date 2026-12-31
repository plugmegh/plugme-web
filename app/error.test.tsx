import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";

import PageError from "./error";
import GlobalError from "./global-error";

afterEach(cleanup);

const failure = { error: new Error("SQLSTATE secret"), retry: vi.fn() };

test("a failed page shows a plain message and can be tried again", () => {
  render(<PageError {...failure} />);

  expect(
    screen.getByRole("heading", { name: "Something went wrong" }),
  ).toBeDefined();
  expect(document.body.textContent).not.toContain("SQLSTATE");

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(failure.retry).toHaveBeenCalledOnce();
});

test("a failed layout shows the same message in its own document", () => {
  const html = renderToStaticMarkup(<GlobalError {...failure} />);

  expect(html).toMatch(/^<html lang="en"/);
  expect(html).toContain("<title>Test Site</title>");
  expect(html).toContain("Something went wrong");
  expect(html).toContain("Try again");
  expect(html).not.toContain("SQLSTATE");
});
