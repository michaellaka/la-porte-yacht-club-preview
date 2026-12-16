import {getClient} from './firebase-client.js?v=20261016';
import {toPublicData} from './content-core.mjs';
try {
  const c = await getClient();
  if (c) {
    const {collection, query, where, limit, getDocs} = c.dbApi;
    const all = {};
    await Promise.all(['specials', 'notes', 'events'].map(async kind => {
      const snap = await getDocs(query(collection(c.db, 'content', kind, 'items'), where('status', '==', 'published'), limit(100)));
      all[kind] = snap.docs.map(d => ({id: d.id, ...d.data()}));
    }));
    const data = toPublicData(all);
    const base = window.CLUB_DATA || {events: [], special: null};
    // Keep dated club announcements alongside staff updates. Prefer a staff
    // record when it has the same date and title.
    const sameEvent = (a, b) => a.id === b.id ||
      (a.date === b.date && a.title.trim().toLowerCase() === b.title.trim().toLowerCase());
    data.events = [...base.events.filter(a => !data.events.some(b => sameEvent(a, b))), ...data.events];
    data.special = data.special || base.special;
    window.LPYC_LIVE_CONTENT = data;
    window.dispatchEvent(new CustomEvent('club-content', {detail: data}));
  }
} catch (error) {
  console.warn('Club updates could not load; showing the existing club information.', error.code || 'unavailable');
}

