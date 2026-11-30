import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Book files are private in storage; only signed-in students get short-lived links, issued here.
export const getTextbookFileUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.string().uuid(), download: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: book, error } = await context.supabase
      .from("educational_pdfs").select("title_ar, storage_bucket, storage_path").eq("id", data.bookId).maybeSingle();
    if (error || !book) throw new Error("الكتاب غير موجود");
    if (book.storage_bucket !== "educational-pdfs") throw new Error("ملف غير متاح");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from(book.storage_bucket);
    const res = data.download
      ? await bucket.createSignedUrl(book.storage_path, 3600, { download: `${book.title_ar}.pdf` })
      : await bucket.createSignedUrl(book.storage_path, 3600);
    if (res.error) throw new Error("تعذر تجهيز رابط الكتاب");
    return res.data.signedUrl;
  });
