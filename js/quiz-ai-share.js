(() => {
  const isToy = document.documentElement.hasAttribute('data-toy');
  const title = '测测你最像哪个 AI？';
  const invitation = '我测完了。你也来测测，看看你最像哪个 AI？';
  const challengeButton = document.getElementById('share-challenge');
  const resultButton = document.getElementById('share-result');
  const retry = document.getElementById('retry');
  const status = document.getElementById('share-status');
  const manualCopy = document.getElementById('share-copy');
  const imagePanel = document.getElementById('share-image');
  const preview = document.getElementById('share-preview');
  const download = document.getElementById('share-download');
  let attempt = 0;

  function challengeUrl() {
    const path = location.pathname.match(/^\/toy\/([^/]+)(?:\/|$)/);
    if (isToy && path) return new URL('index.html', 'https://www.bilibili.com/toy/' + path[1] + '/').href;
    if (location.protocol === 'file:' && !isToy) return 'https://www.azureflame.cloud/quiz-ai.html';
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    return url.href;
  }

  function cancelled(error) {
    return error?.name === 'AbortError' || error?.type === 'cancel' || error?.type === 'cancelled';
  }

  async function supportsToy(method) {
    try {
      return Boolean(isToy && await window.toy?.isSupport(method));
    } catch {
      return false;
    }
  }

  async function shareChallenge() {
    const current = attempt;
    const url = challengeUrl();
    const text = invitation + '\n' + url;
    if (isToy || !navigator.share) return copyChallenge(text, current);
    try {
      await navigator.share({ title, text: invitation, url });
    } catch (error) {
      if (!cancelled(error)) await copyChallenge(text, current);
    }
  }

  async function copyChallenge(text, current) {
    if (isToy && await supportsToy('share')) {
      try {
        if (current === attempt) await window.toy.share({ path: 'index.html' });
        return;
      } catch (error) {
        if (cancelled(error)) return;
      }
    }
    if (current !== attempt) return;
    try {
      await navigator.clipboard.writeText(text);
      if (current === attempt) status.textContent = '已复制挑战文案和链接。';
    } catch {
      if (current !== attempt) return;
      status.textContent = '长按或选中下面的文案，即可复制。';
      manualCopy.value = text;
      manualCopy.hidden = false;
      manualCopy.focus();
      manualCopy.select();
    }
  }

  async function loadQrCode() {
    if (!isToy || typeof window.toy?.getQrCode !== 'function') return null;
    let timer;
    try {
      const limit = new Promise(resolve => { timer = window.setTimeout(() => resolve(null), 2500); });
      const code = await Promise.race([window.toy.getQrCode({ path: 'index.html', size: 320 }), limit]);
      if (!code?.base64) return null;
      const image = new Image();
      image.src = code.base64;
      await image.decode();
      return image;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function makePoster({ avatar, labelText, name, finding }) {
    const [qr] = await Promise.all([loadQrCode(), avatar.decode().catch(() => {})]);
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1100;
    const ctx = canvas.getContext('2d');
    const font = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    const label = (text, x, y, size, color, weight = 500) => {
      ctx.font = weight + ' ' + size + 'px ' + font;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };

    ctx.fillStyle = '#192119';
    ctx.fillRect(0, 0, 900, 1100);
    ctx.strokeStyle = '#a08456';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 832, 1032);
    ctx.textAlign = 'center';
    label(title, 450, 126, 42, '#e1b672', 700);

    ctx.fillStyle = '#f4f2ed';
    ctx.fillRect(370, 162, 160, 160);
    if (avatar.naturalWidth && avatar.naturalHeight) {
      const scale = 144 / Math.max(avatar.naturalWidth, avatar.naturalHeight);
      const width = avatar.naturalWidth * scale;
      const height = avatar.naturalHeight * scale;
      ctx.drawImage(avatar, 450 - width / 2, 242 - height / 2, width, height);
    }
    label(labelText, 450, 382, 32, '#e2dfd1');
    label(name, 450, 500, 104, '#e1b672', 800);

    ctx.fillStyle = '#252b23';
    ctx.fillRect(82, 548, 736, 225);
    ctx.textAlign = 'left';
    ctx.font = '500 30px ' + font;
    ctx.fillStyle = '#e2dfd1';
    let line = '';
    let y = 611;
    for (const character of finding) {
      if (ctx.measureText(line + character).width > 632) {
        ctx.fillText(line, 134, y);
        y += 44;
        line = '';
      }
      line += character;
    }
    ctx.fillText(line, 134, y);

    if (qr) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qr, 628, 816, 158, 158);
      label('扫码来测测', 134, 887, 38, '#e1b672', 700);
      label('看看你最像哪个 AI。', 134, 938, 28, '#e2dfd1');
    } else {
      ctx.textAlign = 'center';
      label('你也来测一测', 450, 902, 40, '#e1b672', 700);
    }
    ctx.textAlign = 'center';
    label('雾雨魔法店出品', 450, 1025, 26, '#aeb59e');
    return { data: canvas.toDataURL('image/png'), hasQr: Boolean(qr) };
  }

  challengeButton.addEventListener('click', async () => {
    status.textContent = '';
    manualCopy.hidden = true;
    challengeButton.disabled = true;
    try {
      await shareChallenge();
    } finally {
      challengeButton.disabled = false;
    }
  });

  resultButton.addEventListener('click', async () => {
    const current = attempt;
    resultButton.disabled = true;
    manualCopy.hidden = true;
    status.textContent = '正在制作结果图……';
    try {
      const { data, hasQr } = await makePoster({
        avatar: document.querySelector('.result-mark img'),
        labelText: document.querySelector('.result-mark').classList.contains('is-easter-egg')
          ? document.querySelector('.result-label').textContent
          : '我最像的 AI 是',
        name: document.querySelector('.result-name').textContent,
        finding: document.getElementById('finding').textContent
      });
      if (current !== attempt) return;
      preview.src = data;
      download.href = data;
      imagePanel.hidden = false;
      status.textContent = isToy && !hasQr ? '结果图已生成，二维码暂不可用。' : '结果图已生成。';
      if (await supportsToy('sharePicture') && current === attempt) {
        try {
          await window.toy.sharePicture({ base64Data: data });
        } catch (error) {
          if (current === attempt && !cancelled(error)) status.textContent = '可以下载结果图后分享。';
        }
      }
    } catch {
      if (current === attempt) status.textContent = '结果图生成失败，请再试一次。';
    } finally {
      resultButton.disabled = false;
    }
  });

  retry.addEventListener('click', () => {
    attempt += 1;
    status.textContent = '';
    manualCopy.hidden = true;
    imagePanel.hidden = true;
    preview.removeAttribute('src');
    download.removeAttribute('href');
  });
})();
