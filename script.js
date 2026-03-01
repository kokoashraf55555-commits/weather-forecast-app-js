const form = document.getElementById('search-form');
const input = document.getElementById('city-input');
const resultsEl = document.getElementById('results');

async function fetchJson(url) {
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
}

function formatDate(isoStr) {
    const d = new Date(isoStr);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

const weatherCodeMap = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
};

function renderError(message) {
    resultsEl.innerHTML = `<div class="error">${message}</div>`;
}

function renderForecast(city, country, days) {
    const header = `
        <div class="city-header">
            <h2>${city}</h2>
            <span class="meta">${country} • 3-day Weather</span>
        </div>
    `;

    const cards = days.map(d => `
        <article class="card">
            <h3>${formatDate(d.date)}</h3>
            <div class="temp">${Math.round(d.tmin)}° / ${Math.round(d.tmax)}°C</div>
            <div class="detail">${weatherCodeMap[d.code] ?? '—'}</div>
            <div class="detail">Precipitation chance: ${d.pop ?? 0}%</div>
        </article>
    `).join('');

    resultsEl.innerHTML = `${header}<div class="cards">${cards}</div>`;
}

async function getForecastForCity(cityName) {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
    const geo = await fetchJson(geoUrl);
    if (!geo.results || geo.results.length === 0) {
        throw new Error('City not found. Try another name.');
    }
    const loc = geo.results[0];
    const { latitude, longitude, name, country } = loc;

    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`;
    const data = await fetchJson(forecastUrl);

    const days = (data.daily.time || []).map((date, idx) => ({
        date,
        tmax: data.daily.temperature_2m_max[idx],
        tmin: data.daily.temperature_2m_min[idx],
        code: data.daily.weathercode[idx],
        pop: data.daily.precipitation_probability_max?.[idx]
    }));

    renderForecast(name, country, days);
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (!query) return;
    resultsEl.innerHTML = '<div class="detail">Loading forecast…</div>';
    try {
        await getForecastForCity(query);
    } catch (err) {
        renderError(err.message || 'Something went wrong. Please try again.');
    }
});


window.addEventListener('DOMContentLoaded', () => {
    if (!input.value) {
        getForecastForCity('London').catch(() => {});
    }
});


