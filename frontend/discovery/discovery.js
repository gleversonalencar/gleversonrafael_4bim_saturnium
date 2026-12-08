document.addEventListener("DOMContentLoaded", () => {
    const inputId = document.getElementById("inputId_discovery");
    const inputImgId = document.getElementById("inputImgId");
    const inputSearchPlanetname = document.getElementById("inputSearch_planetname");
    const selectUniquePlanetname = document.getElementById("selectUnique_planetname");
    const dropdownPlanetnameList = document.getElementById("dropdown_planetname_list");
    const inputCaption = document.getElementById("inputContent_discovery");
    const imgDiscovery = document.getElementById("imgDiscovery");
    const inputImagem = document.getElementById("inputImagem");
    const dropzoneArea = document.getElementById("dropzoneArea");

    const btProcure = document.getElementById("btProcure");
    const btInserir = document.getElementById("btInserir");
    const btAlterar = document.getElementById("btAlterar");
    const btExcluir = document.getElementById("btExcluir");
    const btSalvar = document.getElementById("btSalvar");
    const btCancelar = document.getElementById("btCancelar");

    const divAviso = document.getElementById("divAviso");
    const txtAviso = document.getElementById("txtAviso");
    const outputSaida = document.getElementById("outputSaida");
    let projectPicker;
    let galaxyPicker;

    const API_DISCOVERIES_URL = "/discoveries";
    const API_PLANETS_SEARCH_URL = "/discoveries/planets/search";
    const DEFAULT_IMAGE_URL = `${window.SATURNIUM_API_ORIGIN}/images/silhueta.png`;

    let currentOperation = null;

    init();

    async function init() {
        const associationEndpoint = planet => `/discoveries/planets/${encodeURIComponent(planet)}/associations`;
        projectPicker = await window.bindProjectPicker(document.getElementById('discovery-project-picker'), [], { endpoint: associationEndpoint });
        galaxyPicker = await window.bindGalaxyPicker(document.getElementById('discovery-galaxy-picker'), [], { endpoint: associationEndpoint });
        await loadDiscoveriesList();
        resetToInitialState();
        bindEvents();
    }

    function bindEvents() {
        btProcure.addEventListener("click", handleSearch);
        btInserir.addEventListener("click", handlePrepareInsert);
        btAlterar.addEventListener("click", handlePrepareUpdate);
        btExcluir.addEventListener("click", handleDelete);
        btSalvar.addEventListener("click", handleSave);
        btCancelar.addEventListener("click", resetToInitialState);

        inputSearchPlanetname.addEventListener("input", handlePlanetnameSearchInput);
        inputSearchPlanetname.addEventListener("input", () => { selectUniquePlanetname.value = ""; projectPicker?.setPlanet(""); galaxyPicker?.setPlanet(""); });
        inputSearchPlanetname.addEventListener("focus", () => {
            if (inputSearchPlanetname.value.trim().length > 0) {
                dropdownPlanetnameList.style.display = "block";
            }
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".searchable-select-wrapper")) {
                dropdownPlanetnameList.style.display = "none";
            }
        });

        imgDiscovery.addEventListener("click", () => {
            if (!inputImagem.disabled) inputImagem.click();
        });
        inputImagem.addEventListener("change", handleImageSelection);

        if (dropzoneArea) {
            dropzoneArea.addEventListener("dragover", (e) => e.preventDefault());
            dropzoneArea.addEventListener("drop", handleDropImage);
        }
    }

    function setBannerMessage(message, type = "info") {
        txtAviso.textContent = message;
        divAviso.className = `info-banner ${type}`;
    }

    function setInputsDisabled(disabled) {
        inputSearchPlanetname.disabled = disabled;
        inputCaption.disabled = disabled;
        inputImagem.disabled = disabled;
        if (inputImgId) inputImgId.disabled = true; // img_id is read-only / auto-generated
        projectPicker?.setDisabled(disabled);
        galaxyPicker?.setDisabled(disabled);
    }

    function resetToInitialState() {
        currentOperation = null;

        inputId.value = "";
        inputId.disabled = false;

        if (inputImgId) inputImgId.value = "";

        inputSearchPlanetname.value = "";
        selectUniquePlanetname.value = "";
        dropdownPlanetnameList.innerHTML = "";
        dropdownPlanetnameList.style.display = "none";

        inputCaption.value = "";
        inputImagem.value = "";
        imgDiscovery.src = DEFAULT_IMAGE_URL;
        projectPicker?.clear();
        galaxyPicker?.clear();

        setInputsDisabled(true);

        btProcure.style.display = "inline-flex";
        btInserir.style.display = "none";
        btAlterar.style.display = "none";
        btExcluir.style.display = "none";
        btSalvar.style.display = "none";
        btCancelar.style.display = "none";

        setBannerMessage("Enter Discovery ID and click Search");
    }

    async function handlePlanetnameSearchInput(e) {
        const query = e.target.value.trim();
        selectUniquePlanetname.value = "";

        if (query.length === 0) {
            dropdownPlanetnameList.innerHTML = "";
            dropdownPlanetnameList.style.display = "none";
            return;
        }

        try {
            const response = await window.saturniumFetch(`${API_PLANETS_SEARCH_URL}?q=${encodeURIComponent(query)}`);
            if (!response.ok) throw new Error("Search failed");

            const planets = await response.json();
            renderPlanetnameDropdown(planets);
        } catch (error) {
            console.error(error);
        }
    }

    function renderPlanetnameDropdown(planets) {
        dropdownPlanetnameList.innerHTML = "";

        if (planets.length === 0) {
            const emptyItem = document.createElement("div");
            emptyItem.className = "dropdown-item-empty";
            emptyItem.textContent = "No planets found";
            dropdownPlanetnameList.appendChild(emptyItem);
        } else {
            planets.forEach(acc => {
                const item = document.createElement("div");
                item.className = "dropdown-item";
                item.textContent = `${acc.planetname} (${acc.name})`;
                item.addEventListener("click", () => {
                    inputSearchPlanetname.value = acc.planetname;
                    selectUniquePlanetname.value = acc.planetname;
                    dropdownPlanetnameList.style.display = "none";
                    projectPicker?.setPlanet(acc.planetname);
                    galaxyPicker?.setPlanet(acc.planetname);
                });
                dropdownPlanetnameList.appendChild(item);
            });
        }

        dropdownPlanetnameList.style.display = "block";
    }

    async function loadDiscoveriesList() {
        try {
            const response = await window.saturniumFetch(API_DISCOVERIES_URL);
            if (!response.ok) throw new Error("Failed to fetch discovery list");
            const discoveries = await response.json();

            renderTable(discoveries);
        } catch (error) {
            console.error(error);
            outputSaida.innerHTML = `<tr><td colspan="5" class="text-center">Failed to load discoveries.</td></tr>`;
        }
    }

    function renderTable(discoveries) {
        if (!discoveries || discoveries.length === 0) {
            outputSaida.innerHTML = `<tr><td colspan="5" class="text-center">No discoveries registered yet.</td></tr>`;
            return;
        }

        outputSaida.innerHTML = discoveries.map(discovery => `
            <tr>
                <td>${discovery.discovery_id}</td>
                <td class="font-medium">${escapeHTML(discovery.caption || '')}</td>
                <td>${escapeHTML(discovery.planetname || '')}</td>
                <td>IMG_${String(discovery.img_id).padStart(3, '0')}</td>
                <td class="text-center">
                    <button type="button" class="btn-icon" onclick="selectDiscoveryForEdit(${discovery.discovery_id})">✏️</button>
                    <button type="button" class="btn-icon btn-icon-danger" onclick="quickDeleteDiscovery(${discovery.discovery_id})">🗑️</button>
                </td>
            </tr>
        `).join("");
    }

    async function handleSearch() {
        const id = inputId.value.trim();
        if (!id) {
            setBannerMessage("Please enter a Discovery ID first.", "error");
            return;
        }

        if(isNaN(id) || id < 0)
        {
            setBannerMessage("Please insert a valid discovery id.", "error");
            return;
        }

        try {
            const response = await window.saturniumFetch(`${API_DISCOVERIES_URL}/${id}`);
            if (response.status === 404) {
                setInputsDisabled(false);
                inputId.disabled = true;

                imgDiscovery.src = DEFAULT_IMAGE_URL;

                btProcure.style.display = "none";
                btInserir.style.display = "inline-flex";
                btAlterar.style.display = "none";
                btExcluir.style.display = "none";
                btCancelar.style.display = "inline-flex";

                setBannerMessage("Discovery ID not found. Click Insert to create a new discovery.");
                return;
            }

            if (!response.ok) throw new Error("Server error");

            const discovery = await response.json();
            await projectPicker.setPlanet(discovery.planetname || "");
            projectPicker.setSelectedIds(discovery.project_ids || []);
            await galaxyPicker.setPlanet(discovery.planetname || "");
            galaxyPicker.setSelections(discovery.galaxy_selections || []);

            if (inputImgId) inputImgId.value = discovery.img_id;

            inputSearchPlanetname.value = discovery.planetname || "";
            selectUniquePlanetname.value = discovery.planetname || "";
            inputCaption.value = discovery.caption || "";

            imgDiscovery.onerror = () => {
                imgDiscovery.src = DEFAULT_IMAGE_URL;
                imgDiscovery.onerror = null;
            };
            imgDiscovery.src = `${window.SATURNIUM_API_ORIGIN}/images/${discovery.img_id}.png?t=${Date.now()}`;

            inputId.disabled = true;
            setInputsDisabled(true);

            btProcure.style.display = "none";
            btInserir.style.display = "none";
            btAlterar.style.display = "inline-flex";
            btExcluir.style.display = "inline-flex";
            btCancelar.style.display = "inline-flex";

            setBannerMessage("Found discovery in database. You can Alter or Delete.");

        } catch (error) {
            console.error(error);
            setBannerMessage("Error searching for discovery.", "error");
        }
    }

    async function handlePrepareInsert() {
        currentOperation = "insert";
        if (selectUniquePlanetname.value) { await projectPicker.setPlanet(selectUniquePlanetname.value); await galaxyPicker.setPlanet(selectUniquePlanetname.value); }
        projectPicker.setDisabled(false);
        galaxyPicker.setDisabled(false);
        btInserir.style.display = "none";
        btSalvar.style.display = "inline-flex";
        setBannerMessage("Select a planet, fill the caption, choose an image, and click Save.");
    }

    function handlePrepareUpdate() {
        currentOperation = "update";
        setInputsDisabled(false);
        projectPicker.setDisabled(false);
        galaxyPicker.setDisabled(false);

        btAlterar.style.display = "none";
        btExcluir.style.display = "none";
        btSalvar.style.display = "inline-flex";

        setBannerMessage("Modify fields and click Save.");
    }

    async function handleSave() {
        const discovery_id = inputId.value.trim();
        const planetname = selectUniquePlanetname.value.trim() || inputSearchPlanetname.value.trim();
        const caption = inputCaption.value.trim();

        // Ensure all 4 required fields are present on the frontend before sending
        if (!discovery_id || !planetname || !caption) {
            setBannerMessage("Please specify a Discovery ID, Planet name, and Caption.", "error");
            return;
        }

        if (currentOperation === "insert" && !inputImagem.files[0]) {
            setBannerMessage("An image file is required when creating a discovery.", "error");
            return;
        }

        const formData = new FormData();
        formData.append("discovery_id", discovery_id);
        formData.append("planetname", planetname);
        formData.append("caption", caption);
        formData.append("project_ids", projectPicker.getSelectedIds().join(','));
        formData.append("galaxy_selections", JSON.stringify(galaxyPicker.getSelections()));

        if (inputImagem.files[0]) {
            formData.append("image", inputImagem.files[0]);
        }

        try {
            let response;
            if (currentOperation === "insert") {
                response = await window.saturniumFetch(API_DISCOVERIES_URL, {
                    method: "POST",
                    body: formData
                });
            } else if (currentOperation === "update") {
                response = await window.saturniumFetch(`${API_DISCOVERIES_URL}/${discovery_id}`, {
                    method: "PUT",
                    body: formData
                });
            }

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.message || "Operation failed");
            }

            await loadDiscoveriesList();
            resetToInitialState();
            setBannerMessage("Discovery saved successfully!");
        } catch (error) {
            console.error(error);
            setBannerMessage(`Failed to save discovery: ${error.message}`, "error");
        }
    }

    async function handleDelete() {
        const discovery_id = inputId.value.trim();
        if (!confirm(`Are you sure you want to delete discovery #${discovery_id}?`)) return;

        try {
            const response = await window.saturniumFetch(`${API_DISCOVERIES_URL}/${discovery_id}`, {
                method: "DELETE"
            });

            if (!response.ok) throw new Error("Delete failed");

            await loadDiscoveriesList();
            resetToInitialState();
            setBannerMessage(`Discovery #${discovery_id} deleted successfully!`);

        } catch (error) {
            console.error(error);
            setBannerMessage("Failed to delete discovery.", "error");
        }
    }

    function handleImageSelection(event) {
        const file = event.target.files[0];
        if (file) {
            imgDiscovery.src = URL.createObjectURL(file);
        }
    }

    function handleDropImage(event) {
        event.preventDefault();
        if (inputImagem.disabled) return;

        if (event.dataTransfer.files && event.dataTransfer.files[0]) {
            inputImagem.files = event.dataTransfer.files;
            handleImageSelection({ target: inputImagem });
        }
    }

    window.selectDiscoveryForEdit = (id) => {
        inputId.value = id;
        handleSearch();
    };

    window.quickDeleteDiscovery = (id) => {
        inputId.value = id;
        handleDelete();
    };

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g,
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }
});
