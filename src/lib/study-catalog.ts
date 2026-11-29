import { gradesQuery, subjectsQuery } from "./content";
import { textbooksQuery } from "./textbooks";
import type { QueryClient } from "@tanstack/react-query";

export async function loadStudyCatalog(queryClient: QueryClient) {
  await Promise.all([
    queryClient.ensureQueryData(gradesQuery),
    queryClient.ensureQueryData(subjectsQuery),
    queryClient.ensureQueryData(textbooksQuery),
  ]);
}
