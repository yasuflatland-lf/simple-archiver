# Architecture (L2)

> Doc layers: L1 = [`/CLAUDE.md`](../CLAUDE.md) / L2 = this file / L3 = [`/.claude/`](../.claude/).
> The authoritative design lives in Notion; the local mirror is `docs/superpowers/specs/` (git-ignored).

## Overview

`simple-archiver` is a **Mac/Windows native desktop app** that lets you drag and drop multiple rar/zip files and folders and produce either renamed zip archives or extracted folders.

- `OutputMode::Zip` extracts rar/zip inputs before re-compressing them and zips folder inputs as-is; `OutputMode::Folder` extracts archive inputs and places their trees as folders
- processed by N parallel workers; sequence numbers start at the draft's configured number and are fixed at job-creation time in list order (independent of completion order)
- output goes to a single user-specified folder; `ConflictPolicy` selects auto-rename, skip, or overwrite at a collision, and defaults to `AutoRename` (see the authoritative definitions in [the domain model](../.claude/domain-model.md))
- errors are **caught per task and other tasks continue**; a succeeded/skipped/cancelled/failed summary is shown
- cancellation is required for the MVP (interrupt in-flight work + clean up partial output/temp)

WHY: `OutputMode` splits planning and execution at the top level, while `ConflictPolicy` determines the destination-side effect for either branch.

## Current state

**Rar extraction landed (PR8).** The execution engine is connected end-to-end: Tauri commands mutate a backend-held session draft, drive the application engine, and stream progress events to the frontend. Domain / application / infrastructure and the presentation adapter are all implemented. Rar support (extract → temp → zip) is complete: `UnrarExtractor` extracts into a `TempWorkspace` RAII guard; `FormatRegistry` routes `RarFile` → temp extraction → compression and `Folder` → direct compression in Re-archive mode. Unarchive places extracted directories in the destination and skips folder inputs. Treat this document as the live architecture description.

**Frontend**: the design-system foundation is in place (Linear-style role tokens, OS light/dark theme, Inter typography, Button/Input/Label primitives, ThemeProvider). **The main screen is wired end-to-end (PR7)**: drag-drop / dialog file intake, draft list with reorder, naming-rule preview, output-dir picker, run/cancel controls, per-file progress, and the grouped results — all driven through a zustand store that mirrors the backend draft.

## Layered / hexagonal structure

The Rust backend is split across a **Cargo workspace** with two crates: a pure `simple-archiver-core` crate holding `domain` / `application` / `infrastructure`, and the `src-tauri` crate holding `presentation`.

```
presentation   src-tauri/src/presentation/ — Tauri commands, session state, DTO/event wiring
               commands.rs  — 12 Tauri commands: nine draft mutations (add_items, reorder, remove_item, set_naming_rule, set_start_number, set_output_dir, set_output_mode, set_conflict_policy, clear_items), preview_output_name, run_job, cancel_job + run_job_inner testability seam
               state.rs     — JobDraft (mutable session draft) + RunState (single-active-job guard) + AppState (Tauri managed state)
               dto.rs       — wire-contract DTOs with serde + ts-rs bindings (ProgressEvent, DraftSnapshot, JobSummaryDto, …)
               events.rs    — ProgressEmitter trait seam + TauriEmitter (production) + RecordingEmitter (test double)
               dto_map.rs   — conversions between core types and wire DTOs
application    simple-archiver-core — use case / orchestration
               RunArchiveJob: N parallel workers, progress aggregation, cancellation, error tally / ports: OutputStrategy, Extractor, Archiver, Placer, Clock / FormatRegistry: routes SourceItem to prepared dir
domain         simple-archiver-core — pure, no IO (the main TDD battleground)
               ArchiveJob (aggregate root) / ArchiveTask / NamingRule / SequenceNumber / SourceItem / OutputDirectory / OutputMode / ConflictPolicy
infrastructure simple-archiver-core — isolates the variation / adapters
               ZipOutput / FolderOutput / ZipArchiver(async_zip) / ArchiveExtractor + UnrarExtractor + ZipExtractor / FsPlacer / TempWorkspace / SystemClock
```

**Why a workspace (core split from Tauri):** Tauri's `generate_context!()` requires the built frontend `dist/` at compile time. Keeping `domain`/`application` inside the Tauri crate would couple pure-logic `cargo test` / `clippy` to a frontend build. The standalone `simple-archiver-core` crate lets domain tests run with no `dist/`/webview (the TDD battleground stays fast); CI's `core` job builds `-p simple-archiver-core` so it never pulls in Tauri.

## Layer boundary discipline (strict)

- **Dependency direction**: `presentation → application → domain`, `infrastructure → domain`. `domain` depends on no other layer.
- **`domain` is pure**: no IO, async, or external-crate dependencies. All file/process/clock access goes through ports. This includes naming logic: the logos lexer + LALRPOP grammar that parse/validate/resolve naming templates generate pure, IO-free, async-free code and live entirely in `domain`. Keeping naming in `domain` makes it testable-first and reusable by later job/execution work.
- **`ArchiveJob` is the aggregate root** (PR4): it holds an ordered `Vec<ArchiveTask>` as the single source of truth. The sequence number and resolved output name are *re-derived from list position* on every read — never stored as a second copy. WHY: the aggregate encapsulates the "ordering ↔ sequence ↔ output name" invariant so the PR5 execution engine can trust it without extra synchronisation. Output names are unique within the job (compared case-insensitively via ASCII case-fold; non-ASCII Unicode folding is deferred). `TaskId` is a stable identity separate from position; it never doubles as a sequence number.
- **IO is isolated behind five ports** (`OutputStrategy` prepared tree→output / `Extractor` archive→temporary tree / `Archiver` tree→zip / `Placer` tree→output folder / `Clock`), with implementations in `infrastructure`. PR-5a evolved `Archiver` to `trait Archiver: Send + Sync` with `fn compress(&self, src, dest, ctx: &CompressContext) -> impl Future<Output = Result<(), ArchiveError>> + Send` (RPITIT). WHY: the engine drives implementations across `tokio::spawn`, which needs a `Send` future and a `Send + Sync` trait. `Clock` (`fn now(&self) -> Instant`, `Send + Sync`) was added so `elapsed` is testable with a `FixedClock`. `Extractor` is `Send + Sync` and uses the RPITIT form matching `Archiver`: `fn extract(&self, src_rar: &Path) -> impl Future<Output = Result<Box<dyn ExtractedTree>, ExtractError>> + Send` (no `#[allow(async_fn_in_trait)]`), since the engine drives it across `tokio::spawn` just like the archiver. `Placer::place` returns the actual destination or `PlaceError`; `FsPlacer` performs the blocking recursive copy on `spawn_blocking` and applies the job's collision policy. WHY: Folder-mode writes remain replaceable and testable without filesystem IO entering the application layer. `OutputStrategy::produce` sits in front of `Archiver`/`Placer` so the engine handles every output mode through one port (`ZipOutput` wraps `ZipArchiver`, `FolderOutput` wraps `FsPlacer`); it answers `Produced::At` / `KeptExisting` / `Nothing`, where `Nothing` covers a task whose `OutputName` yields no destination.
- **Default visibility is `pub(crate)`**; layer boundaries are enforced with clippy. Parser/codegen internals — `Token`, `Lexer`, `LexError`, `Segment`, the generated `template` module, and `parse_segments` — are `pub(crate)` or private. The crate's public surface is limited to validated value objects (`NamingRule`, `SequenceNumber`, `FileStem`, `OutputFileName`) and their error enums. WHY: callers cannot bypass `NamingRule::parse` to build unvalidated `Segment`s, and lexer/grammar changes remain non-breaking.
- **IPC error boundary**: domain errors (`NamingRuleError` / `NameError`) cross to the frontend as a `String` via `e.to_string()` at the Tauri command layer. The exact message text is a shared contract pinned by tests on both sides (Rust command test and frontend test assert the same string). WHY: the Tauri command is a thin bridge with Rust as the single source of truth — no validation logic is duplicated in TypeScript. The classification error `UnsupportedSourceItem` likewise crosses as the byte-stable string `"unsupported item: <path>"`, contract-pinned by tests (domain `unsupported_source_item_display_matches_ipc_contract` + presentation `classify_path_other_file_is_err`). The store calls `preview_output_name` for the first name and per-row previews after `NamingRuleForm` debounces template edits.

### Infrastructure adapter invariants

- **`ZipArchiver` walks the full source file list before creating/opening the destination zip.** If the output zip lands inside the source directory, creating it first lets `WalkDir` encounter the partially-written archive and read it back into itself — a corrupt, order/timing-dependent result (a runtime path-skip via `canonicalize` is fail-open when canonicalization fails under load). Walking first, then writing, makes self-inclusion structurally impossible regardless of platform symlinks or filesystem timing.
- **`ZipArchiver` forces durability before returning.** `tokio::fs::File` writes on the blocking pool and its `Drop` does **not** wait for them, so a naive return can hand back an unflushed/locked archive — an order/timing-dependent CI flake. After `async_zip`'s `close()` writes the central directory, recover the file via `.into_inner()`, then `shutdown().await` + `sync_all().await` so the zip is complete and readable immediately. Before creating the file, `resolve_destination` applies `ConflictPolicy`: auto-rename chooses a free sibling, skip returns a successful no-op, and overwrite removes the existing file. `OpenOptions::create_new(true)` remains the concurrent-writer race guard after that resolution.
- **`ZipArchiver` cancellation drain symmetry (PR10).** The cancel path previously called a bare `drop(writer)` and then `remove_file`, which could let queued blocking writes race the delete and transiently leave a partial zip. PR10 eliminates this asymmetry: the cancel path now **drains the writer (`close` → recover the file via `.into_inner()` → `shutdown().await` + `sync_all().await`) before calling `remove_file`**, via a shared `drain_to_disk` helper that is also used by the success path. Both paths use the shared helper, but the SUCCESS path propagates drain errors (`?`) while the CANCEL path drains best-effort and proceeds to `remove_file` regardless — so the common cancel path is fully drained, while a rare `close()` IO error on the cancel path leaves the file dropped without an explicit drain (an accepted, platform-dependent limitation, not an absolute guarantee). Mid-extraction unrar cancellation remains out of scope; temp cleanup on cancel is still the `TempWorkspace` RAII `Drop` guarantee.
- **`UnrarExtractor` runs the synchronous `unrar` C API on `tokio::task::spawn_blocking`, and owns the `TempWorkspace` guard inside the blocking closure.** Three consequences follow from that choice:
  - The `unrar` crate (bundled UnRAR C++) is synchronous and CPU/IO-bound, so it must not run on the async runtime; `spawn_blocking` keeps the reactor free.
  - `TempWorkspace` is created and held *inside* the closure and only moved out on `Ok`; on any error or a panic in the blocking thread it drops there during unwind, so the temp dir is reclaimed on every exit path (no orphaned temp dirs).
  - The join result is `Result<Result<TempWorkspace, ExtractError>, JoinError>`; the `??` maps a `JoinError` (panicked blocking task) to `ExtractError::Backend("extraction task panicked: …")` and then propagates the inner `ExtractError`, so a panic surfaces as a normal per-task failure rather than escaping. Every fallible `unrar` call (`open_for_processing` / `read_header` / `extract_with_base` / `skip`) is `?`-mapped to `ExtractError::Backend` — no error kind is swallowed.
  - The extraction loop walks the type-state cursor: file headers are extracted under the temp dir base (preserving relative paths) and directory headers are skipped — the UnRAR core recreates parent dirs during file extraction, so skipping directory headers loses no nested files.

## Execution engine (application)

- **Mode/policy dispatch:** `RunArchiveJob` snapshots each task's domain-computed destination and hands it to the injected `OutputStrategy::produce` together with the job's `ConflictPolicy` — the engine itself no longer branches on `OutputMode`. The mode is chosen once at `commands.rs::run_job_inner`, which monomorphises the engine over `ZipOutput` (prepared tree → `Archiver::compress`) or `FolderOutput` (extracted tree → `Placer::place`). WHY: one planned job carries the collision choice through every worker without presentation-side recomputation, and a new output mode adds a strategy instead of an engine branch; see [the domain model](../.claude/domain-model.md) for the authoritative invariants.
- **`RunArchiveJob` (PR-5a, implemented):** bounded N-way parallelism — `Semaphore(N)` + `tokio::spawn` workers (default `N = available_parallelism`). Workers send immutable messages over an internal mpsc channel to a **single aggregator** that runs on the `execute` task and **owns the `ArchiveJob`** (status) plus the per-task progress projection: single writer / single source of truth → no shared lock. (This supersedes the earlier "shared aggregator" design; the concurrency nucleus is loom-verified in PR-5b.)
- **`ProgressSink` is the only public outbound port.** Workers report cumulative bytes through a `CompressContext` that carries the `TaskId` and a `pub(crate) TaskProgressReport`, so the engine's mpsc channel never leaks onto the public `Archiver` port. The aggregator emits `JobProgress { overall_eta, per_task: Vec<TaskProgressEntry { id, progress, eta }>, elapsed }` — `overall` is a derived method (`fn overall(&self) -> TaskProgress`), not a stored field.
- **Error isolation + completeness:** one task failing never stops the others; outcomes are tallied into `JobSummary { succeeded: Vec<(TaskId, PathBuf)>, skipped: Vec<(TaskId, SkipReason)>, cancelled: Vec<TaskId>, failed: Vec<(TaskId, String)> }`. The failure reason is the full `ArchiveError::to_string()` (Display), not the raw backend message. `into_summary` reconciles any task left non-terminal (e.g. a panicked worker) into `failed`, so `succeeded + skipped + cancelled + failed` always equals the task count. **The summary is state-derived, not message-derived:** it iterates `job.outcomes()`, which classifies each task's *final* `TaskStatus` (disjoint + total — every task classified exactly once), which is precisely what makes the engine's `let _ = tx.send(…)` drops safe: a lost or out-of-order worker message can never drop a task from the tally. Latent constraint: if the summary were ever recomputed from the message *stream* instead of job state, those ignored sends would become lost-terminal-event bugs.
- **Rar support (PR8, implemented):** `FormatRegistry` resolves each `SourceItem` before compression — `Folder` → compress directly; `RarFile` → `UnrarExtractor::extract` (via `spawn_blocking` over the `unrar` crate) into a `TempWorkspace` RAII guard, then compress the temp dir. The guard's `Drop` guarantees temp cleanup even on error. `run_one` includes a not-started cancellation checkpoint before extraction; mid-extraction interruption is out of scope. The cancellation token is **not** polled inside `spawn_blocking`, so a token fired during extraction is not observed until extraction finishes (whether it completes normally or returns an error); the task then proceeds through the normal compress path, where the per-zip-entry checkpoint can still observe the token. Password-protected, multi-volume, and encrypted rar archives also fail their own task and are out of scope for this release.

**Zip input support (feature/zip_dandd, implemented):** `.zip` files are now accepted as inputs alongside `.rar` and `Folder`. In Re-archive mode the pipeline is unchanged — any archive input is extract → rename → recompress to a standard Deflate zip; output is always a normalized zip regardless of input format.

- **`ArchiveExtractor` (router) behind the `Extractor` port.** Production DI wires `ArchiveExtractor` (not `UnrarExtractor`) at `commands.rs::run_job_inner`. `ArchiveExtractor { rar: UnrarExtractor, zip: ZipExtractor }` dispatches by file extension (ASCII-case-insensitive): `.rar` → `UnrarExtractor`, `.zip` → `ZipExtractor`, else → `ExtractError::Backend("unsupported archive: …")` as a defensive fallback (`classify` already gates inputs at the IPC boundary, so this path is hit only if a caller bypasses classification). The generic engine `RunArchiveJob<O, E>` and `FormatRegistry<E>` do not change when an input format is added — only the injected `E` changes. This is the pattern for adding archive formats without touching the application layer.
- **`ZipExtractor`** (`crates/core/src/infrastructure/zip_extractor.rs`) implements the `Extractor` port using the `async_zip` crate (consistent with `ZipArchiver`). The async_zip read API, CRC `read_to_end_checked` rule, and zip-slip guard internals are documented in `.claude/conventions.md`.
- **`SourceItem::ZipFile` domain variant.** The `SourceItem` enum gained a `ZipFile` variant; `classify` maps a non-directory path with a `.zip` extension to `ZipFile`. See `.claude/domain-model.md` for the `SourceItem`/`classify` domain invariants.
- **Presentation layer.** `SourceKind::Zip` was added to the wire enum in `dto.rs`; `draft_item_from_source` maps `SourceItem::ZipFile` to `SourceKind::Zip`. After any such DTO change, regenerate ts-rs bindings and reformat (see development.md).

**Adding a new input format (harness — extension checklist).** Because an enum-variant addition cascades, adding a format (e.g. 7z) requires, in lockstep:

1. `SourceItem::<Fmt>File` variant + `classify` arm in `domain` — produces compile errors at every exhaustive `SourceItem` match (good).
2. A new `<Fmt>Extractor` implementing the `Extractor` port in `infrastructure`, plus a router arm in `ArchiveExtractor`. **NOTE:** the router's extension strings are NOT compiler-checked against `classify` — they can silently diverge. A `TODO` comment in `archive_extractor.rs` marks this. Both places must be updated by hand.
3. `FormatRegistry::prepare` match + `run_archive_job` `needs_extract` (`matches!` is non-exhaustive — easy to miss; no compile error on the added variant).
4. Presentation: `SourceKind::<Fmt>` in `dto.rs` + arm in `draft_item_from_source`.
5. Regenerate ts-rs bindings (`cargo test export_typescript_bindings --manifest-path src-tauri/Cargo.toml`) and run `pnpm format` (see development.md).
6. Frontend updates include the picker filter in `dialog.ts`, the accepted formats in `EmptyQueue` and the source kind shown by `ListRow`.

The `SourceItem` variant addition drives compile errors at the exhaustive matches (safe), but `matches!` macro sites and the router extension strings fail silently — treat steps 3 and 2 as the highest-risk omissions.

**Adding a new output mode (harness — extension checklist).**

1. Add the domain `OutputMode` variant and its output-name/destination planning rules.
2. Add one infrastructure strategy implementing `OutputStrategy`, composed from focused adapters as needed.
3. Add one monomorphised strategy-selection arm in `commands.rs::run_job_inner`; `RunArchiveJob` stays unchanged.
4. Mirror the mode at the presentation/IPC and frontend boundaries, then regenerate the ts-rs bindings.
5. Add strategy contract tests and run the existing engine and end-to-end suites unchanged.

- **PR-5b (implemented):** cancellation via `CancellationToken` threaded through `CompressContext` — not-started checkpoint (cancel before compress → task ends `Cancelled`, archiver never called) + per-zip-entry checkpoint in `ZipArchiver::compress` (drains the writer via `drain_to_disk`, best-effort-deletes the partial `dest_zip`, returns `ArchiveError::Cancelled`); `JobSummary.cancelled` tallies cancelled tasks. A loom verification suite (`application/loom_nucleus.rs`, gated `#[cfg(loom)]`) drives the real `Aggregator`/`WorkerMsg`/`ArchiveJob` under loom primitives: three concurrent loom-thread workers send terminal/progress messages over a loom mpsc channel into the single-writer aggregator. Under every loom interleaving it verifies that no message is lost and the summary partitions every task into exactly one of succeeded/cancelled/failed — this checks the **concurrency model** (single-writer aggregation), NOT the tokio runtime, and NOT `CancellationToken` propagation (that signal path is covered by the regular tokio cancel-path tests). Note: loom 0.7 models message count, not sender-drop/channel closure, so the production worker→channel-close→drain ordering is covered by the regular tokio tests, not loom.
- **`EtaEstimator` + `EtaTracker` (PR9, implemented):** a pure `EtaEstimator` (sliding `ETA_WINDOW` time-window moving average, `eta = remaining / throughput`) lives in `application` with no IO or async, using only `domain` types and `std`; an `EtaTracker` annotates each snapshot's `overall_eta` and per-task `eta` inside the engine loop. `Aggregator` stays a pure byte projection — ETA math is a separate, composable concern.

## Frontend layers

Dependencies flow from `components` and `hooks` → `store` → `lib`. Components and hooks can also call `lib` directly.

- Keep decision rules in pure functions in `src/lib/`. For example, `canvasPhase` selects the view, `canvasToolbar` selects the actions, `rowRunState` classifies byte progress and `fitColumnWidths` allocates space. `src/lib/conflict-policy.ts` defines when Overwrite requires confirmation and supplies mode-specific selector labels and dialog text. These functions have no React, zustand or DOM dependencies.
- `src/store/jobStore.ts` holds state and mutations. `job-actions.ts` coordinates native pickers, opening directories and reporting errors.
- Components and hooks render the models, measure elements and handle input and subscriptions. `src/hooks/useRadioGroup.ts` handles selection and arrow-key navigation for the `OutputModeToggle` and `ConflictPolicySelect` radiogroups. Keep React, zustand and DOM access out of the decision functions.

The Tauri adapters in `lib` are `archive.ts` for job commands and events, `dialog.ts` for pickers and `reveal.ts` for opening paths and copying text. Two other modules call Tauri directly. `lib/output-dir-default.ts` calls `downloadDir()` and `hooks/useFileDrop.ts` subscribes to webview drag events. Browser access in `lib` includes `localStorage` in `output-dir-default.ts` and `rail-width.ts`, and `navigator.userAgent` in `platform.ts`.

## Presentation layer — design-system foundation

The frontend uses role tokens in `src/App.css`. Tailwind v4 utilities (`bg-surface-canvas`, `text-ink-muted`, `border-line-subtle`, etc.) are exposed via `@theme inline { --color-*: var(--*) }`.

**Dark mode** is class-driven. `.dark` on `<html>` overrides the role tokens. `@custom-variant dark (&:is(.dark *))` replaces Tailwind v4's default media-query dark variant. `ThemeProvider` (`src/components/theme-provider.tsx`) toggles the class to follow the OS via a `matchMedia change` listener.

The **functional status tier** — `--status-{success,warning,danger}-foreground` — maps outcome states to colour in both themes. Keep status distinct from source-item type.

**Single mapping point — `statusVisual()` (`src/lib/status.ts`):** this is the ONE place that wires a **domain/summary outcome → user-facing label, icon and tone**. `src/components/status-tone.ts` maps tones to status foreground tokens. No other file should derive a label or colour from a `TaskStatus` or `JobSummaryDto` field directly.

**`Ledger` renders `JobSummaryDto.results`.** It reads source paths and item kinds from `draft.items` and output sizes from the last progress snapshot when available. `CanvasToolbar` counts outcomes with `tallyOutcomes`. Failure reasons are the verbatim strings passed in the DTO. The client never reclassifies outcomes.

**Vocabulary unification (PR10):** the task-lifecycle terminal `TaskStatus::Completed` is tallied at the job-summary level as `succeeded` and shown in the UI as **"Succeeded"**; "Success" is no longer used anywhere. The four summary buckets `succeeded`, `skipped`, `cancelled` and `failed` appear as **Succeeded / No change / Cancelled / Failed**.

**shadcn/ui (new-york)** primitives live in `src/components/ui/`. They use the app’s role tokens; the `cn` helper (`clsx` + `tailwind-merge`) is used throughout, so later utility classes win conflicts (e.g. a caller’s `rounded-md` overrides the default button’s `rounded-full`). The `@/` path alias resolves to `src/` (tsconfig `paths` + vite `resolve.alias`).

For domain model details and invariants, see L3 [`/.claude/domain-model.md`](../.claude/domain-model.md).

## Presentation layer — wiring the engine to the UI (PR6)

The modules in `src-tauri/src/presentation/` form the adapter between the application engine and the Tauri frontend.

### Backend-held session state (single source of truth = Rust)

`JobDraft` (in `state.rs`) accumulates the user's pending job configuration inside `AppState`, which is registered with `tauri::Builder::manage`. Nine mutation commands (`add_items` / `reorder` / `remove_item` / `set_naming_rule` / `set_start_number` / `set_output_dir` / `set_output_mode` / `set_conflict_policy` / `clear_items`) each mutate the draft and return a `DraftSnapshot`; with `preview_output_name`, `run_job`, and `cancel_job`, the real `invoke_handler!` registration in `src-tauri/src/lib.rs` contains 12 commands. (`clear_items` removes all queued items while preserving the naming template, start number, and output settings.) `run_job` calls `JobDraft::build`, which dispatches through the mode-specific domain planning path, then hands the planned job to the engine. WHY: the complete command surface keeps Rust as the single source of truth, including every output-setting mutation.

`JobDraft::start_number` defaults to `1`; `JobDraft::set_start_number` accepts any `u32`, and the snapshot returns it to the frontend. When `jobStore.clearResults` clears a completed batch, it advances the value by the result count with `nextStartAfterBatch` (clamped to `u32::MAX`), calls `set_start_number`, then clears the items. WHY: the next Zip batch continues numbering without the frontend diverging from backend-held session state.

### Single-active-job invariant

`RunState` (in `state.rs`) holds at most one `CancellationToken`. Its public API is intentionally narrow: `try_start` claims the slot and rejects a second concurrent job with the IPC-contract message `"a job is already running"`; `request_cancel` signals the token; `finish` is the sole way to clear the slot. The slot is freed on every exit path (normal completion, error, or drop) because `run_job` calls `finish` in a deferred cleanup path — the invariant is owned by the type, not by the caller.

### Progress event transport

Progress snapshots flow from the application engine to the frontend via Tauri global events on the channel `archive://progress` (constant `PROGRESS_EVENT` in `dto.rs`). The `run_job` command's awaited return value — a `JobSummaryDto` — IS the completion signal; there is no separate "done" event. Missed progress ticks (e.g. a failed `app.emit`) are silently discarded: a dropped tick must never abort a running job.

### DTO boundary preserves layer purity

Wire-contract types (`ProgressEvent`, `ProgressCounts`, `TaskProgressDto`, `DraftSnapshot`, `JobSummaryDto`, etc.) are authored exclusively in `dto.rs` (presentation). `domain` and `application` carry no `serde` or `ts-rs` derives. Application types (`JobProgress` / `JobSummary`) are mapped to DTOs via `From<&JobProgress> for ProgressEvent` and `job_summary_dto` in `dto_map.rs` inside presentation. The latter combines the four outcome buckets with task metadata to build `JobSummaryDto.results` in job order. WHY: this is a concrete realization of the `presentation → application → domain` dependency rule — the wire shape can evolve without touching the core model, and the core stays independently testable.

### Testability seam at the IPC boundary

`ProgressEmitter` (in `events.rs`) is a `trait` over `emit_progress`. Production code uses `TauriEmitter` (wrapping `AppHandle`); integration tests use a `RecordingEmitter` double. The engine entry point is extracted into `run_job_inner(emitter: &dyn ProgressEmitter, …)` in `commands.rs`, which can be called in tests without a live Tauri application. The classification RULE (directory → `Folder`, `.rar` extension → `RarFile`, `.zip` extension → `ZipFile`) lives in the domain as `SourceItem::classify`; only the filesystem probe (`path.is_dir()`) stays in `commands.rs` (presentation) because it is IO, and the probed `is_dir` is injected into `classify` so the domain stays pure. An unsupported path yields `UnsupportedSourceItem` (an error).

## Frontend — typed client and store-as-mirror (PR7)

The React layer keeps Rust as the single source of truth, so it owns no job logic of its own.

### Single typed Tauri client (`src/lib/archive.ts`)

The whole IPC surface lives in **one** module of thin `invoke` / `listen` wrappers — `addItems` / `reorder` / `removeItem` / `setNamingRule` / `setStartNumber` / `setOutputDir` / `setOutputMode` / `setConflictPolicy` / `clearItems` / `previewOutputName` / `runJob` / `cancelJob` / `subscribeProgress`, plus the `PROGRESS_EVENT = "archive://progress"` constant (mirroring `dto.rs`). New Tauri commands/events are added here, not scattered across components. (An earlier plan proposed separate `commands.ts` / `events.ts`; the implemented reality is the single `archive.ts`.)

### Store is a thin mirror of the backend (`src/store/jobStore.ts`)

A zustand store holds the UI state. Each mutating action calls the corresponding command and **replaces `draft` with the returned `DraftSnapshot`** — there are **no optimistic updates and no client-side recomputation** of planned output names or sequence numbers. Output names come from the backend `preview_output_name`; each preview sequence is `draft.startNumber + i`. Progress is wired once on mount in `App` via `subscribeProgress` (the latest snapshot is applied at most once per animation frame) and unlistened on unmount (the async unlisten is guarded against unmount-before-resolve).

### Positional alignment is the row→task contract

When populated, `previewNames` and `taskIdByIndex` are parallel arrays index-aligned with `draft.items`, and `progress.perTask` / `summary.results` are in job order — so a row maps to its `TaskId` purely by position. Because `TaskId` is a stable identity assigned at plan time while row position changes under reorder (see [domain-model.md](../.claude/domain-model.md) "TaskId vs SequenceNumber"), the store **clears `summary` / `progress` / `taskIdByIndex` on structural draft edits** (`draftEdit` on add, reorder or removal); otherwise a post-run reorder would mislabel the status column. Async preview recomputation uses a module-level generation counter and discards stale results, so a slower batch can never overwrite a newer one.

### Frontend information architecture

`AppShell` places `LeftRail` beside the `RightCanvas` panel. `PaneSeparator` and `usePaneResize` handle resizing and saving the rail width. The settings rail and the canvas work area scroll independently.

- `LeftRail` contains only output settings and their preview. `ResultPreview` shows the destination and the first proposed name. Re-archive exposes the template and start number. Both modes show the collision policy selector. The draft retains that policy across mode switches and both output strategies use it.
- `CanvasToolbar` owns batch-wide actions and global shortcuts. Empty and queued views offer Add and Run. A populated queue also offers Clear. During a run the bar shows overall progress, ETA and Cancel. Results show counts from `tallyOutcomes(summary.results)`, New batch and, when a destination is set, Open folder.
- `RightCanvas` keeps the toolbar and `ErrorBanner` above the scrolling content. `EmptyQueue` offers another `AddMenu` trigger. `TaskList` displays queued and running tasks. `Ledger` groups results by outcome, preserving job order within each group. After New batch, `LastBatchChip` can reopen the previous destination or restore the results view.
- The shared row components live in `src/components/list/`. Both lists use `ListRow` to render CSS grid rows without column headers. `useListColumns` measures output and status content. Dragging a `ListBoundaries` handle pins the preferred width of the column to its right. Double-clicking remeasures and unpins it when a measurement is available. The source column takes the remaining space.

**Single drag-drop subscription:** `useFileDrop()` owns the one `getCurrentWebview().onDragDropEvent` subscription, mounted exactly once in `App`. It returns `{ isDragging }` which drives the presentational `DropOverlay`. Drag-and-drop is the single affordance that accepts BOTH files and folders.

### Progress bars and ETA display (PR9)

Each `ProgressEvent` emitted on `archive://progress` carries two nullable fields: `overallEtaMs` (overall job ETA in milliseconds) and per-task `etaMs` (inside each entry of the `perTask` array). The frontend renders a shadcn `Progress` bar for the overall job in `CanvasToolbar`. `RunningStatus` shows a `formatEta` string and puts byte counts in the cell’s `title` tooltip for active rows, adding a progress bar when space permits. Only `ZipArchiver` reports byte progress, so Unarchive runs have none. Processing all bytes does not establish success. All ETA arithmetic — the sliding `ETA_WINDOW` moving-average — is owned entirely by Rust (`EtaEstimator` / `EtaTracker`); the TypeScript layer only formats milliseconds into a human-readable string and has no ETA logic of its own. Rust is the single source of truth for ETA.

### Result preview and smart default directory

`ResultPreview` shows the chosen path or a `Required` empty state. The readiness hint sits next to Run in `CanvasToolbar` and shares the same `Readiness` value (`src/lib/readiness.ts`) that drives Run's `aria-disabled` reason.

A **smart default output directory** is applied on mount by `App.tsx`: `src/lib/output-dir-default.ts` resolves the persisted last choice from `localStorage` (key `simple-archiver-output-dir`, validated via the `isValidOutputDir` type guard) and falls back to the OS Downloads folder via the Tauri path API (`downloadDir()`); both reads are non-throwing. After awaiting the default, `App` checks that the destination is still unset. Persistence is **best-effort** — `jobStore.setOutputDir` commits the backend result first, then persists in a separate try/catch (see conventions.md "best-effort side-effect isolation"). This is presentation/lib-layer TypeScript using the Tauri path API + `localStorage`; the Rust backend and the single-source-of-truth draft are unchanged — the backend still owns job state, the smart default only seeds the picker.
