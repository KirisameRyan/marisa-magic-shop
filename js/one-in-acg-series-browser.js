(() => {
  'use strict';

  const byId = id => document.getElementById(`seriesDirectory${id}`);
  const panel = byId('');
  const series = byId('Select');
  const search = byId('Search');
  const count = byId('Count');
  const entries = byId('Entries');
  const pager = byId('Pager');
  const prev = byId('Prev');
  const next = byId('Next');
  const pageLabel = byId('Page');
  const pageSize = 24;
  let page = 0;

  function reference(url, label) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = label;
    return link;
  }

  function item([name, detail, pageUrl, artworks]) {
    const row = document.createElement('li');
    const title = document.createElement('strong');
    const description = document.createElement('small');
    const links = document.createElement('div');
    title.textContent = name;
    const tier = oneInAcgSeriesRarity(series.value, name, detail);
    const meta = detail.replace(/^(UR候选|SSR候选|扩展候选) · /, '');
    description.textContent = [tier, meta, artworks.length ? '' : '暂无独立立绘链接'].filter(Boolean).join(' · ');
    links.className = 'acg-directory__links';
    links.append(reference(pageUrl, '角色资料'));
    for (const [url, label] of artworks) links.append(reference(url, label));
    row.append(title, description, links);
    return row;
  }

  function render() {
    if (!panel.open) return;
    const query = search.value.trim().normalize('NFKC').toLowerCase();
    const matches = oneInAcgSeriesDirectory[series.value].filter(([name, detail]) =>
      `${name} ${detail} ${oneInAcgSeriesRarity(series.value, name, detail)}`.normalize('NFKC').toLowerCase().includes(query));
    const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(Math.max(0, page), pageCount - 1);
    count.textContent = matches.length ? `${matches.length} 条名录` : '没找到符合条件的角色。';
    entries.replaceChildren(...matches.slice(page * pageSize, (page + 1) * pageSize).map(item));
    pager.hidden = pageCount <= 1;
    pageLabel.textContent = `${page + 1} / ${pageCount}`;
    prev.disabled = page === 0;
    next.disabled = page === pageCount - 1;
  }

  function firstPage() {
    page = 0;
    render();
  }

  panel.addEventListener('toggle', render);
  series.addEventListener('change', firstPage);
  search.addEventListener('input', firstPage);
  prev.addEventListener('click', () => { page--; render(); });
  next.addEventListener('click', () => { page++; render(); });
})();
