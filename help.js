(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const form = $('help-form');
  if (!form) return;
  const support = window.TRAIL_TERRAIN_SUPPORT || {};
  const supportEmail = String(support.email || '').trim();
  const validSupportEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail);
  let preparedReport = '';

  if (!validSupportEmail) $('support-setup-notice').hidden = false;

  // Product cards can send shoppers here with the exact item and seller URL prefilled.
  const query = new URLSearchParams(window.location.search);
  const prefilledProduct = (query.get('product') || '').slice(0, 140);
  const prefilledType = query.get('type') || '';
  const prefilledURL = query.get('url') || '';
  if (prefilledProduct) $('help-product').value = prefilledProduct;
  if ([...$('help-type').options].some((option) => option.value === prefilledType)) $('help-type').value = prefilledType;
  if (prefilledURL) {
    try { if (new URL(prefilledURL).protocol === 'https:') $('help-url').value = prefilledURL.slice(0, 500); } catch { /* Ignore malformed query values. */ }
  }
  $('help-details').addEventListener('input', () => {
    $('help-char-count').textContent = `${$('help-details').value.length} / 3000`;
  });

  function escapeMail(value) { return String(value || '').replace(/[\r\n]/g, ' ').trim(); }
  function makeReference() {
    const date = new Date();
    const datePart = `${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}`;
    const random = window.crypto?.getRandomValues ? Array.from(window.crypto.getRandomValues(new Uint8Array(3)), (n) => n.toString(16).padStart(2,'0')).join('').toUpperCase() : Math.random().toString(36).slice(2,8).toUpperCase();
    return `TT-${datePart}-${random}`;
  }
  function downloadReport() {
    const blob = new Blob([preparedReport], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${$('complaint-reference').textContent.toLowerCase()}.txt`;
    document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const pageUrl = $('help-url').value.trim();
    if (pageUrl) { try { if (new URL(pageUrl).protocol !== 'https:') throw new Error(); } catch { $('help-url').setCustomValidity('Enter a valid HTTPS page URL.'); $('help-url').reportValidity(); $('help-url').setCustomValidity(''); return; } }
    const reference = makeReference();
    const fields = {
      'Reference': reference,
      'Submitted (local device time)': new Date().toLocaleString(),
      'Name': escapeMail($('help-name').value),
      'Reply email': escapeMail($('help-email').value),
      'Topic': escapeMail($('help-type').value),
      'Product': escapeMail($('help-product').value) || 'Not provided',
      'Earlier site report reference': escapeMail($('help-reference').value) || 'Not provided',
      'Page URL': escapeMail($('help-url').value) || 'Not provided',
      'Details': $('help-details').value.trim()
    };
    preparedReport = `TRAIL & TERRAIN — HELP / COMPLAINT REPORT\n${'='.repeat(48)}\n\n${Object.entries(fields).map(([key, value]) => `${key}:\n${value}\n`).join('\n')}\n\nThis report was prepared in the visitor's browser. It is not proof of delivery.\n`;
    $('complaint-reference').textContent = reference;
    const result = $('complaint-result');
    const emailLink = $('email-complaint');
    if (validSupportEmail) {
      const subject = `[${reference}] ${fields.Topic}`;
      const body = preparedReport;
      emailLink.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      emailLink.hidden = false;
      $('complaint-status').textContent = 'Your report is ready. Choose “Email support” to open your email app, review the message and press Send.';
      $('send-reminder').textContent = 'The report is not sent until you press Send in your email app. Keep the downloaded copy for your records.';
    } else {
      emailLink.hidden = true;
      $('complaint-status').textContent = 'Your report has been prepared on this device, but the site owner has not configured a support inbox. Use Copy report or Download copy to keep it. Nothing has been sent.';
      $('send-reminder').textContent = 'The site owner must add a public support email in support-config.js and republish this site before email complaints can be addressed to Trail & Terrain.';
    }
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  $('copy-complaint').addEventListener('click', async () => {
    if (!preparedReport) return;
    try {
      await navigator.clipboard.writeText(preparedReport);
      $('copy-complaint').textContent = 'Copied ✓';
    } catch {
      const area = document.createElement('textarea');
      area.value = preparedReport; area.setAttribute('readonly', '');
      area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.append(area); area.select();
      const copied = document.execCommand('copy'); area.remove();
      $('copy-complaint').textContent = copied ? 'Copied ✓' : 'Select and copy from downloaded report';
    }
  });
  $('download-complaint').addEventListener('click', downloadReport);
})();
