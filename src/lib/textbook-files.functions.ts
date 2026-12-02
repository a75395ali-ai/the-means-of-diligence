import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Book files are private in storage; visitors get short-lived signed links issued here (app is open without sign-in).
export const getTextbookFileUrl = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ bookId: z.string().uuid(), download: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: book, error } = await supabaseAdmin
      .from("educational_pdfs").select("title_ar, storage_bucket, storage_path").eq("id", data.bookId).not("grade_id", "is", null).not("subject_id", "is", null).maybeSingle();
    if (error || !book) throw new Error("الكتاب غير موجود");
    if (book.storage_bucket !== "educational-pdfs") throw new Error("ملف غير متاح");
    const bucket = supabaseAdmin.storage.from(book.storage_bucket);
    const res = data.download
      ? await bucket.createSignedUrl(book.storage_path, 3600, { download: `${book.title_ar}.pdf` })
      : await bucket.createSignedUrl(book.storage_path, 3600);
    if (res.error) throw new Error("تعذر تجهيز رابط الكتاب");
    return res.data.signedUrl;
  });
