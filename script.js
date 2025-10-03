const infoBox = document.getElementById("infoBox");
const searchBar = document.getElementById("searchBar");

// ⚠️ Replace this with your API Ninjas key
const API_KEY = "71bIvenK1OcCl3BhgFAZsQ==3yJPdYpjrS3R5dLR";

// Initialize map
const map = L.map("map").setView([20, 0], 2);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap"
}).addTo(map);

// Load world GeoJSON
fetch("https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json")
  .then(r => r.json())
  .then(data => {
    L.geoJSON(data, {
      style: () => ({
        color: "#006994",
        weight: 1,
        fillColor: "#009688",
        fillOpacity: 0.3
      }),
      onEachFeature: (feature, layer) => {
        layer.on("click", () => handleCountry(feature, layer));
        layer.bindTooltip(feature.properties.name, { sticky: true });
      }
    }).addTo(map);
  });

// Search bar event
searchBar.addEventListener("keypress", e => {
  if (e.key !== "Enter") return;
  const query = searchBar.value.trim();
  if (!query) return;
  displayCountry(query);
});

// Handle country click
async function handleCountry(feature, layer) {
  map.fitBounds(layer.getBounds().pad(0.5));
  const name = feature.properties.name;
  await displayCountry(name);
}

// Show info for a country
async function displayCountry(nameOrCode) {
  infoBox.innerHTML = `<p>Loading data for ${nameOrCode}…</p>`;
  try {
    // REST Countries API
    let res = await fetch(`https://restcountries.com/v3.1/name/${encodeURIComponent(nameOrCode)}?fullText=true`);
    if (!res.ok) res = await fetch(`https://restcountries.com/v3.1/alpha/${encodeURIComponent(nameOrCode)}`);
    if (!res.ok) throw new Error("Country not found");

    const json = await res.json();
    const c = Array.isArray(json) ? json[0] : json;

    const languages = c.languages ? Object.values(c.languages).join(", ") : "N/A";
    const currencies = c.currencies
      ? Object.values(c.currencies).map(cur => cur.name + ` (${cur.symbol || ""})`).join(", ")
      : "N/A";

    // Fetch random historical fact
    const fact = await getRandomHistoricalFact(c.name.common);

    infoBox.innerHTML = `
      <h2>${c.name.common} 🇺🇳</h2>
      <p><strong>Capital:</strong> ${c.capital?.[0] || "N/A"}</p>
      <p><strong>Region:</strong> ${c.region}, ${c.subregion || ""}</p>
      <p><strong>Population:</strong> ${c.population?.toLocaleString() || "N/A"}</p>
      <p><strong>Languages:</strong> ${languages}</p>
      <p><strong>Currencies:</strong> ${currencies}</p>
      <img src="${c.flags.svg}" alt="Flag of ${c.name.common}" style="max-width:150px;margin-top:0.5rem;">
      <hr>
      <h3>📜 Historical Fact</h3>
      <p>${fact || "✨ No fact available right now."}</p>
    `;
  } catch (err) {
    infoBox.innerHTML = `<h2>${nameOrCode}</h2><p>⚠️ No data found.</p>`;
  }
}

// Get a random fact from API Ninjas
async function getRandomHistoricalFact(countryName) {
  try {
    const res = await fetch(
      `https://api.api-ninjas.com/v1/historicalevents?text=${encodeURIComponent(countryName)}`,
      {
        headers: { "X-Api-Key": API_KEY }
      }
    );
    if (!res.ok) return null;
    const arr = await res.json();
    if (!arr.length) return null;

    const event = arr[Math.floor(Math.random() * arr.length)];
    return `${event.year}-${event.month || "??"}-${event.day || "??"}: ${event.event}`;
  } catch (err) {
    console.error("Fact fetch failed", err);
    return null;
  }
}
