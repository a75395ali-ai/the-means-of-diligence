<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Study assistant
- Keep study model definitions, context validation, and source classification in the browser-safe study-models module so UI and future server services share content safeguards.
- Demo responses must remain explicitly classified as demo, not curriculum extraction or live inference, because selecting a PDF does not establish access to its text.
- Local study threads use dedicated /assistant/$threadId URLs and versioned browser storage with validated per-thread context and UIMessage text parts; this prevents history mixing and preserves reload restoration without cloud persistence.
- Live study inference uses a server function with bounded validated history and server-verified catalog relationships; model calls and credentials never enter browser code.
- Study answers call Groq (GROQ_API_KEY, openai/gpt-oss-120b then qwen/qwen3.8-27b then openai/gpt-oss-20b; model ids verified against GET /v1/models) with Gemini (GEMINI_API_KEY) as last fallback, all via OpenAI-compatible endpoints, so student questions stay free and do not spend Lovable credits.
- Preserve legacy demo messages for display but exclude them from inference history.
- Curriculum answers come only from pages retrieved from `curriculum_pages` (OCR text per book page) via `search_curriculum_pages`; groundCitations in study-models.ts keeps only retrieved pages the answer cites as (المصدر N), writes the reference list itself and removes unvouched page numbers, so the model cannot invent or pad page references. Without matches, answers are labelled general knowledge.
- App is open to visitors without sign-in (owner's choice): curriculum catalog/pages are anon-readable, book links and study answers are issued by server functions without auth using the admin client for public curriculum data only. Exams stay per-account. Planner and achievements open to visitors via an on-device guest planner (src/lib/guest-planner.ts, localStorage) sharing buildCandidates with the server; quiz results and learning memory stay account-only.
- PWA: manifest in public/manifest.webmanifest; vite-plugin-pwa generateSW (/sw.js, NetworkFirst navigations) registered only from src/lib/pwa.ts, which refuses dev/iframe/Lovable preview hosts so previews never get stale caches. Books stay online (signed private URLs).

## Study planner
- Render the homepage welcome and section links outside PlannerAccess; only personal progress and tasks wait for account readiness, so visitors see the homepage immediately.
- Planner settings and tasks belong to authenticated students; shared client queries are keyed by user ID and run only after browser session readiness.
- AI prioritizes validated task IDs on the server; deterministic placement enforces availability, manual-task reservations, breaks and exam deadlines so model output cannot expand time or discard tasks.
- Schedule commits use an owner-scoped, security-invoker transaction with a revision check; overflow stays visible and automatic overdue redistribution runs on opening the planner online, not while the app is closed.
- Assistant quiz scores travel as a `[[نتيجة {...}]]` marker that the server strips and validates (extractQuizResult in study-models.ts); the browser saves it to `quiz_results` only for signed-in owners, so guests never write data.
- Ministerial exam PDFs are untexted scans: ministerial mode solves questions the student types verbatim and never claims to know exam text.
- Learning memory lives in owner-only `study_memory` rows; the browser reads the signed-in student's own record and sends it as bounded untrusted `memory` text, and saves `[[ذاكرة {...}]]` updates parsed by the server, so the unauthenticated answer function never reads private data.
- Smart planner fills each day with up to the student's chosen subject count and splits the whole free window by subject difficulty (allocateDailyMinutes in planner-models.ts); new settings fields have zod defaults so older saved settings still parse.

- Share free-tier study provider calls through study-ai.server.ts; quiz generation validates public catalog context and structured output in bounded batches, while client grading remains explicitly estimated training. This keeps existing providers and prevents oversized responses.
