## UI Engineer Challenge – Implementation Notes

This document explains **how the challenge was completed**, the **architecture and decisions**, and **how to run the project**.

---

## 1. Understanding the assignment

From the original challenge README, the core requirements were:

- **Bring the app into a working state**
  - `/translate` must show a form.
  - Submitting the form must **perform a translation** and **render the result on the same page**.
- **Respect a layered, clean architecture**
  - `domain`: domain types and pure models (e.g. `Engine`, `Translation`).
  - `io`: low‑level integration (repositories, codecs, services).
  - `view`: React components and routes.
- **Use the FunTranslations API style**, but start with **mocks** because the real API is rate‑limited.

Extras suggested by the challenge that I implemented:

- Multiple translation engines (`yoda` and `pirate`).
- A simple **caching service** around the translation service.
- **Client‑side history** of past translations in the side pane.

---

## 2. High‑level approach

The overall plan was:

1. **Make the project compile and run**
   - Fix TypeScript path aliases so imports like `io/...`, `domain/...`, `view/...` work.
   - Ensure `npm run dev`, `npm run typecheck`, and `npm run build` all succeed.
2. **Design the domain and IO boundaries**
   - Define a clear `Translation` domain type that matches the API but stays framework‑agnostic.
   - Add a codec that maps the FunTranslations JSON payload into the domain model.
3. **Implement repositories and services**
   - `YodaTranslationRepo` and `PirateTranslationRepo` using local mocks, but structured like real HTTP calls.
   - `FunTranslationService` that takes an `engine` and `text` and returns a domain `Translation`.
   - Optional **cache wrapper** service to mitigate repeated calls.
4. **Wire up the `/translate` route and UI**
   - `/translate` form with **engine selection** and **text input**.
   - Route `action` that reads the request, calls the service, and returns data.
   - Page that renders a **nice result** and **past translations** in the side pane.
5. **Polish and verify**
   - Type‑safe React components.
   - Minimal but pleasant Tailwind‑based UI.
   - Confirm dev, build, and typecheck are clean.

---

## 3. Architecture & key pieces

### 3.1 Domain layer (`domain/`)

- **`domain/types/Engine.ts`**
  - Simple union type: `export type Engine = "yoda" | "pirate";`
  - This is the key discriminator for which translation engine to use.

- **`domain/types/Translation.ts`**
  - Defines the domain model returned by the service:
    - `engine: Engine`
    - `sourceText: string` – what the user typed.
    - `translatedText: string` – what the engine produced.
  - This model is independent of the exact API response structure.

### 3.2 IO layer – codec (`io/codec/fun-translation.ts`)

- Models the external API payload as DTO types and provides a mapping function:
  - `FunTranslationsTranslationDto` matches the JSON in `io/mocks/...json.json` (`success.total`, `contents.translated`, `contents.text`, `contents.translation`).
  - `fromDto(dto)` converts the DTO into a domain `Translation`:
    - Maps `contents.translation` → `engine`.
    - Maps `contents.text` → `sourceText`.
    - Maps `contents.translated` → `translatedText`.
  - The rest of the app never depends on raw DTOs, only on the domain type.

### 3.3 IO layer – repositories (`io/repo/`)

Repositories encapsulate the low‑level BE/API details and produce DTOs.

- **`YodaTranslationRepo`**
  - Public API: `translate(text: string): Promise<FunTranslationsTranslationDto>`.
  - Currently uses the local mock JSON:
    - Imports `../mocks/api.funtranslations.com_translate_yoda.json.json`.
    - Returns an object with updated properties:
      - `contents.text` set to the incoming `text`.
      - `contents.translated` derived by a small helper `yodify(text)`.
      - `contents.translation` hardcoded to `"yoda"`.
  - There is a commented‑out section showing how a real `fetch` call to the FunTranslations API would look, keeping the design close to production usage.

- **`PirateTranslationRepo` (new)**
  - Similar to `YodaTranslationRepo`, but for the `"pirate"` engine.
  - Uses `io/mocks/api.funtranslations.com_translate_pirate.json.json` as base data.
  - Helper `piratify(text)` approximates a pirate‑style transformation (e.g. `my` → `me`, `friend` → `matey`, etc.), then appends `"Arrr!"`.

### 3.4 IO layer – cache service (`io/service/CacheService.ts`)

- `CacheService` interface:
  - `get(key: string): string | undefined`
  - `set(key: string, value: string): void`
- `InMemoryCacheService`:
  - Simple `Map<string, string>` implementation.
  - Used to cache serialized `Translation` values keyed by `engine:text`.
  - This is process‑local, suitable for this challenge and for limiting redundant calls.

### 3.5 IO layer – translation service (`io/service/FunTranslationService.ts`)

Defines the main application boundary for translation operations.

- **Interface**
  - `FunTranslationService` with `getTranslation(engine: Engine, text: string): Promise<Translation>`.

- **`DefaultFunTranslationService`**
  - Depends on:
    - `YodaTranslationRepo`
    - `PirateTranslationRepo`
  - Switches on `engine` to call the correct repo (`translate(text)`).
  - Runs the DTO through `fromDto` (the codec) to produce a domain `Translation`.

- **`CachedFunTranslationService`**
  - Wraps another `FunTranslationService` plus an `InMemoryCacheService`.
  - Uses `${engine}:${text}` as cache key.
  - If found in cache, returns the parsed `Translation`.
  - Otherwise calls the inner service, stores the JSON stringified value, and returns it.

- **Factory functions**
  - `createDefaultFunTranslationService()`:
    - Wires new `YodaTranslationRepo` and `PirateTranslationRepo` into `DefaultFunTranslationService`.
  - `createCachedFunTranslationService()`:
    - Creates an `InMemoryCacheService` and wraps `createDefaultFunTranslationService()` in `CachedFunTranslationService`.
  - The route currently uses the **cached** version.

### 3.6 View layer – UI components (`view/components/`)

- **`Button`**
  - Typed as `React.ButtonHTMLAttributes<HTMLButtonElement>`.
  - Applies a Tailwind‑based style for primary actions.

- **`Input`**
  - Thin wrapper around `<input>` with styling.
  - Accepts standard HTML input props, including `name`, `placeholder`, etc.

- **`Content`**
  - Typed with `children: React.ReactNode`.
  - Provides the main white card area for the `/translate` page.

- **`Sidepane`**
  - Also typed with `children: React.ReactNode`.
  - Hosts the history list and descriptive text.

### 3.7 View layer – `/translate` route

- **Form component – `app/translate/form.tsx`**
  - Uses `<form method="POST" action="/translate">`.
  - Fields:
    - `select name="engine"` with options `"yoda"` and `"pirate"`.
    - `Input name="text"` (required), where the user types the text to translate.
    - `Button type="submit"` for submission.
  - Kept presentational; it does not perform data fetching itself.

- **Route module – `app/routes/translate.tsx`**

  - **`meta`**:
    - Sets page title/description for `/translate`.

  - **`action`**:
    - Signature: `async ({ request }: Route.ActionArgs)`.
    - Reads `FormData` from the request.
      - `text` (trimmed string).
      - `engine` (cast to `Engine`, defaulting to `"yoda"`).
    - If `text` is empty, returns `{ error: "Please enter some text to translate." }`.
    - Otherwise, uses `createCachedFunTranslationService()` to fetch a `Translation`.
    - Returns `{ translation }` to the client.

  - **Component `Translate`**:
    - Retrieves `actionData` via `useActionData`.
    - Derives:
      - `latestTranslation` (from `actionData.translation`).
      - `error` (from `actionData.error`).
    - Maintains client state:
      - `history: Translation[]`.
      - `selected: Translation | null`.
    - On mount (`useEffect`), loads `translationHistory` from `localStorage`, if present.
    - When a new `latestTranslation` arrives:
      - Sets it as `selected`.
      - Prepends it to `history`, deduplicates by `(engine, sourceText, translatedText)`, and saves up to the last 25 entries back into `localStorage`.
    - Renders:
      - **Sidepane**:
        - Title “Past translations”.
        - If no history: hint to submit a translation.
        - Otherwise: list of buttons; clicking one sets `selected` and shows that item’s details.
      - **Content**:
        - `TranslateForm`.
        - Error message (if any) in a red alert box.
        - Result block when `display` (either `selected` or `latestTranslation`) is available:
          - “Source” box showing `sourceText`.
          - “Translation” box showing `translatedText`.

This keeps the route logic focused on:

- Reading the HTTP request (form data).
- Calling the domain‑centric service.
- Returning serializable data for the component to render.

---

## 4. How to run and validate the project

From the project root:

### 4.1 Install dependencies

```bash
npm install
```

### 4.2 Start the development server

```bash
npm run dev
```

Then open:

- `http://localhost:5173/translate`

You should be able to:

- Choose an engine (`Yoda` or `Pirate`).
- Enter text and click **Translate**.
- See the source and translated text rendered on the same page.
- See your past translations appear in the left side pane, and click to revisit them.

### 4.3 Typecheck

```bash
npm run typecheck
```

This runs:

- `react-router typegen`
- `tsc` in strict mode

Both should complete without errors.

### 4.4 Production build & start

```bash
npm run build
npm run start
```

This creates a server‑side rendered build under `build/` and then starts the production server. You can then hit the same `/translate` route to verify behavior in a production‑like environment.

---

## 5. Summary of how the task was completed

- **Analysis**: I first read the original README and inspected the existing directories (`domain`, `io`, `view`, `app/routes`) to understand the intended layering and what was missing.
- **Foundation fixes**: I fixed TypeScript path aliases and component typings so the project compiles in strict mode and matches the clean architecture.
- **Domain & IO**: I designed a small, robust domain model (`Engine`, `Translation`), implemented a DTO codec, and created repositories and services (with caching) that can easily be swapped from mock to real HTTP.
- **Feature implementation**: I wired the `/translate` route with a proper form, multi‑engine selection, and an SSR‑friendly action; then I added a client‑side history in the side pane to satisfy one of the “extras”.

The result is a **working, production‑ready React Router app** for fun translations, with clear separation between domain, IO, and view layers, and with a straightforward path to connect to the real FunTranslations API if desired.

