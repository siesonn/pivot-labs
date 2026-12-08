/* "Share this tool" block above Related tools on every tool page.
   The block starts hidden in the page and is shown here, so there is no dead button without script.
   It always shares the page's canonical address, never window.location. */
(function () {
  'use strict';

  const block = document.querySelector('.share-tool');
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!block || !canonical) return;

  const url = canonical.href;
  const button = block.querySelector('button');
  const status = block.querySelector('[aria-live]');
  const field = block.querySelector('input');
  const label = button.textContent;
  let timer;

  function copied() {
    field.hidden = true;
    button.textContent = 'Link copied';
    status.textContent = 'Link copied';
    clearTimeout(timer);
    timer = setTimeout(function () {
      button.textContent = label;
      status.textContent = '';
    }, 2000);
  }

  // Clipboard not available: show the address, already selected, to copy by hand.
  function showField() {
    field.value = url;
    field.hidden = false;
    field.focus();
    field.setSelectionRange(0, url.length);
  }

  function copy() {
    if (!navigator.clipboard) return showField();
    navigator.clipboard.writeText(url).then(copied, showField);
  }

  button.addEventListener('click', function () {
    // Share sheet on phones and iPads (touch is the main pointer) only. Computers always copy.
    if (!navigator.share || !window.matchMedia('(pointer: coarse)').matches) return copy();
    navigator.share({ title: document.title, url: url }).catch(function (error) {
      // AbortError means the person closed the share sheet, so do nothing.
      if (error.name !== 'AbortError') copy();
    });
  });

  block.hidden = false;
})();
