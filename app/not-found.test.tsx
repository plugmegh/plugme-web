import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import NotFound from "./not-found";

test("an unknown address explains itself and links home", () => {
  render(<NotFound />);

  expect(
    screen.getByRole("heading", { name: "We could not find that page" }),
  ).toBeDefined();
  expect(
    screen
      .getByRole("link", { name: "Go to the home page" })
      .getAttribute("href"),
  ).toBe("/");
});
