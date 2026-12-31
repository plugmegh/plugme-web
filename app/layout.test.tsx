import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

import RootLayout from "./layout";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "sans" }),
  Geist_Mono: () => ({ variable: "mono" }),
}));

test("every page has the site name, its content and a footer, in that order", () => {
  const page = new DOMParser().parseFromString(
    renderToStaticMarkup(
      <RootLayout params={Promise.resolve({})}>
        <p>Page content</p>
      </RootLayout>,
    ),
    "text/html",
  );

  const [header, main, footer] = page.body.children;

  expect(page.body.children).toHaveLength(3);
  expect(header.querySelector("a[href='/']")?.textContent).toBe("Test Site");
  expect(main.tagName).toBe("MAIN");
  expect(main.textContent).toBe("Page content");
  expect(footer.tagName).toBe("FOOTER");
  expect(footer.textContent).toContain("Test Site never collects your money");
});
