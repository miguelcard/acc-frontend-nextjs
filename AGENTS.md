<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Accountability App — frontend (acc-frontend-nextjs)

Single source of truth for AI agents (Claude Code, Copilot and others). Edit this file, not a tool-specific copy. Keep it outside the Next.js-managed blocks above.

## What this is

A habit-accountability app. A Next.js 16 App Router web app, statically exported and wrapped in a native shell with Capacitor 9 (app id `com.avidhabits.app`). React 19, MUI 9, TanStack Query 5, Firebase Auth. **There is no frontend server**: no SSR, Server Actions or API routes. The backend is a separate repo (`accountability_project`, Django REST).

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` (Node version in `.nvmrc`) |
| Dev server | `npm run dev` (http://localhost:3000) |
| Lint | `npm run lint` (has existing warnings; add no errors) |
| Type check | `npx tsc --noEmit` |
| Tests (Jest) | `npm test`, or `npm test -- signup-invite` for one file |
| Production build | `npm run build` (static export to `out/`) |

Before calling a change done, run lint, type check and tests. CI also runs the build and an Android Gradle build.

The `cap:*` and `dev:emulator` / `dev:device` scripts sync the native projects and open Android Studio or Xcode. They need the developer's machine and emulator or device, so run them only when asked.

- `cap:android-emulator`: static build against `http://10.0.2.2:8000/api`
- `cap:android-device`, `dev:device`: use the dev machine's LAN IP `192.168.0.128` (also listed in `next.config.js` and `android/app/src/debug/res/xml/network_security_config.xml`)
- Android serves the app over `https://` and allows no cleartext traffic in release builds. Local `http://` backends work only through the scripts above (they set `CAP_LOCAL_BACKEND` or `CAP_LIVE_RELOAD` for `cap sync`), not through `cap:sync` / `cap:android`.
- Release signing reads the gitignored `android/keystore.properties`.

## Layout

```
app/          Routes only: thin pages that fetch with hooks and lay out components
  (landing)/  (auth)/  (authenticated-pages)/  (legal)/
components/
  shared/     Generic, domain-agnostic building blocks
  all-habits/ auth/ landing/ legal/ profile/ space/ spaces/ theme/
lib/
  authenticated-fetch.ts   HTTP transport: ID token, App Check header, one retry on 401, 9 s timeout
  fetch-queries.ts         Reads used by React Query
  fetch-mutations.ts       Writes, plus a few one-off lookups
  query-keys.ts            All cache keys
  query-cache-persister.ts Offline cache (@capacitor/preferences, no-op on web)
  types-and-constants.ts   Shared types and app-wide constants
  firebase.ts, firebase-app-check.ts, auth/   Firebase setup and auth context
  push-notifications.ts, username-validation.ts
  hooks/      queries.ts, mutations.ts, use*.ts
  utils/      Pure functions, no React
__tests__/    Jest tests
openspec/     Specs and change proposals
```

Dependencies point one way: `app` → `components` → `lib`. Don't import another feature domain's internals; move shared pieces to their own module.

## How it works

- **Providers** (`app/layout.tsx`): `CapacitorPluginsInit`, then `ThemeRegistry` → `OfflineBanner` + `AuthProvider` → `QueryProvider` → `Toaster` + pages.
- **Auth**: Firebase signs in anonymously on first load. A guest can upgrade to email/password (same UID), log in, reset the password, verify the email and delete the account.
- **Username gate**: authenticated pages sit behind `UsernameSetupGate`, which also asks people to accept the terms (raise `termsVersion` in `lib/legal-details.ts` to ask everyone again). The backend creates the user only when a username is chosen; until then most endpoints return 403 `USERNAME_REQUIRED`, which `authenticatedFetch` turns into an event the gate listens for.
- **Offline**: the query cache is persisted for 24 h on native. Show cached data when there is some; error screens are for when there is none. If the shape of cached data changes, bump `buster` in `components/shared/QueryProvider`.
- **Push**: Android only (`lib/push-notifications.ts`). iOS still needs an APNs key.
- **Deep links**: `/signup?invite=<token>` only (`lib/utils/deep-link.ts`, `useDeepLinkHandler`). Production domain, Apple Team ID and fingerprints are still placeholders; see the checklist in `README.md`.
- **App Check**: skipped on native for now.

## Conventions

**Data access**
- Use `authenticatedFetch` for API calls. The raw `fetch` calls that exist are exceptions, not a pattern to copy.
- Functions in `fetch-queries.ts` **throw** on failure, so React Query can handle retries and errors.
- Functions in `fetch-mutations.ts` mostly **return `{ error }`** and don't throw. Check `result?.error` after `mutateAsync`.

**React Query**
- Query hooks: `enabled: !authLoading && !!firebaseUser`.
- Mutation hooks: on success, invalidate **every** affected key from `queryKeys` (a checkmark affects the space, its checkmarks, recurrent habits and XP stats).
- New keys go in `lib/query-keys.ts`, never inline arrays. No Redux or Zustand.

**Capacitor**
- Guard plugin calls with `Capacitor.isNativePlatform()`.
- On dynamic routes read IDs with `usePathname()`, not `useParams()`: the static export returns the placeholder `_`.
- Use `useNetworkStatus()`, never `navigator.onLine` (unreliable in Android WebView).
- Keyboard uses `resize: None` + `adjustNothing`; dialogs move via CSS (`--keyboard-height`, `.keyboard-open`).
- Never hardcode `server.url` in `capacitor.config.ts`; it is driven by `CAP_LIVE_RELOAD` / `CAP_SERVER_URL`.

**Code style**
- Prettier: 4 spaces, single quotes, semicolons, width 140. Imports use `@/*`.
- Interactive components start with `'use client'`.
- Folders PascalCase (`CreateSpaceModal/`), files kebab-case (`create-space-modal.tsx`).
- Forms: Formik + Yup; multi-step forms use `components/shared/FormikStepper`.
- Styling: MUI `sx` and CSS modules. Primary `#84cec1`, secondary `#655dff` (`components/theme/theme.ts`).
- Icons: FontAwesome through `lib/fa-icons-mapper.ts`, and MUI icons.

**Tests**
- `__tests__/*.test.ts(x)` with `ts-jest`. The default environment is `node`; component tests need a `@jest-environment jsdom` docblock.

## Backend contract

`NEXT_PUBLIC_API` ends in `/api`; endpoints are under `/v1/`. Auth is a Firebase ID token as a Bearer header. When an endpoint's shape changes, change both repos.

## Before release

The legal pages still have `YOUR_` placeholders (`lib/legal-details.ts`). When release or publishing work comes up, remind the user and go through the pre-launch checklist in `README.md`.

## Secrets

Env vars are in `.env.local` (`NEXT_PUBLIC_API`, `NEXT_PUBLIC_FIREBASE_*`). Don't read, print or commit `.env*`, `google-services.json` or `GoogleService-Info.plist`.

## Spec-driven workflow (OpenSpec)

- `openspec/specs/<capability>/spec.md`: current behaviour.
- `openspec/changes/<name>/`: active change (proposal → design → tasks). `changes/archive/` holds finished ones.
- `openspec/deferred/`: ideas that were dropped or postponed. Not current behaviour.
- Implementing a change: follow `tasks.md`, read `design.md` for decisions and `specs/` for acceptance criteria.
- Claude Code uses `/opsx:explore|propose|apply|archive` (`.claude/`). Copilot uses `/opsx-*` (`.github/`). Both are generated by OpenSpec: refresh with `openspec update` rather than editing them.
- Some generated files mention `openspec-sync-specs` or `openspec-continue-change`, which are not installed. To sync specs, merge the change's delta specs into `openspec/specs/` by hand.

## Git

The default branch is `main`. Commit or push only when asked.
