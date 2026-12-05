import { PUBLIC_PATHS } from '../constants/paths.js';
import { City } from '../models/City.js';
import { Route } from '../models/Route.js';
import { ApiError } from '../utils/ApiError.js';
import { all, livePublishable } from '../utils/publicFilters.js';
import { slugify } from '../utils/slugify.js';
import { resolveRouteFare } from './fareService.js';

export const ROUTE_POPULATE = [
  { path: 'fromCity', select: 'name code country' },
  { path: 'toCity', select: 'name code country image' },
];

/**
 * Creates the default content of a route page, so a route is live as soon as two cities are chosen.
 * The admin can edit every generated value afterwards.
 */
export async function applyRouteDefaults(data, { isNew }) {
  if (!isNew && (!data.fromCity || !data.toCity)) return;

  const [from, to] = await Promise.all([City.findById(data.fromCity), City.findById(data.toCity)]);
  if (!from || !to) throw new ApiError(400, 'Please select valid From and To cities');
  if (from.id === to.id) throw new ApiError(400, 'From and To city cannot be same');

  data.name ||= `${from.name} to ${to.name} Flights`;
  data.heading ||= `${from.name} to ${to.name} Flights`;
  data.slug ||= slugify(data.name);
  data.description ||=
    `<p>Book ${from.name} (${from.code}) to ${to.name} (${to.code}) flights at the best fares. ` +
    'Compare airlines, check timings and book in minutes.</p>';
}

/** Everything a deal card needs: its route (with cities), the "from" city and the airline. */
export const DEAL_POPULATE = [
  { path: 'route', populate: ROUTE_POPULATE },
  { path: 'fromCity', select: 'name code type' },
  { path: 'airline', select: 'name slug code logo' },
];

/** Card picture: the route's banner image, otherwise the destination city's image. */
const routeImage = (route) => [route.bannerImage, route.toCity?.image].find((image) => image?.url) ?? null;

export function toRouteCard(route, fare = route?.manualFare ?? null) {
  if (!route) return null;
  return {
    id: route.id ?? String(route._id ?? ''),
    name: route.name ?? '',
    slug: route.slug ?? '',
    type: route.type ?? 'domestic',
    path: PUBLIC_PATHS.routes(route),
    image: routeImage(route),
    from: { name: route.fromCity?.name, code: route.fromCity?.code },
    to: { name: route.toCity?.name, code: route.toCity?.code },
    fare,
  };
}

export const toRouteCards = (routes = []) =>
  Promise.all((routes ?? []).filter(Boolean).map(async (route) => toRouteCard(route, await resolveRouteFare(route))))
    .then((cards) => cards.filter(Boolean));

export async function toDealCard(deal) {
  const route = deal.route ?? null;
  const routeFare = route ? await resolveRouteFare(route) : null;
  const airline = deal.airline ? { name: deal.airline.name, slug: deal.airline.slug, code: deal.airline.code } : null;
  const fromCity = deal.fromCity ? { name: deal.fromCity.name, code: deal.fromCity.code } : null;
  return {
    id: deal.id,
    section: deal.section,
    title: deal.title,
    // Own link first, then the route page, then the airline page (airline wise deals).
    link: deal.link || (route ? PUBLIC_PATHS.routes(route) : deal.airline?.slug ? PUBLIC_PATHS.airlines(deal.airline) : ''),
    fare: deal.fareMode === 'auto' ? routeFare ?? deal.manualFare ?? null : deal.manualFare ?? routeFare,
    route: route ? toRouteCard(route, routeFare) : null,
    fromCity,
    airline,
  };
}

/** Reverse route, routes to the same destination, and featured routes from the same city. */
export async function getRelatedRoutes(route) {
  const live = (extra) => all(livePublishable(), { _id: { $ne: route.id }, type: route.type }, extra);
  const query = (filter) => Route.find(filter).limit(6).populate(ROUTE_POPULATE);

  const [reverse, sameDestination, sameOrigin] = await Promise.all([
    query(live({ fromCity: route.toCity?.id, toCity: route.fromCity?.id })),
    query(live({ toCity: route.toCity?.id })),
    query(live({ fromCity: route.fromCity?.id, isFeatured: true })),
  ]);

  return {
    relatedRoutes: await toRouteCards(reverse),
    nearbyRoutes: await toRouteCards(sameDestination),
    popularFromCity: await toRouteCards(sameOrigin),
  };
}
