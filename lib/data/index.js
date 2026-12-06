// Data backend facade.
//
// The application talks to a single set of data functions (docs/specs/03-prisma-data-layer.md):
//   findOffers, findMember, findLocations, findProductDetails, findProductImages
//
// Two interchangeable backends implement that contract:
//   - mock   : JSON sample data (lib/data/mockData.js + mock-data/*.json) — the default,
//              the app runs with no database at all.
//   - prisma : PostgreSQL database via the Prisma ORM (lib/data/prismaData.js;
//              schema.prisma + DATABASE_URL, seed with `npm run db:seed`).
//
// Select the backend with the DATA_SOURCE environment variable (mock | prisma).
// Both backends are imported so the facade can expose the chosen one; the Prisma backend
// only connects when it is actually queried.

import * as mockData from './mockData.js';
import * as prismaData from './prismaData.js';

export const activeBackendName = process.env.DATA_SOURCE === 'prisma' ? 'prisma' : 'mock';

const active = activeBackendName === 'prisma' ? prismaData : mockData;

export const findOffers = active.findOffers;
export const findMember = active.findMember;
export const findLocations = active.findLocations;
export const findProductDetails = active.findProductDetails;
export const findProductImages = active.findProductImages;

/** Expose close() only for the active backend when available. */
export const close = active.close ? (...args) => active.close(...args) : async () => {};
