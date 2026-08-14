const map = L.map('map').setView([39.5, -8.0], 7);

// Mapa base CartoDB Dark Matter
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap &copy; CARTO'
}).addTo(map);

// Estilos das Camadas
const styleAOI = (feature) => ({
    color: feature.properties.cor_hex || '#ffa500',
    weight: 2,
    dashArray: '4, 4',
    fillOpacity: 0.05
});

const styleT0 = { color: '#e65100', weight: 1, fillColor: '#ff6d00', fillOpacity: 0.6 };
const style3h = { color: '#d84315', weight: 2, fillColor: '#ff3d00', fillOpacity: 0.4 };
const style6h = { color: '#b71c1c', weight: 2, fillColor: '#dd2c00', fillOpacity: 0.25 };

let layerControl = L.control.layers(null, null, { collapsed: false }).addTo(map);

// Carregar GeoJSONs
Promise.all([
    fetch('aoi_risco.geojson').then(r => r.json()),
    fetch('mancha_t0.geojson').then(r => r.json()),
    fetch('projeccao_3h.geojson').then(r => r.json()),
    fetch('projeccao_6h.geojson').then(r => r.json())
]).then(([dataAOI, dataT0, data3h, data6h]) => {
    
    const l6h = L.geoJSON(data6h, { style: style6h }).addTo(map);
    const l3h = L.geoJSON(data3h, { style: style3h }).addTo(map);
    const lT0 = L.geoJSON(dataT0, { style: styleT0 }).addTo(map);
    
    const lAOI = L.geoJSON(dataAOI, {
        style: styleAOI,
        onEachFeature: (feature, layer) => {
            const p = feature.properties;
            layer.bindPopup(`
                <div style="color:#000;">
                    <b>${p.aoi_id}</b><br>
                    <b>Estatuto:</b> ${p.classe_operacional}<br>
                    <b>Pico Risco:</b> ${p.risco_pico_p95}/100<br>
                    <b>Área Crítica:</b> ${p.area_critica_ha} ha<br>
                    <b>Área Elevada:</b> ${p.area_elevada_ha} ha
                </div>
            `);
        }
    }).addTo(map);

    layerControl.addOverlay(lT0, "Área Atual (T0)");
    layerControl.addOverlay(l3h, "Projeção T+3h");
    layerControl.addOverlay(l6h, "Projeção T+6h");
    layerControl.addOverlay(lAOI, "Perímetros AOI & Risco");

    if (lAOI.getBounds().isValid()) {
        map.fitBounds(lAOI.getBounds());
    }

    // Renderizar Cards na Sidebar
    const container = document.getElementById('cards-container');
    container.innerHTML = '';

    dataAOI.features.forEach(f => {
        const p = f.properties;
        const card = document.createElement('div');
        
        let classeCss = 'moderado';
        if (p.classe_operacional.includes('CRÍTICO')) classeCss = 'critico';
        else if (p.classe_operacional.includes('ELEVADO')) classeCss = 'elevado';

        card.className = `card ${classeCss}`;
        card.innerHTML = `
            <h3>${p.aoi_id}</h3>
            <div class="stat">Pico de Risco (P95): <span>${p.risco_pico_p95}/100</span></div>
            <div class="stat">Área Crítica (≥70): <span>${p.area_critica_ha} ha</span></div>
            <div class="stat">Área Elevada (≥50): <span>${p.area_elevada_ha} ha</span></div>
            <div class="stat">Taxa Expansão: <span>${p.taxa_expansao_ha_h} ha/h</span></div>
            <span class="badge" style="background:${p.cor_hex}">${p.classe_operacional}</span>
        `;

        card.onclick = () => {
            const layer = lAOI.getLayers().find(l => l.feature.properties.aoi_id === p.aoi_id);
            if (layer) {
                map.fitBounds(layer.getBounds(), { padding: [50, 50] });
                layer.openPopup();
            }
        };

        container.appendChild(card);
    });
}).catch(err => {
    console.error("Erro ao carregar dados Web-GIS:", err);
});
