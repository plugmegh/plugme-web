import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "./page";

test("the home page shows the configured site name", () => {
  render(<Home />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Test Site" }),
  ).toBeDefined();
});
