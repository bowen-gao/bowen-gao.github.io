(() => {
  const library = document.querySelector('.paper-library');
  const search = library.querySelector('.paper-search');
  const input = search.querySelector('input');
  const groups = Array.from(library.querySelectorAll('.paper-group'));
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[–‐‑]/g, '-');
  const papers = Array.from(library.querySelectorAll('.publication-entry'), entry => ({
    entry, text: normalize(entry.id.slice(6) + ' ' + entry.textContent)
  }));
  function filter() {
    const words = normalize(input.value.trim()).split(/\s+/);
    let count = 0;
    for (const {entry, text} of papers) {
      entry.hidden = !words.every(word => text.includes(word));
      if (!entry.hidden) count++;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('.publication-entry:not([hidden])');
    }
    search.querySelector('output').textContent = count ? count + (count === 1 ? ' paper' : ' papers') : 'No matches';
  }
  input.addEventListener('input', filter);
  // Keep section links usable even when a query has hidden their targets.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.hash.slice(1));
      if (target && library.contains(target)) {
        input.value = '';
        filter();
      }
    });
  });
  search.hidden = false;
  filter();
})();
