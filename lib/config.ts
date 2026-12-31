function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. See .env.example.`);
  }

  return value;
}

/** Site identity and addresses. Nothing else in the app may hardcode these. */
export const siteConfig = {
  name: required("NEXT_PUBLIC_SITE_NAME", process.env.NEXT_PUBLIC_SITE_NAME),
  url: required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL),
  apiUrl: required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
};

/** Address the website's own server uses to reach the backend. Empty in the browser. */
export const apiInternalUrl = process.env.API_INTERNAL_URL;
