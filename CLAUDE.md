# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Angular 21 SPA (standalone components, Signals, zoneless) for a personal library: login/register, paginated book catalog with CRUD, and user profile. It is a frontend only; it talks to the Spring Boot backend [api-sistema-biblioteca](https://github.com/fernandogcabal/api-sistema-biblioteca), which must be running at `http://localhost:8080`.

## Commands

```bash
npm install
npm start                 # ng serve → http://localhost:4200 (development config)
npm run build             # production build → dist/ (budgets: 500kB warn / 1MB error initial, 4kB/8kB per component style)
npm run watch             # dev build in watch mode
npm test                  # ng test — Vitest via @angular/build:unit-test, jsdom environment
npx ng test --include src/app/features/auth/login/login.component.spec.ts   # single spec file
npx prettier --write .    # formatting (printWidth 100, single quotes, angular parser for .html)
```

There is no linter configured (no ESLint). Specs use Vitest globals (`describe`/`it`/`expect`), not Jasmine.

All spec files are compiled together, so one spec with a type error fails the whole run, even with `--include`. As of 2026-12-15 the suite is broken: `profile.spec.ts` imports a nonexistent `Profile` (the class is `ProfileComponent`), and `app.spec.ts` expects an `<h1>` that no longer exists. Fix these before relying on `ng test`.

## Architecture

- **Bootstrap**: [src/main.ts](src/main.ts) → [app.config.ts](src/app/app.config.ts). The app uses `provideZonelessChangeDetection()`, so there is no Zone.js and UI updates depend on signals. State that a template reads must be a `signal`; a plain field mutated in an async callback will not re-render.
- **Routing** ([app.routes.ts](src/app/app.routes.ts)): only two lazy-loaded routes, `/login` (public) and `/books` (protected by `authGuard`); everything else redirects to `/login`.
- **The `/books` page is the whole dashboard.** `BooksComponent` holds both the "libros" and "perfil" tabs (`currentTab` signal) and loads and updates the profile itself through `HttpClient` on `/api/users/me`. `features/profile/ProfileComponent` exists but is **not routed or used**; profile changes belong in `BooksComponent`.
- **Auth flow** (`core/`):
  - `AuthService` stores the JWT in `localStorage` under the key `token`. `isLoggedIn()` decodes the JWT payload client-side and checks `exp`; an invalid or expired token is removed as a side effect.
  - The functional `authInterceptor` (registered with `withInterceptors`) attaches `Authorization: Bearer` only when `isLoggedIn()` is true. On a 401 from a non-login request it logs out and navigates to `/login`, but only if the stored token is still the one that was sent, which avoids races with a fresh login.
  - The functional `authGuard` returns a `UrlTree` to `/login` when the user is not logged in.
- **API base URLs are hardcoded** in each service or component (`http://localhost:8080/api/books`, `/api/users`, `/api/users/me`). There are no `environments/` files.
- **Book list data flow** (`BooksComponent.ngOnInit`): `searchSubject` (debounced 300ms with `distinctUntilChanged`) resets to page 0 and pushes to `page$`, and `page$` goes through `switchMap` → `BookService.getBooks(page, size, title)` so stale requests are cancelled. Any reload must go through `page$.next(...)`, never a direct service subscribe. The backend returns a Spring `Page` (`content`, `totalPages`), and pages are 0-based.
- **Backend validation errors**: a 400 response with `error.messages` is put into the `validationErrors` signal and shown per field with `aria-invalid`/`aria-describedby`/`role="alert"`. Other errors fall back to `alert(error.message)`. Keep this a11y pattern on any new form fields.
- **Models**: `shared/models` (import from the `index.ts` barrel). `ReadingStatus` and `BookFormat` are string unions meant to mirror backend enums.

## Backend behaviour (verified against the running API)

The frontend code assumes some of these incorrectly; trust this list over the current types.

- **Error body shapes**: validation errors are `{ messages: Record<string, string[]>, error, status, timestamp }`, with an **array** of messages per field (the `validationErrors` signal is wrongly typed as `Record<string, string>`). Other errors are `{ error, message, status, timestamp }`.
- **A missing or invalid token gets 403, not 401.** Wrong login credentials get 401. The interceptor only reacts to 401, so a session that ends while the page is open is not redirected to `/login`.
- **JWT**: `sub` is the username, and the token lasts 24 hours. After a username change via `PUT /api/users/me`, the old token gets 404 on `/api/users/me` until the user logs in again.
- **Backend `ReadingStatus`** is `TO_READ | READING | COMPLETED | WISHLIST`. The TS type's `READ` is wrong and is rejected with a 400. The form options and badge CSS already use the backend values.
- **No ownership yet**: `POST /api/books` saves the book under the `userId` in the body, which the frontend hardcodes to `1`. `GET /api/books` returns every user's books, including the owner's `user` object with its email. Removing `userId` from the frontend must ship together with the backend change that takes the user from the JWT.
- CORS on the backend allows only `http://localhost:4200`.

## Conventions

- Inject dependencies with `inject()`, not constructor injection; components are standalone.
- Code comments and UI strings are in Spanish.
