(() => {
  'use strict';

  const panel = document.getElementById('arknightsDirectory');
  const search = document.getElementById('arknightsSearch');
  const category = document.getElementById('arknightsCategory');
  const affiliation = document.getElementById('arknightsAffiliation');
  const entries = document.getElementById('arknightsEntries');
  const count = document.getElementById('arknightsCount');
  const pager = document.getElementById('arknightsPager');
  const prev = document.getElementById('arknightsPrev');
  const next = document.getElementById('arknightsNext');
  const pageLabel = document.getElementById('arknightsPage');
  const pageSize = 24;
  const nicknames = { 假日威龙陈: '水陈', 赤刃明霄陈: '火陈' };
  const archive = new Map([...oneInAcgArknightsDirectory.operators, ...oneInAcgArknightsDirectory.special]
    .map(entry => [entry[2], entry]));
  // The operator directory stores stars, class, factions, and birthplace in separate segments.
  const affiliationsByPage = new Map(oneInAcgArknightsDirectory.operators.map(([, detail, title]) =>
    [title, (detail.split(' · ')[2] ?? '').split(',').map(value => value.trim()).filter(Boolean)]));
  const cards = oneInAcgArknightsCards.map(([, name, stars, variants]) => {
    const [, detail, main] = archive.get(variants[0]);
    const art = [...new Set(variants.flatMap(title => archive.get(title)[3]))];
    return [name, `${stars === 6 ? 'UR' : 'SSR'} · ${detail}`, main, art, false, variants.slice(1)];
  });
  const factions = [...new Set(cards.flatMap(([, , title]) => affiliationsByPage.get(title) ?? []))]
    .sort((a, b) => a.localeCompare(b, 'zh-CN'));
  for (const faction of factions) {
    const option = document.createElement('option');
    option.value = faction;
    option.textContent = faction;
    affiliation.append(option);
  }
  let page = 0;

  function wikiLink(title, label) {
    const [path, section] = title.split('#');
    const link = document.createElement('a');
    const url = new URL(`https://prts.wiki/w/${path.split('/').map(encodeURIComponent).join('/')}`);
    if (section) url.hash = section;
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = label;
    return link;
  }

  function entryRow([name, description, wikiPage, artFiles, hasGenericArt, variants = []]) {
    const row = document.createElement('li');
    const title = document.createElement('strong');
    const details = document.createElement('small');
    const links = document.createElement('div');
    title.textContent = name;
    details.textContent = hasGenericArt ? `${description} · 含通用立绘` : description;
    links.className = 'acg-directory__links';
    links.append(wikiLink(wikiPage, '资料'));
    for (const [index, file] of artFiles.entries()) {
      const label = file.startsWith('头像_') ? '头像' : '立绘';
      links.append(wikiLink(`文件:${file}`, artFiles.length === 1 ? label : `${label} ${index + 1}`));
    }
    for (const variant of variants) links.append(wikiLink(variant, variant));
    row.append(title, details, links);
    return row;
  }

  function render() {
    if (!panel.open) return;
    const query = search.value.trim().normalize('NFKC').toLowerCase();
    const showingCards = category.value === 'cards';
    affiliation.hidden = !showingCards;
    const faction = showingCards ? affiliation.value : '';
    const source = showingCards ? cards : oneInAcgArknightsDirectory[category.value];
    const results = source.filter(([name, description, archiveName, , , variants = []]) =>
      (!faction || affiliationsByPage.get(archiveName)?.includes(faction)) &&
      [name, nicknames[name], description, archiveName, ...variants].join(' ').normalize('NFKC').toLowerCase().includes(query));
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.max(0, Math.min(page, pages - 1));
    count.textContent = results.length ? `${results.length} 条名录` : '没找到符合条件的人物。';
    entries.replaceChildren(...results.slice(page * pageSize, (page + 1) * pageSize).map(entryRow));
    pager.hidden = pages <= 1;
    pageLabel.textContent = `${page + 1} / ${pages}`;
    prev.disabled = page === 0;
    next.disabled = page === pages - 1;
  }

  function resetSearch() {
    page = 0;
    render();
  }

  panel.addEventListener('toggle', render);
  search.addEventListener('input', resetSearch);
  category.addEventListener('change', resetSearch);
  affiliation.addEventListener('change', resetSearch);
  prev.addEventListener('click', () => { page--; render(); });
  next.addEventListener('click', () => { page++; render(); });
})();
