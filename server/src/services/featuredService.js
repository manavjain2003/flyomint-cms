import { all } from '../utils/publicFilters.js';

/**
 * Items flagged as popular / featured come first. When nothing is flagged yet, the latest live items are
 * used instead, so a home page or footer section is never empty only because a checkbox was skipped.
 */
export async function flaggedOrLatest(Model, live, flag, { limit, populate, sort = { createdAt: -1 } } = {}) {
  const run = (filter) => {
    let query = Model.find(filter).sort(sort);
    if (limit) query = query.limit(Number(limit));
    return populate ? query.populate(populate) : query;
  };
  const flagged = await run(all(live, flag));
  return flagged.length > 0 ? flagged : run(live);
}
