/*
 * Trail & Terrain: discreet GitHub source-freshness check.
 * Checks the latest commit on the public repository's main branch only when
 * the small footer button is opened or the user requests a refresh.
 * This does not claim that GitHub Pages has finished deploying that commit.
 */
(function () {
  'use strict';

  if (window.__TT_GITHUB_FRESHNESS_INSTALLED__) return;
  window.__TT_GITHUB_FRESHNESS_INSTALLED__ = true;

  var OWNER = 'DragoFire2164';
  var REPO = 'trail-terrain';
  var BRANCH = 'main';
  var API_URL = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/commits/' + BRANCH;
  var checkedAt = null;
  var commitDate = null;
  var commitSha = '';
  var commitUrl = '';
  var ticker = null;
  var isChecking = false;

  var style = document.createElement('style');
  style.id = 'tt-github-freshness-style';
  style.textContent = `
    .tt-freshness-secret {
      appearance:none; display:inline-flex; align-items:center; justify-content:center;
      width:19px; height:19px; margin-left:9px; padding:0; border-radius:50%;
      border:1px solid rgba(216,195,154,.24); background:transparent;
      color:rgba(216,195,154,.42); font:12px/1 Georgia,serif; cursor:pointer;
      opacity:.34; vertical-align:middle; transition:opacity .18s ease, border-color .18s ease, color .18s ease;
    }
    .tt-freshness-secret:hover,.tt-freshness-secret:focus-visible,.tt-freshness-secret[aria-expanded="true"] {
      opacity:1; color:#ead9b5; border-color:rgba(216,195,154,.8); outline:none;
    }
    .tt-freshness-secret:focus-visible { box-shadow:0 0 0 3px rgba(216,195,154,.2); }
    .tt-freshness-panel {
      position:fixed; z-index:99999; right:18px; bottom:48px; width:min(360px,calc(100vw - 28px));
      max-height:min(78vh,560px); overflow:auto; padding:18px;
      color:#e9e5d8; background:#14271f; border:1px solid rgba(216,195,154,.35);
      box-shadow:0 18px 55px rgba(0,0,0,.34); border-radius:8px;
      font:13px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;
    }
    .tt-freshness-panel[hidden] { display:none !important; }
    .tt-freshness-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:14px; }
    .tt-freshness-kicker { color:#c5ad80; font-size:9px; font-weight:800; letter-spacing:1.8px; text-transform:uppercase; }
    .tt-freshness-title { margin:4px 0 0; color:#f4f0e5; font:400 20px/1.2 Georgia,serif; }
    .tt-freshness-close { appearance:none; border:0; background:transparent; color:#d8c39a; cursor:pointer; font-size:23px; line-height:1; padding:0 2px; }
    .tt-freshness-status { display:flex; align-items:center; gap:8px; min-height:24px; margin:0 0 12px; color:#d0d8ce; font-size:11px; }
    .tt-freshness-dot { display:inline-block; width:7px; height:7px; border-radius:50%; background:#9d987c; flex:none; }
    .tt-freshness-dot.ok { background:#9cc39b; box-shadow:0 0 0 3px rgba(156,195,155,.12); }
    .tt-freshness-dot.bad { background:#d28b77; }
    .tt-freshness-metrics { display:grid; grid-template-columns:1fr 1fr; gap:9px; margin:12px 0; }
    .tt-freshness-metric { padding:11px; border:1px solid rgba(255,255,255,.12); background:rgba(255,255,255,.035); min-width:0; }
    .tt-freshness-metric small { display:block; color:#b6c0b4; font-size:9px; letter-spacing:1px; text-transform:uppercase; }
    .tt-freshness-metric strong { display:block; color:#f1e5cb; font-size:15px; margin-top:5px; overflow-wrap:anywhere; }
    .tt-freshness-detail { color:#c4cbbf; font-size:10px; margin:8px 0; overflow-wrap:anywhere; }
    .tt-freshness-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:14px; }
    .tt-freshness-refresh { border:1px solid #d8c39a; background:#d8c39a; color:#172f28; cursor:pointer; padding:9px 12px; font:700 10px system-ui,sans-serif; letter-spacing:.5px; }
    .tt-freshness-refresh:disabled { opacity:.55; cursor:wait; }
    .tt-freshness-commit { color:#e4d2ac; font-size:10px; text-decoration:underline; text-underline-offset:3px; }
    .tt-freshness-note { border-top:1px solid rgba(255,255,255,.13); padding-top:11px; margin:13px 0 0; color:#aeb9ad; font-size:10px; }
    @media(max-width:480px) { .tt-freshness-panel { right:10px; bottom:42px; width:calc(100vw - 20px); } }
    @media(prefers-reduced-motion:reduce) { .tt-freshness-secret { transition:none; } }
  `;
  document.head.appendChild(style);

  var host = document.querySelector('.footer-bottom') || document.querySelector('.sidebar-foot') || document.body;
  var trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'tt-freshness-secret';
  trigger.textContent = '✧';
  trigger.title = 'Secret site freshness check';
  trigger.setAttribute('aria-label', 'Open secret GitHub code freshness check');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'tt-freshness-panel');
  host.appendChild(trigger);

  var panel = document.createElement('section');
  panel.className = 'tt-freshness-panel';
  panel.id = 'tt-freshness-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', 'tt-freshness-title');
  panel.innerHTML = `
    <div class="tt-freshness-head">
      <div><div class="tt-freshness-kicker">Private site utility · source check</div><h2 class="tt-freshness-title" id="tt-freshness-title">GitHub code freshness</h2></div>
      <button type="button" class="tt-freshness-close" aria-label="Close status panel">×</button>
    </div>
    <p class="tt-freshness-status" aria-live="polite"><span class="tt-freshness-dot"></span><span class="tt-freshness-status-text">Not checked yet</span></p>
    <div class="tt-freshness-metrics">
      <div class="tt-freshness-metric"><small>Code age on main</small><strong class="tt-freshness-age">—</strong></div>
      <div class="tt-freshness-metric"><small>Last GitHub ping</small><strong class="tt-freshness-checked">Not yet</strong></div>
    </div>
    <p class="tt-freshness-detail tt-freshness-commit-date">Latest commit: not checked</p>
    <p class="tt-freshness-detail tt-freshness-sha">Commit: —</p>
    <div class="tt-freshness-actions">
      <button type="button" class="tt-freshness-refresh">↻ Ping GitHub</button>
      <a class="tt-freshness-commit tt-freshness-commit-link" href="https://github.com/${OWNER}/${REPO}/commits/${BRANCH}" target="_blank" rel="noopener">View main branch ↗</a>
    </div>
    <p class="tt-freshness-note">This checks the latest commit on GitHub’s <b>main</b> branch. It shows how recently the source code changed; it does not confirm that GitHub Pages has finished deploying that change.</p>
  `;
  document.body.appendChild(panel);

  var statusText = panel.querySelector('.tt-freshness-status-text');
  var statusDot = panel.querySelector('.tt-freshness-dot');
  var ageNode = panel.querySelector('.tt-freshness-age');
  var checkedNode = panel.querySelector('.tt-freshness-checked');
  var commitDateNode = panel.querySelector('.tt-freshness-commit-date');
  var shaNode = panel.querySelector('.tt-freshness-sha');
  var refreshButton = panel.querySelector('.tt-freshness-refresh');
  var commitLink = panel.querySelector('.tt-freshness-commit-link');
  var closeButton = panel.querySelector('.tt-freshness-close');

  function formatDate(date) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function ageLabel(date) {
    var seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (seconds < 60) return 'Just now';
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + 'm';
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + 'h ' + (minutes % 60) + 'm';
    var days = Math.floor(hours / 24);
    if (days < 30) return days + 'd ' + (hours % 24) + 'h';
    var months = Math.floor(days / 30);
    if (months < 12) return months + 'mo ' + (days % 30) + 'd';
    var years = Math.floor(months / 12);
    return years + 'y ' + (months % 12) + 'mo';
  }

  function paintAge() {
    if (commitDate) ageNode.textContent = ageLabel(commitDate);
    if (checkedAt) checkedNode.textContent = formatDate(checkedAt);
  }

  async function pingGitHub() {
    if (isChecking) return;
    isChecking = true;
    checkedAt = new Date();
    paintAge();
    statusDot.className = 'tt-freshness-dot';
    statusText.textContent = 'Contacting GitHub…';
    refreshButton.disabled = true;
    refreshButton.textContent = 'Checking…';

    var controller = new AbortController();
    var timeout = window.setTimeout(function () { controller.abort(); }, 12000);
    try {
      var requestUrl = API_URL + '?freshness_check=' + Date.now();
      var response = await fetch(requestUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
      });
      if (!response.ok) {
        var message = response.status === 403 ? 'GitHub rate limit reached. Try again later.' : 'GitHub returned HTTP ' + response.status + '.';
        throw new Error(message);
      }
      var data = await response.json();
      var rawDate = (data.commit && data.commit.committer && data.commit.committer.date) ||
                    (data.commit && data.commit.author && data.commit.author.date);
      var parsedDate = rawDate ? new Date(rawDate) : null;
      if (!parsedDate || Number.isNaN(parsedDate.getTime()) || !data.sha) {
        throw new Error('GitHub response did not include a usable commit date and SHA.');
      }
      commitDate = parsedDate;
      commitSha = data.sha;
      commitUrl = (data.html_url && /^https:\/\/github\.com\//i.test(data.html_url))
        ? data.html_url
        : 'https://github.com/' + OWNER + '/' + REPO + '/commit/' + commitSha;
      statusDot.className = 'tt-freshness-dot ok';
      statusText.textContent = 'GitHub responded · main branch checked';
      commitDateNode.textContent = 'Latest commit: ' + formatDate(commitDate);
      shaNode.textContent = 'Commit: ' + commitSha.slice(0, 7);
      commitLink.href = commitUrl;
      commitLink.textContent = 'View latest commit ↗';
      paintAge();
    } catch (error) {
      statusDot.className = 'tt-freshness-dot bad';
      statusText.textContent = error && error.name === 'AbortError' ? 'GitHub check timed out.' : (error.message || 'Could not contact GitHub.');
      commitDateNode.textContent = commitDate ? 'Last successful commit: ' + formatDate(commitDate) : 'Latest commit: unavailable';
      shaNode.textContent = commitSha ? 'Last known commit: ' + commitSha.slice(0, 7) : 'Commit: unavailable';
      if (commitDate) paintAge();
    } finally {
      window.clearTimeout(timeout);
      isChecking = false;
      refreshButton.disabled = false;
      refreshButton.textContent = '↻ Ping GitHub';
      checkedAt = new Date();
      paintAge();
    }
  }

  function openPanel() {
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    closeButton.focus();
    pingGitHub();
    if (ticker) window.clearInterval(ticker);
    ticker = window.setInterval(paintAge, 30000);
  }

  function closePanel() {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (ticker) { window.clearInterval(ticker); ticker = null; }
    trigger.focus();
  }

  trigger.addEventListener('click', function () {
    if (panel.hidden) openPanel(); else closePanel();
  });
  closeButton.addEventListener('click', closePanel);
  refreshButton.addEventListener('click', pingGitHub);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !panel.hidden) closePanel();
    // Optional secret keyboard shortcut: Alt + Shift + G.
    if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'g') {
      event.preventDefault();
      if (panel.hidden) openPanel(); else closePanel();
    }
  });
  document.addEventListener('click', function (event) {
    if (!panel.hidden && !panel.contains(event.target) && event.target !== trigger) closePanel();
  });
})();
