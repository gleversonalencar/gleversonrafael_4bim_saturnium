document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('galaxy-admin-form');
  const rows = document.getElementById('galaxy-admin-rows');
  const message = document.getElementById('galaxy-admin-message');
  const listMessage = document.getElementById('galaxy-admin-list-message');
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api = async (path, options = {}) => {
    const response = await window.saturniumFetch(path, {headers:{'Content-Type':'application/json'}, ...options});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'The request could not be completed.');
    return data;
  };
  async function loadGalaxies() {
    listMessage.textContent = 'Loading galaxies…';
    try {
      const term = document.getElementById('galaxy-admin-search').value.trim();
      const data = await api(`/galaxies/admin/all?q=${encodeURIComponent(term)}`);
      rows.innerHTML = data.galaxies.map(galaxy => `<tr><td>${galaxy.galaxy_id}</td><td>${escapeHTML(galaxy.name)}</td><td>${escapeHTML(galaxy.owner_id)}</td><td>${escapeHTML([galaxy.city,galaxy.region,galaxy.country].filter(Boolean).join(', '))}</td><td>${galaxy.is_public ? 'Public' : 'Private'}</td><td>${galaxy.member_count}</td><td>${galaxy.system_count}</td><td><div class="galaxy-row-actions"><button type="button" class="admin-table-action" data-edit="${galaxy.galaxy_id}">Edit</button><button type="button" class="admin-table-action delete" data-delete="${galaxy.galaxy_id}" data-name="${escapeHTML(galaxy.name)}">Delete</button></div></td></tr>`).join('');
      listMessage.textContent = `${data.galaxies.length} galaxies`;
    } catch (error) { rows.replaceChildren(); listMessage.textContent = error.message; }
  }
  function clearForm() { form.reset(); form.elements.galaxy_id.value = ''; form.elements.is_public.checked = true; document.getElementById('galaxy-admin-title').textContent = 'Create galaxy'; message.textContent = ''; }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.is_public = form.elements.is_public.checked;
    const id = data.galaxy_id; delete data.galaxy_id;
    try {
      await api(id ? `/galaxies/admin/${id}` : '/galaxies/admin', {method:id?'PUT':'POST',body:JSON.stringify(data)});
      clearForm(); await loadGalaxies(); message.textContent = 'Galaxy saved.';
    } catch (error) { message.textContent = error.message; }
  });
  rows.addEventListener('click', async event => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-delete]');
    if (edit) {
      try {
        const {galaxy} = await api(`/galaxies/admin/${edit.dataset.edit}`);
        form.elements.galaxy_id.value = galaxy.galaxy_id; form.elements.owner_id.value = galaxy.owner_id;
        form.elements.name.value = galaxy.name; form.elements.description.value = galaxy.description || '';
        form.elements.country.value = galaxy.country || ''; form.elements.region.value = galaxy.region || '';
        form.elements.city.value = galaxy.city || ''; form.elements.is_public.checked = galaxy.is_public;
        document.getElementById('galaxy-admin-title').textContent = `Edit ${galaxy.name}`;
        message.textContent = '';
      } catch (error) { message.textContent = error.message; }
    } else if (remove && window.confirm(`Delete “${remove.dataset.name}” and its systems, members, and content links?`)) {
      try { await api(`/galaxies/admin/${remove.dataset.delete}`, {method:'DELETE'}); clearForm(); await loadGalaxies(); }
      catch (error) { listMessage.textContent = error.message; }
    }
  });
  document.getElementById('reset-galaxy-form').addEventListener('click', clearForm);
  document.getElementById('refresh-galaxies').addEventListener('click', loadGalaxies);
  let timer; document.getElementById('galaxy-admin-search').addEventListener('input', () => {clearTimeout(timer); timer=setTimeout(loadGalaxies,200);});
  loadGalaxies();
});
