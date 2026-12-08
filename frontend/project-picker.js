(() => {
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  window.bindProjectPicker = async (root, initialIds = [], pickerOptions = {}) => {
    const selected = new Set(initialIds.map(Number));
    const knownProjects = new Map();
    root.innerHTML = '<div class="project-picker-chips" aria-live="polite"></div><input class="project-picker-input" type="search" autocomplete="off" placeholder="Search your projects…" aria-label="Search projects you belong to"><div class="project-picker-results" role="listbox" hidden></div><p class="project-picker-message" role="status"></p>';
    const chips = root.querySelector('.project-picker-chips');
    const input = root.querySelector('.project-picker-input');
    const results = root.querySelector('.project-picker-results');
    const message = root.querySelector('.project-picker-message');
    let timer;
    let planetname = '';
    const customEndpoint = typeof pickerOptions.endpoint === 'function';
    const projectsUrl = (term = '') => customEndpoint
      ? `${pickerOptions.endpoint(planetname)}${term ? `?q=${encodeURIComponent(term)}` : ''}`
      : `/projects/mine${term ? `?q=${encodeURIComponent(term)}` : ''}`;

    const renderChips = () => {
      chips.innerHTML = '';
      for (const id of selected) {
        const project = knownProjects.get(id);
        if (!project) continue;
        const chip = document.createElement('span'); chip.className = 'project-picker-chip';
        const name = document.createElement('span'); name.textContent = project.title;
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${project.title}`);
        remove.addEventListener('click', () => { selected.delete(id); renderChips(); search(); });
        chip.append(name, remove); chips.append(chip);
      }
    };

    async function search() {
      const term = input.value.trim();
      try {
        if (customEndpoint && !planetname) { results.hidden = true; return; }
        const response = await window.saturniumFetch(projectsUrl(term));
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not search your projects.');
        results.innerHTML = '';
        const available = data.projects.filter(project => !selected.has(Number(project.project_id)));
        available.forEach(project => {
          const id = Number(project.project_id); knownProjects.set(id, project);
          const option = document.createElement('button'); option.type = 'button'; option.className = 'project-picker-option'; option.setAttribute('role', 'option');
          option.innerHTML = `<span class="project-picker-option-icon">${project.icon_id ? `<img src="${escapeHTML(window.SATURNIUM_API_ORIGIN)}/images/projects/${encodeURIComponent(project.icon_id)}" alt="">` : '🚀'}</span><span><strong>${escapeHTML(project.title)}</strong><small>by ${escapeHTML(project.owner_name || project.owner_id)}</small></span>`;
          option.addEventListener('click', () => { selected.add(id); input.value = ''; results.hidden = true; message.textContent = ''; renderChips(); input.focus(); });
          results.append(option);
        });
        if (!available.length) { const empty = document.createElement('p'); empty.className = 'project-picker-empty'; empty.textContent = term ? 'No matching projects you belong to.' : 'You do not belong to any projects yet.'; results.append(empty); }
        results.hidden = false;
        message.textContent = '';
      } catch (error) { results.hidden = true; message.textContent = error.message; }
    }

    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 180); });
    input.addEventListener('focus', () => { if (input.value.trim()) search(); });
    root.addEventListener('focusout', () => setTimeout(() => { if (!root.contains(document.activeElement)) results.hidden = true; }, 0));
    if (!customEndpoint) {
      try {
        const response = await window.saturniumFetch('/projects/mine');
        if (response.ok) (await response.json()).projects.forEach(project => knownProjects.set(Number(project.project_id), project));
        renderChips();
      } catch (error) { message.textContent = error.message || 'Could not load your projects.'; }
    }
    return {
      getSelectedIds: () => [...selected],
      setSelectedIds: ids => { selected.clear(); ids.map(Number).forEach(id => selected.add(id)); renderChips(); },
      setPlanet: async value => { planetname = String(value || '').trim(); selected.clear(); knownProjects.clear(); input.value = ''; results.hidden = true; renderChips(); if (customEndpoint && planetname) { const response = await window.saturniumFetch(projectsUrl()); if (response.ok) (await response.json()).projects.forEach(project => knownProjects.set(Number(project.project_id), project)); renderChips(); } },
      clear: () => { selected.clear(); renderChips(); input.value = ''; results.hidden = true; },
      setDisabled: disabled => { input.disabled = disabled; root.querySelectorAll('.project-picker-chip button').forEach(button => { button.disabled = disabled; }); root.classList.toggle('is-disabled', disabled); },
      search
    };
  };
})();
