import { unstable_rethrow } from "next/navigation";

import { apiInternalUrl, siteConfig } from "./config";

export type ApiErrorKind =
  | "validation"
  | "signed-out"
  | "not-found"
  | "too-many-tries"
  | "general";

const GENERAL_MESSAGE = "Something went wrong. Please try again.";

/** A failed backend call. `message` and `fields` are safe to show to people. */
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    message: string,
    readonly fields: Record<string, string[]> = {},
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ApiError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

/**
 * Calls the backend and returns its JSON.
 *
 * In the browser it sends the visitor's cookies and the CSRF token that writes need.
 *
 * @param path Path on the backend, starting with `/api/`.
 * @throws {ApiError} For every failure, including no connection.
 */
export async function api<T>(
  path: string,
  { method = "GET", body }: ApiOptions = {},
): Promise<T> {
  try {
    const response = await send(path, method, body);

    if (!response.ok) {
      throw await toApiError(response);
    }

    return (response.status === 204 ? undefined : await response.json()) as T;
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError("general", GENERAL_MESSAGE, {}, { cause: error });
  }
}

async function send(
  path: string,
  method: string,
  body: unknown,
): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const init: RequestInit = { method, headers };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  if (typeof window === "undefined") {
    return fetch(`${apiInternalUrl || siteConfig.apiUrl}${path}`, init);
  }

  const url = `${siteConfig.apiUrl}${path}`;
  init.credentials = "include";

  if (method === "GET") {
    return fetch(url, init);
  }

  const write = (token: string) =>
    fetch(url, { ...init, headers: { ...headers, "X-XSRF-TOKEN": token } });

  const response = await write(csrfToken() ?? (await refreshCsrfToken()));

  return response.status === 419 ? write(await refreshCsrfToken()) : response;
}

/**
 * Whether this browser may have a session. The backend sets this readable
 * cookie together with the hidden session cookie, so it is a hint and no proof.
 */
export function mayHaveSession(): boolean {
  return csrfToken() !== undefined;
}

function csrfToken(): string | undefined {
  const value = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1];

  return value && decodeURIComponent(value);
}

async function refreshCsrfToken(): Promise<string> {
  await fetch(`${siteConfig.apiUrl}/sanctum/csrf-cookie`, {
    credentials: "include",
  });

  return csrfToken() ?? "";
}

async function toApiError(response: Response): Promise<ApiError> {
  if (response.status === 422) {
    const { errors } = await response.json();

    if (errors) {
      return new ApiError(
        "validation",
        "Check the marked fields and try again.",
        errors,
      );
    }
  }

  if (response.status === 401) {
    return new ApiError("signed-out", "Sign in to continue.");
  }

  if (response.status === 404) {
    return new ApiError("not-found", "We could not find that.");
  }

  if (response.status === 429) {
    return new ApiError(
      "too-many-tries",
      "Too many tries. Wait a while and try again.",
    );
  }

  return new ApiError("general", GENERAL_MESSAGE);
}
