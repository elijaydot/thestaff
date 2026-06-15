const TRUSTED_IFRAME_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'open.spotify.com',
  'player.vimeo.com',
  'w.soundcloud.com',
  'www.loom.com',
]);

function toSafeUrl(value: string): URL | null {
  try {
    const url = new URL(value, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url;
  } catch {
    return null;
  }
}

function sanitizeIframe(element: Element): void {
  const src = element.getAttribute('src');
  if (!src) {
    element.remove();
    return;
  }

  const parsed = toSafeUrl(src);
  if (!parsed || !TRUSTED_IFRAME_HOSTS.has(parsed.hostname)) {
    element.remove();
    return;
  }

  const allowedAttrs = new Set(['src', 'title', 'allow', 'allowfullscreen', 'frameborder', 'loading', 'referrerpolicy']);
  [...element.attributes].forEach((attr) => {
    if (!allowedAttrs.has(attr.name.toLowerCase())) {
      element.removeAttribute(attr.name);
    }
  });

  element.setAttribute('src', parsed.toString());
  element.setAttribute('loading', 'lazy');
  element.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  if (!element.getAttribute('title')) {
    element.setAttribute('title', 'Embedded media');
  }
}

function sanitizeMediaTag(element: Element, tagName: string): void {
  const src = element.getAttribute('src');
  if (src) {
    const parsed = toSafeUrl(src);
    if (!parsed) {
      element.removeAttribute('src');
    } else {
      element.setAttribute('src', parsed.toString());
    }
  }

  if (tagName === 'audio' || tagName === 'video') {
    element.setAttribute('controls', '');
    element.removeAttribute('autoplay');
  }

  if (tagName === 'video') {
    element.setAttribute('playsinline', '');
  }

  if (tagName === 'img') {
    element.setAttribute('loading', 'lazy');
    element.setAttribute('decoding', 'async');
  }
}

export function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml) return '';

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  doc.querySelectorAll('script, style, object, embed').forEach((node) => node.remove());

  doc.querySelectorAll('*').forEach((element) => {
    const tagName = element.tagName.toLowerCase();

    if (tagName === 'iframe') {
      sanitizeIframe(element);
    }

    if (tagName === 'img' || tagName === 'audio' || tagName === 'video' || tagName === 'source') {
      sanitizeMediaTag(element, tagName);
    }

    [...element.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value;

      if (name.startsWith('on')) {
        element.removeAttribute(attr.name);
        return;
      }

      if (name === 'href' || name === 'src') {
        const safeUrl = toSafeUrl(value);
        if (!safeUrl) {
          element.removeAttribute(attr.name);
          return;
        }

        if (name === 'href') {
          element.setAttribute('href', safeUrl.toString());
          element.setAttribute('target', '_blank');
          element.setAttribute('rel', 'noopener noreferrer');
        }

        if (name === 'src') {
          element.setAttribute('src', safeUrl.toString());
        }
      }
    });
  });

  return doc.body.innerHTML;
}

export function stripHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
