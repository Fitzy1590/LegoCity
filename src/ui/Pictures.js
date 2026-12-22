// A button picture on a slow or flaky phone: try again a few times before giving up.
export function picture(img, src, tries = 0) {
  img.onerror = () => {
    if (tries < 5) setTimeout(() => picture(img, src, tries + 1), 600 * 2 ** tries);
  };
  img.src = tries ? `${src}?r=${tries}` : src;
  return img;
}
