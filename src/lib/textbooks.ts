import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getTextbookFileUrl } from "./textbook-files.functions";
import type { Tables } from "@/integrations/supabase/types";

export type Textbook = Tables<"educational_pdfs">;
export const textbooksQuery = queryOptions({
  queryKey: ["textbooks"],
  queryFn: async () => {
    const { data, error } = await supabase.from("educational_pdfs").select("*").not("subject_id", "is", null).not("grade_id", "is", null).order("title_ar");
    if (error) throw error;
    return data;
  },
});

export async function textbookUrl(book: Textbook, download = false) {
  if (book.storage_bucket === "lovable-assets" && book.storage_path.startsWith("/__l5e/assets-v1/")) return book.storage_path;
  return getTextbookFileUrl({ data: { bookId: book.id, download } });
}
