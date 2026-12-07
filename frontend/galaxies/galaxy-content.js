(() => {
  const escapeHtml = value => String(value ?? '').replace(/[&<>"\']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const kind = params.get('kind') === 'projects' ? 'projects' : 'discoveries';
    const systemId = params.get('system');
    const planetId = params.get('planet');
    const title = document.getElementById('galaxy-content-title');
    const eyebrow = document.getElementById('galaxy-content-eyebrow');
    const message = document.getElementById('galaxy-content-message');
    const feed = document.getElementById('galaxy-discoveries');
    const projects = document.getElementById('galaxy-projects');
    if (!id) { title.textContent='Galaxy not found'; message.hidden=false; message.textContent='A galaxy ID is required.'; return; }
    title.textContent=kind==='projects'?'Projects':'Discoveries';
    eyebrow.textContent='Galaxy';
    feed.hidden=kind!=='discoveries';projects.hidden=kind!=='projects';
    try {
      const endpoint=systemId?`/galaxies/${encodeURIComponent(id)}/systems/${encodeURIComponent(systemId)}${planetId?`?planet=${encodeURIComponent(planetId)}`:''}`:`/galaxies/${encodeURIComponent(id)}`;
      const response=await window.saturniumFetch(endpoint);
      const data=await response.json();if(!response.ok)throw new Error(data.message||'Could not load this galaxy.');
      const galaxy=data.galaxy;
      const container=systemId?data.system:null;
      const containerName=container?.name||galaxy?.name||'Galaxy';
      document.title=`${kind==='projects'?'Projects':'Discoveries'} · ${containerName} · Saturnium`;
      title.textContent=`${kind==='projects'?'Projects':'Discoveries'} in ${containerName}`;
      eyebrow.textContent=systemId?`${galaxy?.name||container?.galaxy_name||'Galaxy'} · System`:`${galaxy.is_public?'Public':'Private'} galaxy`;
      const backLink=document.getElementById('galaxy-content-back');
      backLink.href=systemId?`system.html?galaxy=${encodeURIComponent(id)}&system=${encodeURIComponent(systemId)}`:`view.html?id=${encodeURIComponent(id)}`;
      backLink.textContent=systemId?'← System':'← Galaxy';
      if(kind==='discoveries') renderDiscoveries(planetId?(data.discoveries||[]).filter(item=>item.planetname===planetId):(data.discoveries||[]));
      else renderProjects(data.projects||[]);
    } catch(error) { message.hidden=false; message.textContent=error.message; }
    function renderDiscoveries(rows) {
      message.textContent=rows.length?'':`No discoveries have been shared in this ${systemId?'system':'galaxy'} yet.`;message.hidden=rows.length>0;
      const fallback=`${window.SATURNIUM_API_ORIGIN}/images/default-avatar.jpg`;
      const defaultAvatar=`${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
      feed.innerHTML=rows.map(item=>{
        const author=escapeHtml(item.planetname||'anonymous'),caption=escapeHtml(item.caption||'');
        const image=`${window.SATURNIUM_API_ORIGIN}/images/${encodeURIComponent(item.img_id)}.png`;
        const avatar=item.user_icon?`${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(item.user_icon)}.png`:defaultAvatar;
        return `<article class="discovery-card" data-discovery-id="${item.discovery_id}" data-caption="${caption}" data-image-url="${image}" data-owner="${Boolean(item.is_owner)}" data-author="${author}"><header class="discovery-header"><img src="${avatar}" alt="" class="discovery-avatar" onerror="this.onerror=null;this.src='${defaultAvatar}'"><a class="discovery-planetname" href="../profile/profile.html?planet=${encodeURIComponent(item.planetname||'')}">${author}</a>${item.is_owner?`<button class="discovery-settings-trigger" type="button" aria-label="Discovery settings" data-edit-discovery="${item.discovery_id}">⚙</button>`:''}</header><div class="discovery-image-container"><img src="${image}" alt="Discovery" class="discovery-image" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${fallback}'"></div><div class="discovery-caption-container"><a class="discovery-caption-planetname" href="../profile/profile.html?planet=${encodeURIComponent(item.planetname||'')}">${author}</a><span class="discovery-caption-text">${caption}</span></div></article>`;
      }).join('');
    }
    function renderProjects(rows) {
      message.textContent=rows.length?'':(systemId?(planetId?'This planet has no projects in this system yet.':'No projects have been shared in this system yet.'):'No projects have been shared in this galaxy yet.');message.hidden=rows.length>0;
      projects.innerHTML=rows.map(item=>{
        const cover=item.cover_id?`${window.SATURNIUM_API_ORIGIN}/images/projects/${encodeURIComponent(item.cover_id)}`:'';
        const icon=item.icon_id?`${window.SATURNIUM_API_ORIGIN}/images/projects/${encodeURIComponent(item.icon_id)}`:'';
        return `<a class="galaxy-project-card" href="../projects/project.html?id=${encodeURIComponent(item.project_id)}"><div class="galaxy-project-cover" ${cover?`style="background-image:url('${cover}')"`:''}><span class="galaxy-project-icon" ${icon?`style="background-image:url('${icon}')"`:''}></span></div><div class="galaxy-project-info"><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.description||'Research project shared with this galaxy.')}</p><div class="galaxy-project-meta">By ${escapeHtml(item.owner_name||item.owner_id)}${item.system_name?` · ${escapeHtml(item.system_name)}`:''}</div></div></a>`;
      }).join('');
    }
  });
})();
