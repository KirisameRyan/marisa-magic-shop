// Keep the card image URLs and their source links together.
const oneInAcgAnimePacks = new Map(oneInAcgAnimeArchive.map(([name, rank, releases, roster]) => {
  const workId = Number(releases[0][1].match(/\/anime\/[^/]+\/(\d+)-/)[1]);
  const key = `anime${workId}`;
  const rosterById = new Map(roster.map(row => [Number(row[2].match(/\/characters\/(\d+)-/)[1]), row]));
  const selection = oneInAcgAnimeReviewedCandidates[rank] ?? oneInAcgAnimeDraftCandidates[rank];
  const cards = Object.fromEntries(['SSR', 'UR'].map(rarity => [rarity, selection[rarity].map(sourceId => {
    const [original, , wikiUrl, portrait] = rosterById.get(sourceId);
    const translation = oneInAcgAnimeZh[sourceId] ?? oneInAcgAnimeMatchedZh[sourceId]?.slice(1);
    const art = oneInAcgAnimeCharacterArt[sourceId];
    const name = (Array.isArray(translation) ? translation[0] : translation) ?? original;
    const id = 40000000000 + workId * 1000000 + sourceId;
    const artLinks = [
      ...(art ? [{ url: art[0], label: '官方角色图' }, { url: art[1], label: '官方出处' }] : []),
      ...(portrait ? [{ url: portrait, label: 'AniList 肖像' }] : [])
    ];
    const portraitUrls = [...new Set([art?.[0], portrait].filter(url => url?.startsWith('https://')))];
    return { id, name, wikiUrl, artLinks, portraitUrls };
  })]));
  return [key, { name, cards, residentBase: 72000000000 + workId * 1500 }];
}));
