'use strict';
function revealSection() {
  let target;
  try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; }
  if (!target) return;
  let expanded = false;
  for (let node = target; node; node = node.parentElement) {
    if (node.tagName === 'DETAILS' && !node.open) {
      node.open = true;
      expanded = true;
    }
  }
  if (expanded) target.scrollIntoView();
}
window.addEventListener('hashchange', revealSection);
revealSection();
for (const group of document.querySelectorAll('[data-country-share]')) {
  const button = group.querySelector('button');
  const anchor = group.querySelector('[data-country-permalink]');
  const status = group.querySelector('[role="status"]');
  const nl = document.documentElement.lang === 'nl';
  // Keep navigation inside the open preview; copying a heading's link should
  // give the recipient the public edition even when the sender opened a file.
  for (const headingLink of document.querySelectorAll('main a.heading-link[href^="#"]')) {
    const fragment = headingLink.hash;
    headingLink.href = anchor.href + fragment;
    const heading = headingLink.parentElement;
    if (heading.matches('h1,h2,h3,h4,h5,h6,summary,legend')) {
      const title = heading.textContent.replace(/\s*#\s*$/, '').trim();
      headingLink.setAttribute('aria-label', (nl ? 'Permanente link naar ' : 'Permanent link to ') + title);
    }
    headingLink.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (location.href.split('#')[0] === anchor.href) return;
      event.preventDefault();
      if (location.hash === fragment) {
        revealSection();
        document.getElementById(decodeURIComponent(fragment.slice(1)))?.scrollIntoView();
      } else {
        location.hash = fragment;
      }
    });
  }
  button.hidden = false;
  anchor.hidden = true;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(anchor.href);
      status.textContent = nl ? 'Landenlink gekopieerd.' : 'Country link copied.';
    } catch {
      anchor.hidden = false;
      anchor.textContent = anchor.href;
      anchor.focus();
      const range = document.createRange();
      range.selectNodeContents(anchor);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = nl ? 'Kopieer de geselecteerde link.' : 'Copy the selected link.';
    }
  });
}
