(() => {
  const API = 'https://api.github.com/repos/ravangenetwork/RVLauncher-updates/releases/latest';
  const ALLOWED = /^https:\/\/github\.com\/ravangenetwork\/RVLauncher-updates\//;
  const CACHE_KEY = 'rvlauncher.release';
  const CACHE_TTL = 10 * 60 * 1000;

  const cleanUrl = url => (typeof url === 'string' && ALLOWED.test(url) ? url : null);

  const formatDate = iso => {
    const d = new Date(iso);
    return isNaN(d) ? null : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const escapeHtml = s => s.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const inline = s => escapeHtml(s)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener">$1</a>');

  const renderMarkdown = md => {
    let html = '';
    let list = null;
    const closeList = () => {
      if (list) { html += `</${list}>`; list = null; }
    };
    for (const raw of md.replace(/\r/g, '').split('\n')) {
      const line = raw.trim();
      if (!line || /^(-{3,}|\*{3,})$/.test(line)) { closeList(); continue; }

      let m;
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        closeList();
        const level = Math.min(m[1].length + 1, 4);
        html += `<h${level} dir="auto">${inline(m[2])}</h${level}>`;
      } else if ((m = line.match(/^[-*]\s+(.*)$/))) {
        if (list !== 'ul') { closeList(); html += '<ul dir="auto">'; list = 'ul'; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
        if (list !== 'ol') { closeList(); html += '<ol dir="auto">'; list = 'ol'; }
        html += `<li>${inline(m[1])}</li>`;
      } else {
        closeList();
        html += `<p dir="auto">${inline(line)}</p>`;
      }
    }
    closeList();
    return html;
  };

  const apply = data => {
    if (!data || !data.tag) return false;
    const version = String(data.tag).replace(/^v/i, '');
    const setText = (sel, value) => {
      if (!value) return;
      document.querySelectorAll(sel).forEach(el => { el.textContent = value; });
    };

    setText('[data-release-version]', version);
    setText('[data-release-size]', data.size);
    setText('[data-release-date]', data.date);
    setText('[data-release-filename]', data.filename);

    document.querySelectorAll('[data-release-download]').forEach(el => {
      if (data.download) {
        el.setAttribute('href', data.download);
        if (data.filename) el.setAttribute('title', `Download ${data.filename}`);
      }
    });
    document.querySelectorAll('[data-release-link]').forEach(el => {
      if (data.releaseUrl) el.setAttribute('href', data.releaseUrl);
    });

    const notes = document.querySelector('[data-release-notes]');
    const staticNotes = document.querySelector('[data-release-notes-static]');
    if (notes && data.body) {
      const baseline = staticNotes ? staticNotes.getAttribute('data-release-baseline') : null;
      if (!baseline || baseline !== version) {
        notes.innerHTML = renderMarkdown(data.body);
        notes.hidden = false;
        if (staticNotes) staticNotes.hidden = true;
      }
    }
    return true;
  };

  const fromApi = release => {
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const asset = assets.find(a => /^RVlauncher-Setup\..+\.exe$/i.test(a.name))
      || assets.find(a => /\.exe$/i.test(a.name) && !/blockmap/i.test(a.name));
    return {
      tag: release.tag_name,
      date: formatDate(release.published_at),
      filename: asset ? asset.name : null,
      size: asset && asset.size ? `${Math.round(asset.size / 1048576)} MB` : null,
      download: asset ? cleanUrl(asset.browser_download_url) : null,
      releaseUrl: cleanUrl(release.html_url),
      body: release.body || null
    };
  };

  const readCache = () => {
    try {
      const hit = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (hit && hit.ts && Date.now() - hit.ts < CACHE_TTL) return hit.data;
    } catch {}
    return null;
  };

  const run = async () => {
    if (!document.querySelector('[data-release-version], [data-release-download]')) return;

    const cached = readCache();
    if (cached) { apply(cached); return; }

    try {
      const res = await fetch(API, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`GitHub API ${res.status}`);
      const data = fromApi(await res.json());
      if (!apply(data)) return;
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch {}
    } catch (err) {
      console.warn('Release data unavailable, keeping static build info.', err.message);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
