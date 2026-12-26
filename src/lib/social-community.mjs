const dayMs = 86_400_000;
const keysAre = (value, names) => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === names.length &&
  names.every(key => Object.hasOwn(value, key));
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const parseDay = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('Expected ISO calendar date (YYYY-MM-DD)');
  }
  const time = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    throw new Error('Invalid calendar date');
  }
  return time;
};

/** Accept only publishable aggregates. Reject unknown keys, partial snapshots and invalid windows. */
export function validateCommunitySnapshot(snapshot) {
  if (!keysAre(snapshot, ['followers', 'posts90d']) ||
      !keysAre(snapshot.followers, ['count', 'observedOn']) ||
      !keysAre(snapshot.posts90d, ['count', 'from', 'through'])) {
    throw new Error('Invalid community snapshot structure');
  }
  if (!isCount(snapshot.followers.count) || !isCount(snapshot.posts90d.count)) {
    throw new Error('Invalid community count');
  }
  parseDay(snapshot.followers.observedOn);
  if (parseDay(snapshot.posts90d.through) - parseDay(snapshot.posts90d.from) !== 89 * dayMs) {
    throw new Error('Post window must span exactly 90 calendar days (inclusive)');
  }
  return {
    followers: { count: snapshot.followers.count, observedOn: snapshot.followers.observedOn },
    posts90d: { count: snapshot.posts90d.count, from: snapshot.posts90d.from, through: snapshot.posts90d.through },
  };
}

export function checkedCommunityUpdate(previous, incoming) {
  const prior = validateCommunitySnapshot(previous);
  const next = validateCommunitySnapshot(incoming);
  if (next.followers.observedOn < prior.followers.observedOn ||
      next.posts90d.through < prior.posts90d.through) {
    throw new Error('Refusing to overwrite a newer observation');
  }
  return next;
}

const italianNumber = new Intl.NumberFormat('it-IT', { useGrouping: 'always' });
const shortDate = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function communityLabels(snapshot) {
  const { followers, posts90d } = validateCommunitySnapshot(snapshot);
  const rounded = followers.count >= 1000 ? Math.floor(followers.count / 100) * 100 : followers.count;
  const formatter = posts90d.from.slice(0, 4) === posts90d.through.slice(0, 4) ? shortDate : fullDate;
  return {
    followers: italianNumber.format(rounded) + (rounded < followers.count ? '+' : ''),
    followersDate: fullDate.format(parseDay(followers.observedOn)),
    posts: italianNumber.format(posts90d.count) + ' post in 90 giorni',
    postsPeriod: formatter.format(parseDay(posts90d.from)) + ' - ' + fullDate.format(parseDay(posts90d.through)),
  };
}
