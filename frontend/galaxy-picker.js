(() => {
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[character]));

  window.bindGalaxyPicker = async (root, initialSelections = [], pickerOptions = {}) => {
    const selected = new Map();
    const catalog = new Map();
    root.innerHTML = '<div class="galaxy-picker-chips" aria-live="polite"></div><input class="galaxy-picker-input" type="search" autocomplete="off" placeholder="Search galaxies you belong to…" aria-label="Search galaxies you belong to"><div class="galaxy-picker-results" role="listbox" hidden></div><p class="galaxy-picker-message" role="status"></p>';
    const chips = root.querySelector('.galaxy-picker-chips');
    const input = root.querySelector('.galaxy-picker-input');
    const results = root.querySelector('.galaxy-picker-results');
    const message = root.querySelector('.galaxy-picker-message');
    let timer;
    let planetname = '';
    const customEndpoint = typeof pickerOptions.endpoint === 'function';
    const associationsUrl = (planet, query = '') => `${customEndpoint ? pickerOptions.endpoint(planet) : '/galaxies/eligible'}${query ? `?q=${encodeURIComponent(query)}` : ''}`;

    const renderChips = () => {
      chips.replaceChildren();
      for (const [id, selection] of selected) {
        const galaxy = catalog.get(id) || { name: `Galaxy ${id}`, systems: [] };
        const chip = document.createElement('span'); chip.className = 'galaxy-picker-chip';
        const title = document.createElement('strong'); title.textContent = galaxy.name;
        const systemSelect = document.createElement('select'); systemSelect.setAttribute('aria-label', `Choose a system in ${galaxy.name}`);
        const galaxyOnly = document.createElement('option'); galaxyOnly.value = ''; galaxyOnly.textContent = 'Galaxy only'; systemSelect.append(galaxyOnly);
        galaxy.systems.forEach(system => { const option = document.createElement('option'); option.value = system.system_id; option.textContent = system.name; systemSelect.append(option); });
        systemSelect.value = selection.system_id ? String(selection.system_id) : '';
        systemSelect.addEventListener('change', () => { selection.system_id = systemSelect.value ? Number(systemSelect.value) : null; });
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${galaxy.name}`);
        remove.addEventListener('click', () => { selected.delete(id); renderChips(); });
        chip.append(title, systemSelect, remove); chips.append(chip);
      }
    };

    async function search() {
      try {
        if (customEndpoint && !planetname) { results.hidden = true; return; }
        const response = await window.saturniumFetch(associationsUrl(planetname,input.value.trim()));
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not search galaxies.');
        results.replaceChildren();
        const available = data.galaxies.filter(galaxy => !selected.has(Number(galaxy.galaxy_id)));
        available.forEach(galaxy => {
          const id = Number(galaxy.galaxy_id); catalog.set(id, galaxy);
          const option = document.createElement('button'); option.type = 'button'; option.className = 'galaxy-picker-option'; option.setAttribute('role','option');
          option.innerHTML = `<span class="galaxy-picker-orbit" aria-hidden="true">✧</span><span><strong>${escapeHTML(galaxy.name)}</strong><small>${escapeHTML([galaxy.owner_id, galaxy.systems.length ? `${galaxy.systems.length} systems` : 'No systems yet'].join(' · '))}</small></span>`;
          option.addEventListener('click', () => { selected.set(id,{galaxy_id:id,system_id:null}); input.value=''; results.hidden=true; renderChips(); input.focus(); });
          results.append(option);
        });
        if (!available.length) { const empty=document.createElement('p'); empty.className='galaxy-picker-empty'; empty.textContent=input.value.trim() ? 'No matching galaxies you belong to.' : 'Join a galaxy before adding your work to one.'; results.append(empty); }
        results.hidden=false; message.textContent='';
      } catch (error) { results.hidden=true; message.textContent=error.message || 'Could not search galaxies.'; }
    }

    input.addEventListener('input', () => { clearTimeout(timer); timer=setTimeout(search,180); });
    input.addEventListener('focus', () => { if (input.value.trim()) search(); });
    root.addEventListener('focusout', () => setTimeout(() => { if (!root.contains(document.activeElement)) results.hidden=true; },0));
    if (!customEndpoint) {
      try { const response=await window.saturniumFetch('/galaxies/eligible'); if(response.ok)(await response.json()).galaxies.forEach(galaxy=>catalog.set(Number(galaxy.galaxy_id),galaxy)); }
      catch { message.textContent='Galaxy options are unavailable right now.'; }
    }
    initialSelections.forEach(item=>selected.set(Number(item.galaxy_id),{galaxy_id:Number(item.galaxy_id),system_id:item.system_id ? Number(item.system_id) : null}));
    renderChips();
    return {
      getSelections:()=>[...selected.values()],
      setPlanet:async value=>{planetname=String(value||'').trim();selected.clear();catalog.clear();input.value='';results.hidden=true;renderChips();if(customEndpoint&&planetname){const response=await window.saturniumFetch(associationsUrl(planetname));if(response.ok)(await response.json()).galaxies.forEach(galaxy=>catalog.set(Number(galaxy.galaxy_id),galaxy));}},
      setSelections:selections=>{selected.clear();(selections||[]).forEach(item=>selected.set(Number(item.galaxy_id),{galaxy_id:Number(item.galaxy_id),system_id:item.system_id?Number(item.system_id):null}));renderChips();},
      clear:()=>{selected.clear();input.value='';results.hidden=true;renderChips();},
      setDisabled:disabled=>{input.disabled=disabled;root.querySelectorAll('button,select').forEach(control=>control.disabled=disabled);root.classList.toggle('is-disabled',disabled);}
    };
  };
})();
