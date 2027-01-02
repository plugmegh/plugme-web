import { QueryClient, useQuery } from "@tanstack/react-query";

import { api, ApiError } from "./api";

export type Me = {
  name: string;
  email: string;
  email_confirmed: boolean;
  phone: string | null;
};

const ME = ["me"];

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
    { queryKey: ME, queryFn: fetchMe, retry: false },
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
 * Saves changes to the signed-in person and shows the result everywhere. A
 * check that started earlier is dropped, because it may hold the old details.
 */
export async function saveMe(changes: {
  name: string;
  phone: string;
}): Promise<Me> {
  try {
    const { data } = await api<{ data: Me }>("/api/me", {
      method: "PATCH",
      body: changes,
    });
    await queryClient.cancelQueries({ queryKey: ME });
    queryClient.setQueryData(ME, data);

    return data;
  } catch (error) {
    if (error instanceof ApiError && error.kind === "signed-out") {
      queryClient.setQueryData(ME, null);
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
