(() => {
  'use strict';

  const get = suffix => document.getElementById(`animeArchive${suffix}`);
  const panel = get('');
  const series = get('Series');
  const seriesSearch = get('SeriesSearch');
  const characterSearch = get('CharacterSearch');
  const sources = get('Sources');
  const mainOnly = get('MainOnly');
  const candidatesOnly = get('CandidatesOnly');
  const entries = get('Entries');
  const count = get('Count');
  const pager = get('Pager');
  const prev = get('Prev');
  const next = get('Next');
  const pageLabel = get('Page');
  const normalize = value => value.normalize('NFKC').toLowerCase().trim();
  const pageSize = 24;
  let page = 0;

  get('Summary').textContent = `动画系列名录 · ${oneInAcgAnimeArchive.length} 个系列`;

  function link(url, label) {
    const item = document.createElement('a');
    item.href = url;
    item.target = '_blank';
    item.rel = 'noopener';
    item.textContent = label;
    return item;
  }

  function characterId([, , profile]) {
    return Number(profile.match(/\/characters\/(\d+)/)?.[1]);
  }

  function characterNames(character) {
    const [original] = character;
    const id = characterId(character);
    const localized = oneInAcgAnimeZh[id] ?? oneInAcgAnimeMatchedZh[id]?.slice(1);
    if (!localized) return [original];
    return Array.isArray(localized) ? [...localized, original] : [localized, original];
  }

  function characterRow(character, rarity, reviewed) {
    const [, role, profile, portrait] = character;
    const row = document.createElement('li');
    const title = document.createElement('strong');
    const details = document.createElement('small');
    const links = document.createElement('div');
    const matched = oneInAcgAnimeMatchedZh[characterId(character)];
    const art = oneInAcgAnimeCharacterArt[characterId(character)];
    title.textContent = characterNames(character)[0];
    const roleLabel = { Main: '主要角色', Supporting: '配角', Background: '背景角色' }[role] || '角色';
    const id = characterId(character);
    const namePending = rarity && !oneInAcgAnimeZh[id] && !matched;
    details.textContent = [
      rarity && `${rarity} ${reviewed ? '候选' : '初筛待核'}`,
      roleLabel,
      oneInAcgAnimeProvisionalNames.has(id) && '中文名暂译',
      namePending && '中文名待核',
      rarity && !art && '官方角色图待补',
      !portrait && '暂无肖像'
    ].filter(Boolean).join(' · ');
    links.className = 'acg-directory__links';
    links.append(link(profile, '角色资料'));
    if (art) links.append(link(art[0], '官方角色图'), link(art[1], '官方出处'));
    if (portrait) links.append(link(portrait, '肖像原图'));
    if (matched) links.append(link(`https://bgm.tv/character/${matched[0]}`, '中文名出处'));
    row.append(title, details, links);
    return row;
  }

  function updateSeries() {
    const query = normalize(seriesSearch.value);
    const previous = series.value;
    const options = oneInAcgAnimeArchive.flatMap(([name, , releases], index) => {
      if (!normalize([name, ...releases.map(([title]) => title)].join(' ')).includes(query)) return [];
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = name;
      return [option];
    });
    series.replaceChildren(...options);
    series.value = options.find(option => option.value === previous)?.value ?? options[0]?.value ?? '';
    series.disabled = !options.length;
    reset();
  }

  function render() {
    if (!panel.open) return;
    const entry = series.value === '' ? null : oneInAcgAnimeArchive[Number(series.value)];
    const releases = entry?.[2] || [];
    const review = oneInAcgAnimeReviewedCandidates[entry?.[1]];
    const draft = oneInAcgAnimeDraftCandidates[entry?.[1]];
    const tiers = new Map();
    for (const tier of ['UR', 'SSR']) {
      for (const id of (review ?? draft)?.[tier] || []) tiers.set(id, tier);
    }
    sources.replaceChildren(...releases.map(([title, url]) => link(url, title)));
    const officialArt = oneInAcgAnimeOfficialArt[entry?.[1]];
    if (officialArt) sources.append(link(officialArt, '官方角色设定图'));
    const query = normalize(characterSearch.value);
    const characters = (entry?.[3] || []).filter(character =>
      (!candidatesOnly.checked || tiers.has(characterId(character))) &&
      (!mainOnly.checked || character[1] === 'Main') &&
      (!query || characterNames(character).some(name => normalize(name).includes(query))));
    const pages = Math.max(1, Math.ceil(characters.length / pageSize));
    page = Math.max(0, Math.min(page, pages - 1));
    if (!entry) count.textContent = '没有找到符合条件的系列。';
    else if (!entry[3].length) count.textContent = '该系列的角色资料待补。';
    else if (candidatesOnly.checked && !tiers.size) count.textContent = '该系列的卡池候选待筛选。';
    else count.textContent = characters.length ? `${characters.length} 位角色` : '没有符合条件的角色。';
    entries.replaceChildren(...characters.slice(page * pageSize, (page + 1) * pageSize)
      .map(character => characterRow(character, tiers.get(characterId(character)), Boolean(review))));
    pager.hidden = pages <= 1;
    pageLabel.textContent = `${page + 1} / ${pages}`;
    prev.disabled = page === 0;
    next.disabled = page === pages - 1;
  }

  function reset() {
    page = 0;
    render();
  }

  panel.addEventListener('toggle', render);
  seriesSearch.addEventListener('input', updateSeries);
  series.addEventListener('change', reset);
  characterSearch.addEventListener('input', reset);
  mainOnly.addEventListener('change', reset);
  candidatesOnly.addEventListener('change', reset);
  prev.addEventListener('click', () => { page--; render(); });
  next.addEventListener('click', () => { page++; render(); });
  updateSeries();
})();
