// Menu > ULTRA 4K, on a computer only: the picture is always drawn with at least 4K's worth of pixels
// (more than the screen has, if need be, then shrunk), with sharper shadows and full detail further out.
// Nothing is turned down to keep the frame rate up, so it is the player's own choice. Changing it
// restarts the game.
const KEY = 'legocity.ultra';
// The same test as isMobile() in LegoGraphicsPipeline.js, which needs three.js and so cannot be read here.
const mobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let on = false;
try { on = !mobile() && localStorage.getItem(KEY) === 'true'; } catch { /* private mode, or no page at all */ }
export const ULTRA = on;

// Render pixels per CSS pixel that make a window of any size 3840 x 2160's worth.
export const ultraScale = (dpr) => Math.min(4, Math.max(dpr, Math.sqrt(3840 * 2160 / (innerWidth * innerHeight))));

export function bindUltraSwitch() {
  const button = document.getElementById('ultra');
  button.hidden = mobile();
  button.classList.toggle('off', !ULTRA);
  button.setAttribute('aria-pressed', ULTRA);
  button.addEventListener('click', () => {
    try { localStorage.setItem(KEY, !ULTRA); } catch { return; /* nothing to remember it with */ }
    location.reload();
  });
}
