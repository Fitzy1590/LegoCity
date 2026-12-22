// "Add to home screen" picture button in the three-lines menu. Chrome gives a one-tap prompt;
// Safari (iPad) has none, so it shows the steps as pictures. Hidden once installed.
export function createInstall(menu) {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return;
  const button = document.createElement('button');
  button.className = 'btn small';
  button.id = 'install';
  button.setAttribute('aria-label', 'Put the game on the home screen');
  button.innerHTML = '<svg viewBox="0 0 40 34" width="34" height="30" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 17L20 4l15 13 M10 15v15h20V15 M20 16v10 M15 21l5 5 5-5"/></svg>';
  button.style.background = '#10B981';
  button.style.color = '#fff';
  menu.appendChild(button);

  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.id = 'install-steps';
  sheet.hidden = true;
  sheet.style.zIndex = 20;
  const share = '<svg viewBox="0 0 40 40" width="64" height="64" fill="none" stroke="#00F2FE" stroke-width="3"><path d="M12 15H8v21h24V15h-4 M20 25V4 M13 10l7-7 7 7"/></svg>';
  const dots = '<svg viewBox="0 0 40 40" width="64" height="64" fill="#00F2FE"><circle cx="20" cy="8" r="4"/><circle cx="20" cy="20" r="4"/><circle cx="20" cy="32" r="4"/></svg>';
  const plus = '<svg viewBox="0 0 40 40" width="64" height="64" fill="none" stroke="#10B981" stroke-width="3"><rect x="5" y="5" width="30" height="30" rx="7"/><path d="M20 12v16 M12 20h16"/></svg>';
  sheet.innerHTML = `<h2>ADD TO HOME SCREEN</h2><div style="display:flex;gap:32px;align-items:center;text-align:center">
    <div>${apple ? share : dots}<p>1. ${apple ? 'Share' : 'Menu'}</p></div><div>${plus}<p>2. Add to Home Screen</p></div></div>
    <button class="btn wide-btn close">BACK</button>`;
  sheet.querySelector('button').addEventListener('click', () => { sheet.hidden = true; });
  document.body.appendChild(sheet);

  let prompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });
  window.addEventListener('appinstalled', () => { button.hidden = true; sheet.hidden = true; });
  button.addEventListener('click', async () => {
    if (!prompt) { sheet.hidden = false; return; }
    const p = prompt;
    prompt = null;
    await p.prompt();
  });
}
