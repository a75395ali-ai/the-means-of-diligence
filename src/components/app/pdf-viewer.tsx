import { useEffect, useRef, useState } from "react";
import { Download, X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Search, ExternalLink, Loader2, Rows3, FileText } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { drivePreview, driveDownload } from "@/lib/content";
import { normalizeBookText } from "@/lib/education-rules";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export type ReaderFile = { title: string; id?: string; url?: string; downloadUrl?: string; page?: number; bookId?: string };
export function PdfViewer({ file, onClose }: { file: ReaderFile | null; onClose: () => void }) {
  useEffect(() => {
    if (!file) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", key); };
  }, [file, onClose]);
  if (!file) return null;
  const url = file.url ?? driveDownload(file.id ?? "");
  return (
    <div role="dialog" aria-modal="true" aria-label={file.title} className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-card px-3 py-2 shadow-soft">
        <p className="truncate text-sm font-bold">{file.title}</p>
        <div className="flex shrink-0 gap-2">
          <Button asChild size="icon" title="تنزيل الملف الأصلي"><a aria-label="تنزيل" href={file.downloadUrl ?? url} download target="_blank" rel="noreferrer"><Download /></a></Button>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="إغلاق" title="إغلاق"><X /></Button>
        </div>
      </div>
      {file.url ? <BookPages key={`${file.url}#${file.page ?? 1}`} url={file.url} initialPage={file.page} bookId={file.bookId} /> : <><div className="flex justify-end border-b border-border px-3 py-1"><Button asChild variant="link" size="sm"><a href={drivePreview(file.id ?? "")} target="_blank" rel="noreferrer"><ExternalLink />فتح الملف في نافذة مستقلة</a></Button></div><iframe title={file.title} src={drivePreview(file.id ?? "")} className="w-full flex-1 border-0" allow="autoplay" /></>}
    </div>
  );
}

function BookPages({ url, initialPage = 1, bookId }: { url: string; initialPage?: number | undefined; bookId?: string | undefined }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(Math.max(1, Math.floor(initialPage)));
  const [jump, setJump] = useState(String(Math.max(1, Math.floor(initialPage))));
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(700);
  const [rendering, setRendering] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<number[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [hasText, setHasText] = useState(true);
  const [searchProgress, setSearchProgress] = useState(0);
  const [mode, setMode] = useState<"scroll" | "single">("scroll");
  const [aspect, setAspect] = useState(1.414);
  const scrollTarget = useRef<number | null>(Math.max(1, Math.floor(initialPage)));
  const canvas = useRef<HTMLCanvasElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const searchRun = useRef(0);
  const textCache = useRef(new Map<number, string>());
  const indexed = useRef<{ page: number; text: string }[] | null>(null);

  useEffect(() => {
    let canceled = false;
    let task: ReturnType<typeof import("pdfjs-dist")["getDocument"]> | undefined;
    import("pdfjs-dist").then((lib) => {
      if (canceled) return;
      lib.GlobalWorkerOptions.workerSrc = workerUrl;
      task = lib.getDocument({ url, useSystemFonts: true });
      return task.promise.then((doc) => { if (canceled) return; setPage((n) => Math.min(doc.numPages, n)); setJump((n) => String(Math.min(doc.numPages, Number(n) || 1))); setPdf(doc); void doc.getPage(1).then((p) => { const v = p.getViewport({ scale: 1 }); if (!canceled) setAspect(v.height / v.width); }); });
    }).catch(() => { if (!canceled) setError("تعذر فتح ملف الكتاب. أعد المحاولة أو نزّل الملف الأصلي."); });
    return () => { canceled = true; searchRun.current++; void task?.destroy(); };
  }, [url]);
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setWidth(Math.max(200, entry.contentRect.width - 24)); });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!pdf || mode !== "single") return;
    let canceled = false;
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | undefined;
    setRendering(true);
    pdf.getPage(page).then((p) => {
      const el = canvas.current;
      if (canceled || !el) return;
      const base = p.getViewport({ scale: 1 });
      const view = p.getViewport({ scale: width / base.width * zoom });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.floor(view.width * ratio); el.height = Math.floor(view.height * ratio);
      el.style.width = `${view.width}px`; el.style.height = `${view.height}px`;
      renderTask = p.render({ canvas: el, viewport: view, transform: [ratio, 0, 0, ratio, 0, 0] });
      return renderTask.promise;
    }).then(() => { if (!canceled) setRendering(false); }).catch((e: unknown) => { if (!canceled && !(e instanceof Error && e.name === "RenderingCancelledException")) { setError("تعذر عرض هذه الصفحة."); setRendering(false); } });
    return () => { canceled = true; renderTask?.cancel(); };
  }, [pdf, page, width, zoom, mode]);
  useEffect(() => {
    // Keep the current page in view when switching to scroll mode or after resizing/zooming.
    if (!pdf || mode !== "scroll") return;
    const target = scrollTarget.current ?? page;
    scrollTarget.current = null;
    requestAnimationFrame(() => container.current?.querySelector<HTMLElement>(`[data-page="${target}"]`)?.scrollIntoView({ block: "start" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdf, mode, width, zoom]);
  function trackScroll() {
    const el = container.current;
    if (!el || mode !== "scroll") return;
    const line = el.getBoundingClientRect().top + el.clientHeight / 3;
    for (const item of el.querySelectorAll<HTMLElement>("[data-page]")) {
      const box = item.getBoundingClientRect();
      if (box.bottom > line) { const n = Number(item.dataset["page"]); if (n !== page) { setPage(n); setJump(String(n)); } break; }
    }
  }
  function goTo(value: number) {
    if (!pdf || !Number.isFinite(value)) return;
    const n = Math.min(pdf.numPages, Math.max(1, Math.floor(value)));
    setPage(n); setJump(String(n));
    if (mode === "scroll") container.current?.querySelector<HTMLElement>(`[data-page="${n}"]`)?.scrollIntoView({ block: "start" });
    else container.current?.scrollTo({ top: 0 });
  }
  async function search() {
    if (!pdf || !query.trim()) return;
    const run = ++searchRun.current;
    setSearching(true); setSearched(false); setHits([]); setSearchProgress(0);
    const results: number[] = [];
    let textFound = false;
    const term = normalizeBookText(query);
    try {
      // Scanned books have no text layer; use the OCR page text stored in the database.
      if (bookId) {
        if (!indexed.current) {
          const { data, error: dbError } = await supabase.from("curriculum_pages").select("page_number, content").eq("book_id", bookId).order("page_number");
          if (!dbError && data?.length) indexed.current = data.map((row) => ({ page: row.page_number, text: normalizeBookText(row.content) }));
        }
        if (run !== searchRun.current) return;
        if (indexed.current) {
          const found = indexed.current.filter((row) => row.text.includes(term)).map((row) => row.page);
          setHasText(true); setHits(found); setSearched(true); setSearchProgress(100);
          const first = found[0]; if (first !== undefined) goTo(first);
          return;
        }
      }
      for (let n = 1; n <= pdf.numPages; n++) {
        if (run !== searchRun.current) return;
        let text = textCache.current.get(n);
        if (text === undefined) {
          const p = await pdf.getPage(n); const content = await p.getTextContent();
          text = normalizeBookText(content.items.map((item) => "str" in item ? item.str : "").join(" "));
          textCache.current.set(n, text);
        }
        if (text) textFound = true;
        if (text.includes(term)) results.push(n);
        if (run === searchRun.current) setSearchProgress(Math.round(n / pdf.numPages * 100));
      }
      if (run !== searchRun.current) return;
      setHasText(textFound); setHits(results); setSearched(true);
      const first = results[0]; if (first !== undefined) goTo(first);
    } catch { if (run === searchRun.current) setError("تعذر البحث داخل هذا الملف."); }
    finally { if (run === searchRun.current) setSearching(false); }
  }
  return <>
    <div className="flex flex-wrap items-center justify-center gap-2 border-b border-border bg-card p-2">
      <Button variant="ghost" size="icon" aria-label="الصفحة السابقة" title="الصفحة السابقة" disabled={!pdf || page <= 1} onClick={() => goTo(page - 1)}><ChevronRight /></Button>
      <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); goTo(Number(jump)); }}>
        <input aria-label="رقم الصفحة" className="h-9 w-16 rounded-md border border-input bg-background text-center" type="number" min={1} max={pdf?.numPages ?? 1} value={jump} onChange={(e) => setJump(e.target.value)} disabled={!pdf} />
        <span className="text-xs text-muted-foreground">من {pdf?.numPages ?? "…"}</span><Button variant="outline" size="sm" disabled={!pdf}>انتقال</Button>
      </form>
      <Button variant="ghost" size="icon" aria-label="الصفحة التالية" title="الصفحة التالية" disabled={!pdf || page >= pdf.numPages} onClick={() => goTo(page + 1)}><ChevronLeft /></Button>
      <Button variant="ghost" size="icon" aria-label="تصغير" title="تصغير" disabled={!pdf || zoom <= 0.75} onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}><ZoomOut /></Button>
      <Button variant={mode === "scroll" ? "secondary" : "ghost"} size="sm" disabled={!pdf} aria-pressed={mode === "scroll"} title={mode === "scroll" ? "عرض صفحة واحدة" : "التمرير المستمر"} onClick={() => { scrollTarget.current = page; setMode((m) => m === "scroll" ? "single" : "scroll"); }}>{mode === "scroll" ? <><FileText />صفحة واحدة</> : <><Rows3 />التمرير</>}</Button>
      <span className="w-12 text-center text-xs">{Math.round(zoom * 100)}%</span>
      <Button variant="ghost" size="icon" aria-label="تكبير" title="تكبير" disabled={!pdf || zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z + 0.25))}><ZoomIn /></Button>
    </div>
    <form onSubmit={(e) => { e.preventDefault(); void search(); }} className="flex gap-2 border-b border-border bg-card p-2">
      <input aria-label="البحث داخل الكتاب" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="البحث داخل الكتاب" className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" />
      <Button disabled={!pdf || searching || !query.trim()} type="submit" aria-label="بحث"><Search />{searching ? `${searchProgress}%` : "بحث"}</Button>
    </form>
    {searched && <div aria-live="polite" className="max-h-28 overflow-y-auto border-b border-border p-2 text-sm">{!hasText ? "هذا الكتاب مصوّر ولا يحتوي نصاً قابلاً للبحث؛ يحتاج إلى معالجة التعرف على النصوص." : hits.length ? <div className="flex flex-wrap gap-2"><span>{hits.length} صفحات مطابقة</span>{hits.map((n) => <Button key={n} variant="outline" size="sm" onClick={() => goTo(n)}>صفحة {n}</Button>)}</div> : "لا توجد نتائج مطابقة."}</div>}
    <div ref={container} onScroll={trackScroll} className="relative min-h-0 flex-1 overflow-auto bg-muted p-3" dir="ltr">
      {error ? <div dir="rtl" role="alert" className="mx-auto max-w-md py-10 text-center"><p>{error}</p><Button asChild variant="link"><a href={url} target="_blank" rel="noreferrer"><ExternalLink />فتح الملف الأصلي</a></Button></div> : <>
        {mode === "scroll" && pdf ? <div className="flex flex-col items-center gap-3">{Array.from({ length: pdf.numPages }, (_, i) => <ScrollPage key={i + 1} pdf={pdf} n={i + 1} width={width * zoom} aspect={aspect} />)}</div> : <>
        {(!pdf || rendering) && <div dir="rtl" aria-live="polite" className="sticky top-2 z-10 flex items-center justify-center gap-2 bg-card p-2 text-sm"><Loader2 className="size-4 animate-spin" />جارٍ تحميل الصفحة…</div>}
        <canvas ref={canvas} role="img" aria-label={`صفحة ${page}`} className="mx-auto shadow-soft" />
        </>}
      </>}
    </div>
  </>;
}

function ScrollPage({ pdf, n, width, aspect }: { pdf: PDFDocumentProxy; n: number; width: number; aspect: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [height, setHeight] = useState(width * aspect);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setNear(Boolean(entry?.isIntersecting)), { rootMargin: "1200px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let canceled = false;
    let task: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | undefined;
    pdf.getPage(n).then((p) => {
      const el = canvas.current;
      if (canceled || !el) return;
      const base = p.getViewport({ scale: 1 });
      const view = p.getViewport({ scale: width / base.width });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.floor(view.width * ratio); el.height = Math.floor(view.height * ratio);
      el.style.width = `${view.width}px`; el.style.height = `${view.height}px`;
      setHeight(view.height);
      task = p.render({ canvas: el, viewport: view, transform: [ratio, 0, 0, ratio, 0, 0] });
      return task.promise;
    }).catch(() => undefined);
    return () => { canceled = true; task?.cancel(); };
  }, [near, pdf, n, width]);
  return <div ref={box} data-page={n} className="relative bg-card shadow-soft" style={{ width, height }}>
    {near ? <canvas ref={canvas} role="img" aria-label={`صفحة ${n}`} /> : <span dir="rtl" className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">صفحة {n}</span>}
  </div>;
}
