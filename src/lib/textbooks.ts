import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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
  const { data, error } = download
    ? await supabase.storage.from(book.storage_bucket).createSignedUrl(book.storage_path, 3600, { download: `${book.title_ar}.pdf` })
    : await supabase.storage.from(book.storage_bucket).createSignedUrl(book.storage_path, 3600);
  if (error) throw error;
  return data.signedUrl;
}
