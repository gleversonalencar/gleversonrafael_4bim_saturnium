(() => {
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const imageUrl = (id, kind) => id ? `${window.SATURNIUM_API_ORIGIN}/images/projects/${encodeURIComponent(id)}` : '';
  const page = document.body.dataset.page;
  let currentUser;
  let currentProject;
  let searchTimer;
  let galaxyPicker;

  document.addEventListener('DOMContentLoaded', async () => {
    if (page === 'mine') {
      document.getElementById('project-search').addEventListener('input', () => {
        clearTimeout(searchTimer); searchTimer = setTimeout(loadProjectCards, 180);
      });
    }
    if (page === 'mine') document.getElementById('create-project').addEventListener('click', () => openEditor());
    if (page === 'browse' || page === 'mine') await loadProjectCards();
    if (page === 'detail') await loadProjectDetail();
    if (page === 'detail') window.addEventListener('saturnium:discovery-updated', loadProjectDetail);
    if (page === 'mine' || page === 'detail') await bindEditor();
  });

  async function jsonRequest(path, options = {}) {
    const response = await window.saturniumFetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || 'Something went wrong. Please try again.');
    return result;
  }

  async function getUser() {
    if (!currentUser) currentUser = (await jsonRequest('/auth/me')).user;
    return currentUser;
  }

  async function loadProjectCards() {
    const grid = document.getElementById('project-grid');
    const message = document.getElementById('page-message');
    const search = document.getElementById('project-search')?.value.trim() || '';
    grid.innerHTML = '<p class="empty-state">Finding projects…</p>';
    try {
      const endpoint = page === 'mine' ? `/projects/mine?q=${encodeURIComponent(search)}` : '/projects';
      const data = await jsonRequest(endpoint);
      const projects = data.projects;
      if (page === 'mine') renderInbox(data.invitations || [], data.requests || []);
      if (!projects.length) {
        const emptyTitle = page === 'mine' ? (search ? 'No matching projects' : 'Your project space is ready') : 'No projects have been shared yet';
        const emptyDescription = page === 'mine'
          ? (search ? 'Try another project name or team member.' : 'Create a project to share your research and bring collaborators together.')
          : 'Projects will appear here as researchers share their work.';
        grid.innerHTML = `<div class="empty-state"><span class="empty-orbit" aria-hidden="true">✦</span><h2>${emptyTitle}</h2><p>${emptyDescription}</p></div>`;
        return;
      }
      grid.innerHTML = projects.map(projectCard).join('');
      projects.forEach((project, index) => {
        if (project.is_owner) return;
        const button = createProjectFollowButton(project);
        grid.querySelectorAll('.project-card')[index]?.append(button);
      });
      grid.querySelectorAll('[data-manage-project]').forEach(button => button.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation(); openEditor(Number(button.dataset.manageProject));
      }));
    } catch (error) { message.textContent = error.message; grid.innerHTML = ''; }
  }

  function projectCard(project) {
    const cover = imageUrl(project.cover_id, 'cover');
    const icon = imageUrl(project.icon_id, 'icon');
    const canEdit = page === 'mine' && project.can_edit;
    return `<article class="project-card"><a class="project-card-link" href="project.html?id=${encodeURIComponent(project.project_id)}" aria-label="Open ${escapeHtml(project.title)}">
      <div class="project-card-cover" ${cover ? `style="background-image:url('${cover}')"` : ''}><span class="project-card-icon" ${icon ? `style="background-image:url('${icon}')"` : ''} aria-hidden="true">${icon ? '' : '🚀'}</span></div>
      <div class="project-card-content"><div class="project-card-meta"><span>${escapeHtml(project.owner_name)}</span><span>${project.member_count} ${project.member_count === 1 ? 'member' : 'members'}</span></div><h2>${escapeHtml(project.title)}</h2><p>${escapeHtml(project.description || 'A new research project is taking shape.')}</p></div></a>
      ${canEdit ? `<button class="card-manage" type="button" data-manage-project="${project.project_id}" aria-label="Manage ${escapeHtml(project.title)}" title="Manage project">⚙</button>` : ''}</article>`;
  }

  async function toggleProjectFollow(button) {
    button.disabled = true;
    try {
      const result = await jsonRequest(`/projects/${encodeURIComponent(button.dataset.followProject)}/follow`, { method: 'PUT' });
      button.setAttribute('aria-pressed', String(Boolean(result.following)));
      button.textContent = result.following ? 'Following' : 'Follow project';
    } catch (error) {
      const message = document.getElementById('page-message');
      if (message) message.textContent = error.message;
      else button.title = error.message;
    } finally { button.disabled = false; }
  }

  function createProjectFollowButton(project, extraClass = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `project-follow-button ${extraClass}`.trim();
    button.dataset.followProject = project.project_id;
    button.setAttribute('aria-pressed', String(Boolean(project.is_following)));
    button.textContent = project.is_following ? 'Following' : 'Follow project';
    button.addEventListener('click', () => toggleProjectFollow(button));
    return button;
  }

  function renderInbox(invitations, requests) {
    const inbox = document.getElementById('project-inbox');
    if (!invitations.length && !requests.length) { inbox.hidden = true; inbox.innerHTML = ''; return; }
    inbox.hidden = false;
    inbox.innerHTML = `<div class="inbox-heading"><div><p class="eyebrow">Team activity</p><h2>Invitations and requests</h2></div></div>
      ${invitations.map(project => `<article class="inbox-item"><div class="inbox-copy"><strong>${escapeHtml(project.title)}</strong><span>Invitation from ${escapeHtml(project.owner_name)} (@${escapeHtml(project.owner_id)})</span></div><a class="quiet-button" href="project.html?id=${project.project_id}">View project</a><button class="quiet-button" data-inbox-action="decline" data-project="${project.project_id}">Decline</button><button class="primary-link" data-inbox-action="accept" data-project="${project.project_id}">Accept invitation</button></article>`).join('')}
      ${requests.map(project => `<article class="inbox-item"><div class="inbox-copy"><strong>${escapeHtml(project.title)}</strong><span>Your request to join is waiting for ${escapeHtml(project.owner_name)}.</span></div><a class="quiet-button" href="project.html?id=${project.project_id}">View project</a><span class="pending-label">Pending</span></article>`).join('')}`;
    inbox.querySelectorAll('[data-inbox-action]').forEach(button => button.addEventListener('click', async () => {
      button.disabled = true;
      try { await jsonRequest(`/projects/${button.dataset.project}/membership`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: button.dataset.inboxAction }) }); await loadProjectCards(); }
      catch (error) { document.getElementById('page-message').textContent = error.message; button.disabled = false; }
    }));
  }

  async function loadProjectDetail() {
    const shell = document.getElementById('project-detail');
    const id = new URLSearchParams(location.search).get('id');
    if (!id) { shell.innerHTML = '<p class="page-message">Project not found. <a href="projects.html">Browse projects</a></p>'; return; }
    try {
      await getUser();
      const data = await jsonRequest(`/projects/${encodeURIComponent(id)}`);
      currentProject = data;
      renderProjectDetail(data);
      bindMembership(data);
    } catch (error) { shell.innerHTML = `<p class="page-message">${escapeHtml(error.message)} <a href="projects.html">Browse projects</a></p>`; }
  }

  function renderProjectDetail(data) {
    const shell = document.getElementById('project-detail');
    const { project, members, discoveries: linked, requests } = data;
    const cover = imageUrl(project.cover_id, 'cover'); const icon = imageUrl(project.icon_id, 'icon');
    const ownMember = members.find(member => member.planet_id === currentUser.unique_planetname);
    const accepted = members.filter(member => member.status === 'accepted');
    const memberRows = accepted.map(member => `<div class="member-chip"><span class="member-avatar" ${member.user_icon ? `style="background-image:url('${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(member.user_icon)}.png')"` : ''}></span><span><strong>${escapeHtml(member.planet_name)}</strong><small>@${escapeHtml(member.planet_id)}${member.planet_id === project.owner_id ? ' · Owner' : ''}</small></span>${project.is_owner && member.planet_id !== project.owner_id ? `<button class="text-action danger" data-member-action="remove" data-member="${escapeHtml(member.planet_id)}">Remove</button>` : ''}</div>`).join('');
    const statusActions = ownMember?.status === 'invited'
      ? '<div class="membership-actions"><span>You are invited to collaborate.</span><button class="primary-link" data-member-action="accept">Accept invitation</button><button class="quiet-button" data-member-action="decline">Decline</button></div>'
      : ownMember?.status === 'requested'
        ? '<div class="membership-actions"><span>Your request is waiting for the owner.</span><button class="quiet-button" data-member-action="decline">Cancel request</button></div>'
        : !project.can_edit && project.owner_id !== currentUser.unique_planetname
          ? '<button class="primary-link" data-member-action="request">Request to join</button>' : '';
    const inviteForm = project.is_owner ? `<form class="invite-form" id="invite-form"><label>Invite a planet<input name="planetname" maxlength="64" placeholder="uniqueplanetname" required></label><button class="primary-link" type="submit">Send invite</button></form>` : '';
    const requestRows = project.is_owner && requests.length ? `<section class="request-list"><h3>Join requests</h3>${requests.map(request => `<div class="request-row"><span><strong>${escapeHtml(request.planet_name)}</strong><small>@${escapeHtml(request.planet_id)}</small></span><button class="primary-link compact" data-member-action="approve" data-member="${escapeHtml(request.planet_id)}">Accept</button><button class="quiet-button compact" data-member-action="decline" data-member="${escapeHtml(request.planet_id)}">Decline</button></div>`).join('')}</section>` : '';
    shell.innerHTML = `<section class="project-hero" ${cover ? `style="background-image:linear-gradient(90deg,rgba(7,16,35,.82),rgba(7,16,35,.18)),url('${cover}')"` : ''}>
      ${project.can_edit ? '<button class="hero-settings" id="manage-project" type="button" aria-label="Manage project" title="Manage project">⚙</button>' : ''}
      <div class="hero-identity"><span class="hero-icon" ${icon ? `style="background-image:url('${icon}')"` : ''} aria-hidden="true">${icon ? '' : '🚀'}</span><div><p class="eyebrow">Research project</p><h1>${escapeHtml(project.title)}</h1><p class="hero-owner">Created by ${escapeHtml(project.owner_name)} <span>·</span> Started ${new Date(project.created_at).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}</p></div></div>
    </section>
    <section class="project-overview"><div class="project-about"><p class="eyebrow">About this project</p><p>${escapeHtml(project.description || 'The project team has not added a description yet.')}</p></div><aside class="team-panel"><div class="team-heading"><div><p class="eyebrow">Research team</p><h2>${accepted.length} ${accepted.length === 1 ? 'member' : 'members'}</h2></div><span class="team-mark" aria-hidden="true">✦</span></div><div class="member-list">${memberRows}</div>${statusActions}${inviteForm}${requestRows}<p class="form-message" id="membership-message" role="status"></p></aside></section>
    <section class="project-discoveries"><div class="timeline-heading"><div><p class="eyebrow">Research log</p><h2>Discoveries</h2></div><span>${linked.length} ${linked.length === 1 ? 'update' : 'updates'}</span></div><div class="project-discovery-feed">${linked.length ? linked.map(discoveryCard).join('') : '<p class="empty-state">Discoveries linked to this project will appear here as a dated research log.</p>'}</div></section>`;
    if (!project.is_owner) shell.querySelector('.project-hero')?.append(createProjectFollowButton(project, 'project-follow-hero'));
    document.getElementById('manage-project')?.addEventListener('click', () => openEditor(project.project_id));
  }

  function discoveryCard(discovery) {
    const url = `${window.SATURNIUM_API_ORIGIN}/images/${encodeURIComponent(discovery.img_id)}.png`;
    const avatar = discovery.user_icon ? `${window.SATURNIUM_API_ORIGIN}/user_icons/${encodeURIComponent(discovery.user_icon)}.png` : `${window.SATURNIUM_API_ORIGIN}/user_icons/default-avatar.jpg`;
    return `<article class="project-discovery"><div class="timeline-date"><time datetime="${escapeHtml(discovery.created_at)}">${new Date(discovery.created_at).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })}</time></div><div class="discovery-card" data-discovery-id="${discovery.discovery_id}" data-image-url="${url}" data-caption="${escapeHtml(discovery.caption)}" data-planetname="${escapeHtml(discovery.planetname)}" data-author="${escapeHtml(discovery.planetname)}" data-owner="${Boolean(discovery.is_owner)}"><header class="discovery-header"><img class="discovery-avatar" src="${avatar}" alt=""><span class="discovery-planetname">${escapeHtml(discovery.planetname)}</span>${discovery.is_owner ? '<button class="discovery-settings-trigger" type="button" data-edit-discovery aria-label="Edit discovery">⚙</button>' : ''}</header><div class="discovery-image-container"><img class="discovery-image" src="${url}" alt="Discovery shared by ${escapeHtml(discovery.planet_name || discovery.planetname)}" loading="lazy" decoding="async"></div><div class="discovery-caption-container"><span class="discovery-caption-planetname">${escapeHtml(discovery.planetname)}</span><span class="discovery-caption-text">${escapeHtml(discovery.caption)}</span></div></div></article>`;
  }

  function bindMembership(data) {
    const shell = document.getElementById('project-detail');
    shell.querySelectorAll('[data-member-action]').forEach(button => button.addEventListener('click', async () => {
      const message = document.getElementById('membership-message');
      button.disabled = true;
      try {
        const payload = { action: button.dataset.memberAction };
        if (button.dataset.member) payload.planetname = button.dataset.member;
        await jsonRequest(`/projects/${data.project.project_id}/membership`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        await loadProjectDetail();
      } catch (error) { message.textContent = error.message; button.disabled = false; }
    }));
    document.getElementById('invite-form')?.addEventListener('submit', async event => {
      event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true;
      try { await jsonRequest(`/projects/${data.project.project_id}/membership`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'invite', planetname: form.elements.planetname.value.trim() }) }); await loadProjectDetail(); }
      catch (error) { document.getElementById('membership-message').textContent = error.message; button.disabled = false; }
    });
  }

  async function bindEditor() {
    const dialog = document.getElementById('project-editor');
    const form = document.getElementById('project-form');
    if (!dialog || !form) return;
    galaxyPicker = await window.bindGalaxyPicker(document.getElementById('project-galaxy-picker'));
    dialog.querySelectorAll('[data-close-editor]').forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit', saveProject);
    document.getElementById('delete-project').addEventListener('click', deleteProject);
    dialog.querySelectorAll('[data-project-image-dropzone]').forEach(dropzone => {
      const input = dropzone.querySelector('input[type="file"]');
      const image = dropzone.querySelector('img');
      const placeholder = dropzone.querySelector('.project-image-placeholder');
      let previewUrl;
      dropzone.addEventListener('click', event => { if (event.target !== input) input.click(); });
      dropzone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); } });
      dropzone.addEventListener('dragover', event => { event.preventDefault(); dropzone.classList.add('drag-over'); });
      dropzone.addEventListener('dragleave', event => { if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove('drag-over'); });
      dropzone.addEventListener('drop', event => {
        event.preventDefault(); dropzone.classList.remove('drag-over');
        const file = event.dataTransfer.files[0];
        if (!file || !file.type.startsWith('image/')) return;
        const transfer = new DataTransfer(); transfer.items.add(file); input.files = transfer.files; showPreview(file);
      });
      input.addEventListener('change', () => { if (input.files[0]) showPreview(input.files[0]); });
      function showPreview(file) {
        if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(file); image.src = previewUrl; image.hidden = false; placeholder.hidden = true;
      }
    });
  }

  async function openEditor(id) {
    const dialog = document.getElementById('project-editor'); const form = document.getElementById('project-form');
    if (!dialog || !form) return;
    const message = document.getElementById('editor-message'); message.textContent = '';
    form.reset(); form.dataset.projectId = '';
    galaxyPicker?.clear();
    document.getElementById('delete-project').hidden = !id;
    document.getElementById('project-delete-confirmation').dataset.projectId = '';
    let editorProject = null;
    if (id) {
      try {
        const data = page === 'detail' && currentProject?.project.project_id === id ? currentProject : await jsonRequest(`/projects/${id}`);
        if (!data.project.can_edit) throw new Error('Only project members can manage this project.');
        currentProject = data; form.dataset.projectId = String(id);
        editorProject = data.project;
        galaxyPicker?.setSelections(data.project.galaxy_selections || []);
        form.elements.title.value = data.project.title; form.elements.description.value = data.project.description || '';
        document.getElementById('editor-title').textContent = 'Manage project';
      } catch (error) { message.textContent = error.message; return; }
    } else document.getElementById('editor-title').textContent = 'Create a project';
    setProjectImagePreviews(editorProject);
    dialog.showModal();
  }

  async function saveProject(event) {
    event.preventDefault();
    const form = event.currentTarget; const button = form.querySelector('[type="submit"]'); const message = document.getElementById('editor-message');
    button.disabled = true; message.textContent = '';
    const body = new FormData(form);
    body.append('galaxy_selections', JSON.stringify(galaxyPicker?.getSelections() || []));
    const id = form.dataset.projectId;
    try {
      await jsonRequest(id ? `/projects/${id}` : '/projects', { method: id ? 'PUT' : 'POST', body });
      document.getElementById('project-editor').close();
      if (page === 'detail') await loadProjectDetail(); else await loadProjectCards();
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  }

  async function deleteProject() {
    const form = document.getElementById('project-form'); const id = form.dataset.projectId;
    if (!id) return;
    const project = currentProject?.project?.project_id === Number(id) ? currentProject.project : await jsonRequest(`/projects/${id}`).then(result => result.project);
    const confirmation = document.getElementById('project-delete-confirmation');
    confirmation.dataset.projectId = id;
    document.getElementById('delete-project-name').textContent = project.title;
    document.getElementById('delete-project-input').value = '';
    document.getElementById('confirm-project-delete').disabled = true;
    document.getElementById('project-editor').close();
    confirmation.showModal();
  }

  async function confirmDeleteProject() {
    const confirmation = document.getElementById('project-delete-confirmation');
    const id = confirmation.dataset.projectId;
    const button = document.getElementById('confirm-project-delete'); button.disabled = true;
    try {
      await jsonRequest(`/projects/${id}`, { method: 'DELETE' });
      confirmation.close();
      if (page === 'detail') window.location.assign('projects.html'); else await loadProjectCards();
    } catch (error) { document.getElementById('delete-project-message').textContent = error.message; button.disabled = false; }
  }

  function setProjectImagePreviews(project) {
    const values = [project?.icon_id, project?.cover_id];
    ['project-icon-preview', 'project-cover-preview'].forEach((id, index) => {
      const image = document.getElementById(id);
      image.hidden = !values[index];
      image.src = values[index] ? `${window.SATURNIUM_API_ORIGIN}/images/projects/${encodeURIComponent(values[index])}` : '';
      image.previousElementSibling.hidden = Boolean(values[index]);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const confirmation = document.getElementById('project-delete-confirmation');
    if (!confirmation) return;
    const input = document.getElementById('delete-project-input'); const button = document.getElementById('confirm-project-delete');
    input.addEventListener('input', () => { button.disabled = input.value !== document.getElementById('delete-project-name').textContent; });
    button.addEventListener('click', confirmDeleteProject);
    confirmation.addEventListener('click', event => { if (event.target === confirmation) confirmation.close(); });
  });
})();
