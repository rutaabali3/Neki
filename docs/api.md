# HTTP API reference

All routes return JSON. `GET` endpoints expose current demo data; `POST` endpoints accept JSON request bodies. Unless noted, malformed or missing input returns an error response. These endpoints currently have no authentication or authorization and should not be exposed as operational services.

## `GET /api/intake`

Returns `{ "requests": NeedRequest[] }`.

## `POST /api/intake`

Accepts typed text or an audio payload. Audio is base64 encoded and interpreted by Gemini when configured.

```json
{
  "text": "Orangi mein 6 logon ke liye ration chahiye, foran",
  "branch": "Orangi"
}
```

Alternatively provide `audioBase64` and optional `audioMimeType` (defaults to `audio/ogg`), with optional `branch`. At least `text` or `audioBase64` is required. Returns `{ source, request, duplicates }`, where `source` is `gemini` or `offline`. Extracted fields include `needType`, `locality`, `urgency` (1–5), `household`, `lang` (`ur`, `roman-ur`, or `en`), and optional `contact`.

## `GET /api/dedupe`

Returns `{ "requests": NeedRequest[] }`.

## `POST /api/dedupe`

Finds similar requests using an existing ID or a request object.

```json
{ "id": "req-001", "threshold": 0.62 }
```

`threshold` is optional. The default is `0.62`. Returns the target request and ranked `duplicates`, including score and reasons. Returns 404 if the target cannot be found. Results are warnings for review, not rejection decisions.

## `GET /api/dispatch`

Returns `{ ambientTempC, offers }`. The current GET assessment uses 32°C.

## `POST /api/dispatch`

```json
{ "text": "40 biryani portions ready now near DHA", "ambientTempC": 32 }
```

`text` is required; `ambientTempC` defaults to 32. Returns extraction `source`, offer, effective safe hours, and a time-sensitive assessment. Offline parsing uses the submitted text when Gemini is unavailable. **Known limitation:** the current Gemini request does not include the submitted text, so online extraction cannot reliably extract this offer until that route is corrected.

## `GET /api/rebalance`

Returns current `stock`, `demand`, optimizer `result`, and `baselineShortfall`.

## `POST /api/rebalance`

```json
{
  "stock": [{ "branch": "Gulshan", "item": "ration", "qty": 120 }],
  "demand": [{ "branch": "Orangi", "item": "ration", "need": 90 }],
  "unitCost": 1
}
```

All fields are optional; omitted arrays use current demo data and `unitCost` defaults to 1. Returns the optimizer `result`, `baselineShortfall`, and a plain-language `narrative`. The metrics and transfer plan are deterministic; Gemini narration is optional.

## `GET /api/fairness`

Returns current `allocations` and a computed `report`.

## `POST /api/fairness`

```json
{
  "allocations": [
    { "locality": "Orangi", "population": 900000, "allocated": 400 },
    { "locality": "Gulshan", "population": 600000, "allocated": 900 }
  ],
  "toleranceRatio": 0.25
}
```

Both fields are optional. Returns allocations, deterministic fairness `report`, and a narrative. The default tolerance ratio is `0.25`.

## `POST /api/verify`

There is no GET handler. A claim is required; supply pre-extracted `evidence`, a photo, or neither (which yields conservative offline evidence).

```json
{
  "claim": { "item": "ration bags", "quantity": 10, "locality": "Orangi" },
  "evidence": {
    "itemMatched": true,
    "quantityRatio": 1,
    "locationMatched": true,
    "notes": "Example evidence"
  }
}
```

Evidence fields are `itemMatched` (boolean), `quantityRatio` (0–2), `locationMatched` (boolean), and optional `notes`. Instead of `evidence`, a caller may send `imageBase64` and optional `imageMimeType` (defaults to `image/jpeg`). Returns `source`, claim, validated evidence, and a deterministic `decision`. Verification is assistive; review uncertain or consequential cases manually.

## Shared types

The canonical TypeScript shapes are in `src/lib/types.ts`; extraction and evidence constraints are in `src/lib/schemas.ts`. Examples above are illustrative and not a substitute for validating untrusted client input. Some POST routes currently use TypeScript casts for request bodies rather than complete request-body schemas, so callers should not assume every malformed field receives a clean 4xx response.
