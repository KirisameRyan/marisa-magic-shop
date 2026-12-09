(() => {
  'use strict';

  const API = 'api/community.php';
  const RARITY = ['N', 'R', 'SR', 'SSR', 'UR'];
  const EDITION_LABEL = { foil: '闪卡', misprint: '错版' };
  const wallGrid = document.getElementById('wallGrid');
  const wallState = document.getElementById('wallState');
  const loadMore = document.getElementById('loadMore');
  const wallFilters = document.getElementById('wallFilters');
  const codeInput = document.getElementById('codeInput');
  const postMessage = document.getElementById('postMessage');
  const previewButton = document.getElementById('previewButton');
  const postButton = document.getElementById('postButton');
  const postStatus = document.getElementById('postStatus');
  const codePreview = document.getElementById('codePreview');
  const state = { filter: 'all', offset: 0, limit: 24, loading: false, done: false, preview: null };

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pad = value => String(value).padStart(11, '0');
  const timeText = seconds => {
    if (!seconds) return '';
    const date = new Date(seconds * 1000);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  function setStatus(text, type = '') {
    postStatus.textContent = text;
    postStatus.className = `post-status${type ? ` ${type}` : ''}`;
  }

  function setWallState(text, type = '') {
    wallState.textContent = text || '';
    wallState.className = `wall-state${type ? ` ${type}` : ''}`;
    wallState.hidden = !text;
  }

  function resolveCode(raw) {
    const decode = window.oneInAcgDisplayCode?.decode;
    const decoded = decode?.(raw);
    if (!decoded) return null;
    let base;
    try { base = window.oneInAcgPerson(decoded.id); } catch { return null; }
    if (!base) return null;
    if (base.legendary && !decoded.legendary || decoded.legendary && base.tier !== 4) return null;
    if (!(base.tier === 4 || decoded.edition)) return null;
    const person = { ...base, legendary: decoded.legendary };
    if (decoded.edition) {
      person.edition = decoded.edition;
      if (decoded.printId) person.printId = decoded.printId;
    }
    let code = raw;
    try { code = window.oneInAcgDisplayCode.encode(person); } catch { return null; }
    return {
      code,
      person,
      tier: base.tier,
      kind: decoded.kind,
      edition: decoded.edition || '',
      printId: decoded.printId || '',
      name: person.name,
      origin: person.origin || person.touhouWork || ''
    };
  }

  function serialOf(entry) {
    return `NO. ${pad(entry.person.id)}${entry.edition === 'misprint' && entry.printId ? ` · M-${entry.printId.toUpperCase()}` : ''}`;
  }

  function makeCard(entry, { preview = false, postedAt = 0, message = '' } = {}) {
    const rarity = entry.person.legendary ? 'LR' : RARITY[entry.tier] || 'N';
    const article = document.createElement('article');
    article.className = `wall-card ${rarity}`;
    if (preview) article.classList.add('wall-preview');
    article.innerHTML = `<div class="community-card-thumb"><canvas width="336" height="176" aria-hidden="true"></canvas><span class="rarity ${rarity}">${rarity}</span>${entry.edition ? `<span class="wall-edition${entry.edition === 'misprint' ? ' misprint' : ''}">${EDITION_LABEL[entry.edition]}</span>` : ''}<span class="serial">${esc(serialOf(entry))}</span></div>
      <div class="wall-record"><div class="wall-name"><strong>${esc(entry.name)}</strong><span class="wall-score">${!entry.person.legendary && Number.isFinite(entry.person.score) ? entry.person.score : ''}</span></div><p class="wall-origin"><span class="wall-rarity ${rarity}">${rarity}</span>${esc(entry.origin)}</p><div class="wall-code-row"><code class="wall-code" title="${esc(entry.code)}">${esc(entry.code)}</code><button type="button" class="copy-button" data-copy="${esc(entry.code)}">复制</button></div><div class="wall-foot"><time>${esc(timeText(postedAt))}</time><span>${preview ? '预览' : '匿名分享'}</span></div></div>`;
    const canvas = article.querySelector('canvas');
    if (message) {
      const note = document.createElement('p');
      note.className = 'wall-message';
      note.textContent = message;
      article.querySelector('.wall-foot').before(note);
    }
    try {
      window.oneInAcg.paintPortrait(canvas, entry.person);
      window.oneInAcg.mountRemotePortrait(canvas, entry.person);
    } catch {}
    return article;
  }

  function updatePreview() {
    const raw = codeInput.value.trim();
    state.preview = null;
    previewButton.disabled = false;
    postButton.disabled = true;
    codePreview.replaceChildren();
    if (!raw) { setStatus(''); return; }
    const entry = resolveCode(raw);
    if (!entry) {
      setStatus('无法识别，或这张卡不是 LR / UR / 闪卡 / 错版卡。', 'error');
      return;
    }
    state.preview = entry;
    codePreview.append(makeCard(entry, { preview: true }));
    postButton.disabled = false;
    const grade = entry.person.legendary ? 'LR' : RARITY[entry.tier];
    setStatus(`已识别：${entry.name} · ${grade}${entry.edition ? ' · '+EDITION_LABEL[entry.edition] : ''}`, 'ok');
  }

  function renderPosts(posts) {
    let appended = 0;
    for (const post of posts) {
      const entry = resolveCode(post.code);
      if (!entry) continue;
      const kind = entry.kind;
      if (state.filter !== 'all' && kind !== state.filter && state.filter !== entry.edition) continue;
      wallGrid.append(makeCard(entry, { postedAt: post.created_at, message: post.message }));
      appended++;
    }
    return appended;
  }

  async function loadWall(reset = false) {
    if (state.loading) return;
    if (!reset && state.done) return;
    state.loading = true;
    if (reset) {
      state.offset = 0;
      state.done = false;
      wallGrid.replaceChildren();
      setWallState('');
      loadMore.hidden = true;
    }
    try {
      const query = new URLSearchParams({ action: 'list', filter: state.filter, offset: String(state.offset), limit: String(state.limit) });
      const response = await fetch(`${API}?${query}`, { headers: { Accept: 'application/json' } });
      let data;
      try { data = await response.json(); } catch { throw new Error('展示墙服务暂时不可用。'); }
      if (!response.ok || !data.ok || !Array.isArray(data.posts)) throw new Error(data.error || '展示墙暂时无法加载');
      const appended = renderPosts(data.posts);
      state.offset += data.posts.length;
      state.done = data.posts.length < state.limit;
      loadMore.hidden = state.done;
      if (reset && appended === 0) setWallState(data.posts.length ? '这一页暂时没有符合条件的卡。' : '展示墙还是空的，等第一张稀有卡上墙。');
    } catch (error) {
      setWallState(error?.message || '展示墙服务暂时不可用。');
      loadMore.hidden = true;
    } finally {
      state.loading = false;
    }
  }

  async function postCard() {
    if (!state.preview) updatePreview();
    const entry = state.preview;
    if (!entry) return;
    const message = postMessage.value.trim();
    if (Array.from(message).length > 20) {
      setStatus('留言须在 20 字以内。', 'error');
      postMessage.focus();
      return;
    }
    postButton.disabled = true;
    previewButton.disabled = true;
    setStatus('正在发布到展示墙…');
    try {
      const form = new FormData();
      form.append('action', 'create');
      form.append('code', entry.code);
      form.append('kind', entry.kind);
      form.append('message', message);
      const response = await fetch(API, { method: 'POST', body: form, headers: { Accept: 'application/json' } });
      let data;
      try { data = await response.json(); } catch { throw new Error('展示墙服务暂时不可用。'); }
      if (!response.ok || !data.ok) throw new Error(data.error || '发布失败');
      setStatus('已发布到展示墙。', 'ok');
      codeInput.value = '';
      postMessage.value = '';
      state.preview = null;
      codePreview.replaceChildren();
      postButton.disabled = true;
      previewButton.disabled = false;
      await loadWall(true);
    } catch (error) {
      setStatus(error?.message || '发布失败，请稍后重试。', 'error');
      postButton.disabled = !state.preview;
      previewButton.disabled = false;
    }
  }

  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    area.remove();
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    return Promise.resolve(fallbackCopy(text));
  }

  wallFilters.addEventListener('click', event => {
    const chip = event.target.closest('[data-filter]');
    if (!chip) return;
    for (const button of wallFilters.children) button.setAttribute('aria-pressed', String(button === chip));
    state.filter = chip.dataset.filter;
    loadWall(true);
  });
  previewButton.addEventListener('click', updatePreview);
  postButton.addEventListener('click', postCard);
  loadMore.addEventListener('click', () => loadWall(false));
  codeInput.addEventListener('input', () => {
    state.preview = null;
    postButton.disabled = true;
    codePreview.replaceChildren();
    setStatus('');
  });
  codeInput.addEventListener('keydown', event => { if (event.key === 'Enter') updatePreview(); });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    copyText(button.dataset.copy).then(ok => {
      if (!ok) return;
      const original = button.textContent;
      button.textContent = '已复制';
      setTimeout(() => { button.textContent = original; }, 1200);
    });
  });

  let entered = false;
  function enter() {
    if (!entered) {
      entered = true;
      loadWall(true);
    }
  }
  function openCode(code) {
    if (!code) return;
    codeInput.value = code;
    updatePreview();
  }
  window.oneInAcgCommunity = { enter, open: openCode, refresh: () => loadWall(true) };
  if (location.hash === '#community') enter();
})();
