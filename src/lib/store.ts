/**
 * In-memory store + seed data.
 *
 * A module-level store keeps the whole app runnable with zero external
 * services tonight. It exposes the same shapes the routes need, so swapping in
 * Supabase (see db/schema.sql) is a single-file change: replace the arrays with
 * queries and keep the function signatures identical.
 */

import type { Allocation, DemandRow, DonorOffer, NeedRequest, StockRow } from "./types";

/** Seed beneficiary requests across Karachi branches. */
const requests: NeedRequest[] = [
  {
    id: "req-001",
    rawText: "Orangi mein 6 logon ke liye ration chahiye, foran",
    needType: "ration",
    locality: "Orangi",
    urgency: 5,
    household: 6,
    contact: "03001234567",
    lang: "roman-ur",
    branch: "Orangi",
    createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
  },
  {
    id: "req-002",
    rawText: "North Nazimabad se ration ki zarurat hai, 4 afrad",
    needType: "ration",
    locality: "North Nazimabad",
    urgency: 3,
    household: 4,
    contact: "03001234567",
    lang: "roman-ur",
    branch: "North Nazimabad",
    createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  },
  {
    id: "req-003",
    rawText: "Gulshan mein khana chahiye 3 log",
    needType: "food",
    locality: "Gulshan",
    urgency: 3,
    household: 3,
    lang: "roman-ur",
    branch: "Gulshan",
    createdAt: new Date(Date.now() - 90 * 60_000).toISOString(),
  },
];

/** Seed donor offers. */
const offers: DonorOffer[] = [
  {
    id: "off-001",
    item: "biryani",
    servings: 40,
    locality: "DHA",
    readyAt: new Date(Date.now() - 60 * 60_000).toISOString(),
    donor: "Ayesha Catering",
  },
];

/** Seed branch inventory. */
const stock: StockRow[] = [
  { branch: "Gulshan", item: "ration", qty: 120 },
  { branch: "Orangi", item: "ration", qty: 10 },
  { branch: "North Nazimabad", item: "ration", qty: 25 },
  { branch: "Gulshan", item: "water", qty: 200 },
  { branch: "Orangi", item: "water", qty: 20 },
];

/** Seed branch demand. */
const demand: DemandRow[] = [
  { branch: "Gulshan", item: "ration", need: 40 },
  { branch: "Orangi", item: "ration", need: 90 },
  { branch: "North Nazimabad", item: "ration", need: 60 },
  { branch: "Gulshan", item: "water", need: 50 },
  { branch: "Orangi", item: "water", need: 120 },
];

/** Seed allocation for the fairness audit (deliberately skewed). */
const allocations: Allocation[] = [
  { locality: "Orangi", population: 900_000, allocated: 400 },
  { locality: "Gulshan", population: 600_000, allocated: 900 },
  { locality: "DHA", population: 100_000, allocated: 500 },
];

/** All stored requests, newest first when read via `listRequests`. */
export function listRequests(): NeedRequest[] {
  return [...requests];
}

/** Append a request and return the stored record. */
export function addRequest(req: NeedRequest): NeedRequest {
  requests.push(req);
  return req;
}

/** All donor offers. */
export function listOffers(): DonorOffer[] {
  return [...offers];
}

/** Append a donor offer. */
export function addOffer(offer: DonorOffer): DonorOffer {
  offers.push(offer);
  return offer;
}

/** Current branch inventory. */
export function listStock(): StockRow[] {
  return [...stock];
}

/** Current branch demand. */
export function listDemand(): DemandRow[] {
  return [...demand];
}

/** Current allocation lines. */
export function listAllocations(): Allocation[] {
  return [...allocations];
}

/** Small unique id helper (sufficient for an in-memory demo). */
export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
