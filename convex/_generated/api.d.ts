/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts from "../accounts.js";
import type * as admin from "../admin.js";
import type * as automation from "../automation.js";
import type * as board from "../board.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_cascade from "../lib/cascade.js";
import type * as lib_cloudinary from "../lib/cloudinary.js";
import type * as lib_config from "../lib/config.js";
import type * as lib_constants from "../lib/constants.js";
import type * as lib_listings from "../lib/listings.js";
import type * as lib_lists from "../lib/lists.js";
import type * as lib_loanViews from "../lib/loanViews.js";
import type * as lib_refusal from "../lib/refusal.js";
import type * as lib_runs from "../lib/runs.js";
import type * as lib_signing from "../lib/signing.js";
import type * as lib_time from "../lib/time.js";
import type * as lib_unique from "../lib/unique.js";
import type * as lib_validation from "../lib/validation.js";
import type * as listings from "../listings.js";
import type * as loans from "../loans.js";
import type * as photos from "../photos.js";
import type * as publicPage from "../publicPage.js";
import type * as requests from "../requests.js";
import type * as testing from "../testing.js";
import type * as time from "../time.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounts: typeof accounts;
  admin: typeof admin;
  automation: typeof automation;
  board: typeof board;
  crons: typeof crons;
  http: typeof http;
  "lib/access": typeof lib_access;
  "lib/cascade": typeof lib_cascade;
  "lib/cloudinary": typeof lib_cloudinary;
  "lib/config": typeof lib_config;
  "lib/constants": typeof lib_constants;
  "lib/listings": typeof lib_listings;
  "lib/lists": typeof lib_lists;
  "lib/loanViews": typeof lib_loanViews;
  "lib/refusal": typeof lib_refusal;
  "lib/runs": typeof lib_runs;
  "lib/signing": typeof lib_signing;
  "lib/time": typeof lib_time;
  "lib/unique": typeof lib_unique;
  "lib/validation": typeof lib_validation;
  listings: typeof listings;
  loans: typeof loans;
  photos: typeof photos;
  publicPage: typeof publicPage;
  requests: typeof requests;
  testing: typeof testing;
  time: typeof time;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
