(() => {
  const root = document.documentElement;
  const directions = ['top', 'right', 'bottom', 'left'];

  function updateInsets(state) {
    if (!state?.safeArea) return;
    for (const side of directions) {
      const inset = state.safeArea[side];
      const pixels = Number.isFinite(inset) ? Math.max(0, inset) : 0;
      root.style.setProperty('--toy-inset-' + side, pixels + 'px');
    }
  }

  async function connect() {
    const sdk = window.toy;
    if (!sdk) return;
    let receivedUpdate = false;
    try {
      sdk.onContainerChange(state => {
        if (!state?.safeArea) return;
        receivedUpdate = true;
        updateInsets(state);
      });
    } catch {
      // Desktop and older App versions may not expose container updates.
    }
    try {
      const state = await sdk.getContainerState();
      if (!receivedUpdate) updateInsets(state);
    } catch {
      // CSS safe-area insets still apply when the SDK state is unavailable.
    }
  }

  if (window.toy) connect();
  else document.getElementById('toy-sdk')?.addEventListener('load', connect, { once: true });
})();
