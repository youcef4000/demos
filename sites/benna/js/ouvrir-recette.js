(() => {
  const id = document.body.dataset.recette;
  if (!/^[a-z0-9-]+$/.test(id)) return;
  const params = new URLSearchParams(location.search);
  const route = params.get('mode') === 'guide' ? 'cuisine' : 'r';
  params.delete('mode');
  const destination = new URL('../../', location.href);
  destination.hash = `/${route}/${id}${params.size ? '?' + params.toString() : ''}`;
  location.replace(destination);
})();
