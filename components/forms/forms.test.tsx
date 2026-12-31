import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { SubmitButton } from "./submit-button";
import { TextField } from "./text-field";

afterEach(cleanup);

function describedText(box: HTMLElement) {
  return (box.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent);
}

test("a box is read together with its hint and error", () => {
  render(<TextField label="Shop" hint="Up to 40 letters" error="Too long" />);

  const box = screen.getByLabelText("Shop");

  expect(box.getAttribute("aria-invalid")).toBe("true");
  expect(describedText(box)).toEqual(["Up to 40 letters", "Too long"]);
});

test("a box without a problem is not marked", () => {
  render(<TextField label="Shop" />);

  const box = screen.getByLabelText("Shop");

  expect(box.getAttribute("aria-invalid")).toBe("false");
  expect(describedText(box)).toEqual([]);
});

test("the button cannot be pressed while busy", () => {
  const props = { label: "Save", busyLabel: "Saving..." };
  const { rerender } = render(<SubmitButton busy={false} {...props} />);

  expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
    "disabled",
    false,
  );

  rerender(<SubmitButton busy {...props} />);

  expect(screen.getByRole("button", { name: "Saving..." })).toHaveProperty(
    "disabled",
    true,
  );
});
