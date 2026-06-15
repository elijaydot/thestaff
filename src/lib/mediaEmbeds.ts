function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function toYoutubeEmbed(url: URL): string | null {
  let videoId: string | null = null;

  if (url.hostname.includes('youtu.be')) {
    videoId = url.pathname.split('/').filter(Boolean)[0] || null;
  } else if (url.hostname.includes('youtube.com')) {
    if (url.pathname === '/watch') {
      videoId = url.searchParams.get('v');
    } else if (url.pathname.startsWith('/shorts/')) {
      videoId = url.pathname.split('/')[2] || null;
    } else if (url.pathname.startsWith('/embed/')) {
      videoId = url.pathname.split('/')[2] || null;
    }
  }

  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
}

function toSpotifyEmbed(url: URL): string | null {
  if (!url.hostname.includes('spotify.com')) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0) return null;

  if (parts[0] === 'embed') {
    return `https://open.spotify.com/${parts.join('/')}`;
  }

  const [type, id] = parts;
  if (!type || !id) return null;
  return `https://open.spotify.com/embed/${type}/${id}`;
}

function toVimeoEmbed(url: URL): string | null {
  if (!url.hostname.includes('vimeo.com')) return null;
  const id = url.pathname.split('/').filter(Boolean).find((part) => /^\d+$/.test(part));
  return id ? `https://player.vimeo.com/video/${id}` : null;
}

function toSoundCloudEmbed(url: URL): string | null {
  if (!url.hostname.includes('soundcloud.com')) return null;
  const encoded = encodeURIComponent(url.toString());
  return `https://w.soundcloud.com/player/?url=${encoded}&auto_play=false`;
}

function toLoomEmbed(url: URL): string | null {
  if (!url.hostname.includes('loom.com')) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  const id = parts[parts.length - 1];
  return id ? `https://www.loom.com/embed/${id}` : null;
}

export function createEmbedHtml(rawInput: string): string | null {
  const normalized = normalizeUrl(rawInput);
  if (!normalized) return null;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  const lowerPath = parsed.pathname.toLowerCase();
  const imageExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.avif'];
  const audioExt = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'];
  const videoExt = ['.mp4', '.webm', '.mov', '.m3u8', '.ogv'];

  if (imageExt.some((ext) => lowerPath.endsWith(ext))) {
    return `<figure class="media-block"><img src="${parsed.toString()}" alt="Embedded image" /></figure><p><br></p>`;
  }

  if (audioExt.some((ext) => lowerPath.endsWith(ext))) {
    return `<figure class="media-block"><audio controls src="${parsed.toString()}"></audio></figure><p><br></p>`;
  }

  if (videoExt.some((ext) => lowerPath.endsWith(ext))) {
    return `<figure class="media-block"><video controls playsinline src="${parsed.toString()}"></video></figure><p><br></p>`;
  }

  const youtubeEmbed = toYoutubeEmbed(parsed);
  if (youtubeEmbed) {
    return `<figure class="media-block media-embed"><iframe src="${youtubeEmbed}" title="YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></figure><p><br></p>`;
  }

  const spotifyEmbed = toSpotifyEmbed(parsed);
  if (spotifyEmbed) {
    return `<figure class="media-block media-embed media-embed--audio"><iframe src="${spotifyEmbed}" title="Spotify player" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe></figure><p><br></p>`;
  }

  const vimeoEmbed = toVimeoEmbed(parsed);
  if (vimeoEmbed) {
    return `<figure class="media-block media-embed"><iframe src="${vimeoEmbed}" title="Vimeo video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></figure><p><br></p>`;
  }

  const soundCloudEmbed = toSoundCloudEmbed(parsed);
  if (soundCloudEmbed) {
    return `<figure class="media-block media-embed media-embed--audio"><iframe src="${soundCloudEmbed}" title="SoundCloud player" allow="autoplay"></iframe></figure><p><br></p>`;
  }

  const loomEmbed = toLoomEmbed(parsed);
  if (loomEmbed) {
    return `<figure class="media-block media-embed"><iframe src="${loomEmbed}" title="Loom video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></figure><p><br></p>`;
  }

  return `<p><a href="${parsed.toString()}">${parsed.toString()}</a></p>`;
}
