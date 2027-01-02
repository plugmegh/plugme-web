import { QueryClient, useQuery } from "@tanstack/react-query";

import { api, ApiError } from "./api";

export type Me = { name: string; email: string; email_confirmed: boolean };

/**
 * One client shared by the header and the account page, without a provider in
 * the layout that would load this library on every page. `mount` makes it check
 * again when the person returns to the tab.
 */
export const queryClient = new QueryClient();
queryClient.mount();

if (typeof window !== "undefined") {
  window.addEventListener("pageshow", forgetRestoredPerson);
}

/** The signed-in person: undefined while unknown, null when signed out. */
export function useMe() {
  return useQuery(
    { queryKey: ["me"], queryFn: fetchMe, retry: false },
    queryClient,
  );
}

async function fetchMe(): Promise<Me | null> {
  try {
    return (await api<{ data: Me }>("/api/me")).data;
  } catch (error) {
    if (error instanceof ApiError && error.kind === "signed-out") {
      return null;
    }

    throw error;
  }
}

/**
 * The Back button can bring back a page exactly as it was left, with the name
 * of someone who has signed out since.
 */
function forgetRestoredPerson(event: PageTransitionEvent) {
  if (event.persisted) {
    void queryClient.resetQueries();
  }
}
