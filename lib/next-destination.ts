import { siteConfig } from "./config";

/**
 * Where a person goes after signing in.
 *
 * Only the merchant dashboard and pages of this website are allowed. Anything
 * else leads to the account page, so a link cannot send people to another site.
 *
 * @param next The `next` value from the address of the sign-in page.
 * @returns A full address.
 */
export function nextDestination(next: string | null): string {
  if (next === "merchant") {
    return `${siteConfig.apiUrl}/merchant`;
  }

  const account = new URL("/account", siteConfig.url);

  if (!next?.startsWith("/") || !URL.canParse(next, siteConfig.url)) {
    return account.href;
  }

  const page = new URL(next, siteConfig.url);

  return page.origin === account.origin ? page.href : account.href;
}
