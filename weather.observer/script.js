const API_KEY = "89a62b18590deb1f3ce96ebf791d225b";

let currentCity = "";
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let historyList = JSON.parse(localStorage.getItem("historyList")) || [];
let weatherChart;

class WeatherStation {
    constructor() {
        this.observers = [];
    }

    addObserver(observer) {
        this.observers.push(observer);
    }

    notify(data) {
        this.observers.forEach(observer => observer.update(data));
    }
}

class WeatherDisplay {
    update(data) {
        document.getElementById("weather").innerHTML = `
            <h3>${getIcon(data.condition)} ${data.city}</h3>
            <p>${data.temp}°C</p>
            <p>${data.condition}</p>
            <p>Hissedilen: ${data.feelsLike}°C</p>
        `;
    }
}

class DetailPanel {
    update(data) {
        document.getElementById("details").innerHTML = `
            <h3>Detaylar</h3>
            <p>Min: ${data.tempMin}°C</p>
            <p>Max: ${data.tempMax}°C</p>
            <p>Nem: %${data.humidity}</p>
            <p>Rüzgar: ${data.wind} m/s</p>
            <p>Basınç: ${data.pressure} hPa</p>
        `;
    }
}

class SuggestionPanel {
    update(data) {
        let msg = "Hava güzel 👍";

        if (data.temp < 10) msg = "Kalın giyin 🧥";
        else if (data.temp > 30) msg = "Çok sıcak, bol su iç ☀️";
        else if (data.condition.includes("yağmur")) msg = "Şemsiye al ☔";
        else if (data.wind > 8) msg = "Rüzgar güçlü, dikkatli ol 💨";

        document.getElementById("suggestion").innerHTML = `
            <h3>Öneri</h3>
            <p>${msg}</p>
        `;
    }
}

class NotificationPanel {
    update(data) {
        document.getElementById("notification").innerHTML = `
            <h3>Bildirim</h3>
            <p>${data.city} hava durumu güncellendi.</p>
        `;
    }
}

class AlertPanel {
    update(data) {
        const alertBox = document.getElementById("alert");
        let msg = "";
        let color = "";

        if (data.temp > 35) {
            msg = "🚨 Aşırı sıcak! Güneşte fazla kalma.";
            color = "#ff4d4d";
        } else if (data.temp > 30) {
            msg = "⚠️ Hava çok sıcak. Bol su iç.";
            color = "#ff9800";
        } else if (data.condition.includes("yağmur")) {
            msg = "☔ Yağmur bekleniyor. Şemsiye al.";
            color = "#4facfe";
        } else if (data.wind > 8) {
            msg = "💨 Rüzgar güçlü. Dikkatli ol.";
            color = "#9c27b0";
        } else if (data.temp < 3) {
            msg = "❄️ Çok soğuk. Kalın giyin.";
            color = "#00bcd4";
        }

        if (msg) {
            alertBox.style.display = "block";
            alertBox.style.background = color;
            alertBox.style.color = "white";
            alertBox.innerHTML = `<h3>⚠️ Hava Uyarısı</h3><p>${msg}</p>`;
        } else {
            alertBox.style.display = "none";
        }
    }
}

class LogPanel {
    update(data) {
        document.getElementById("log").innerHTML += `
            <p>${new Date().toLocaleTimeString()} - ${data.city} güncellendi.</p>
        `;
    }
}

class BackgroundPanel {
    update(data) {
        document.body.className = "";

        const effect = document.getElementById("effect");
        if (!effect) return;
        effect.innerHTML = "";

        if (data.condition.includes("yağmur")) {
            document.body.classList.add("rainy");

            for (let i = 0; i < 50; i++) {
                const drop = document.createElement("div");
                drop.className = "raindrop";
                drop.style.left = Math.random() * 100 + "vw";
                drop.style.animationDuration = (Math.random() + 0.5) + "s";
                effect.appendChild(drop);
            }

        } else if (data.condition.includes("kar")) {
            document.body.classList.add("snowy");

            for (let i = 0; i < 40; i++) {
                const snow = document.createElement("div");
                snow.className = "snowflake";
                snow.innerHTML = "❄";
                snow.style.left = Math.random() * 100 + "vw";
                snow.style.animationDuration = (Math.random() * 3 + 2) + "s";
                effect.appendChild(snow);
            }

        } else if (data.condition.includes("bulut")) {
            document.body.classList.add("cloudy");

            const cloud = document.createElement("div");
            cloud.innerHTML = "☁";
            cloud.style.position = "absolute";
            cloud.style.top = "60px";
            cloud.style.right = "80px";
            cloud.style.fontSize = "80px";

            effect.appendChild(cloud);

        } else {
            document.body.classList.add("sunny");

            const sun = document.createElement("div");
            sun.className = "sun-effect";
            sun.innerHTML = "☀";
            effect.appendChild(sun);
        }
    }
}

const station = new WeatherStation();

station.addObserver(new WeatherDisplay());
station.addObserver(new DetailPanel());
station.addObserver(new SuggestionPanel());
station.addObserver(new NotificationPanel());
station.addObserver(new AlertPanel());
station.addObserver(new LogPanel());
station.addObserver(new BackgroundPanel());

async function updateWeather() {
    const city = document.getElementById("cityInput").value.trim();

    if (!city) {
        alert("Lütfen şehir adı giriniz.");
        return;
    }

    document.getElementById("loading").innerHTML = "Yükleniyor...";

    try {
        const cityName = encodeURIComponent(city);

        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${cityName}&appid=${API_KEY}&units=metric&lang=tr`
        );

        const data = await res.json();

        if (data.cod !== 200) {
            alert("Şehir bulunamadı.");
            document.getElementById("loading").innerHTML = "";
            return;
        }

        currentCity = data.name;
        localStorage.setItem("lastCity", data.name);
        addHistory(data.name);

        const weatherData = {
            city: data.name,
            temp: Math.round(data.main.temp),
            feelsLike: Math.round(data.main.feels_like),
            tempMin: Math.round(data.main.temp_min),
            tempMax: Math.round(data.main.temp_max),
            condition: data.weather[0].description,
            humidity: data.main.humidity,
            wind: data.wind.speed,
            pressure: data.main.pressure
        };

        station.notify(weatherData);

        updateMap(data.coord.lat, data.coord.lon);
        await getForecast(data.name);
        await getHourly(data.name);

        document.getElementById("loading").innerHTML = "";

    } catch (error) {
        console.error(error);
        alert("Veri alınamadı.");
        document.getElementById("loading").innerHTML = "";
    }
}

async function getForecast(city) {
    const cityName = encodeURIComponent(city);

    const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${cityName}&appid=${API_KEY}&units=metric&lang=tr`
    );

    const data = await res.json();
    const daily = data.list.filter(item => item.dt_txt.includes("12:00:00"));

    let html = "";

    daily.forEach(item => {
        html += `
            <div class="forecast-day">
                <p><b>${item.dt_txt.split(" ")[0]}</b></p>
                <p>${getIcon(item.weather[0].description)}</p>
                <p>${Math.round(item.main.temp)}°C</p>
                <p>${item.weather[0].description}</p>
            </div>
        `;
    });

    document.getElementById("forecast").innerHTML = html;
}

async function getHourly(city) {
    const cityName = encodeURIComponent(city);

    const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${cityName}&appid=${API_KEY}&units=metric&lang=tr`
    );

    const data = await res.json();

    let html = "";

    for (let i = 0; i < 6; i++) {
        const item = data.list[i];

        html += `
            <div class="forecast-day">
                <p>${item.dt_txt.split(" ")[1].slice(0, 5)}</p>
                <p>${getIcon(item.weather[0].description)}</p>
                <p>${Math.round(item.main.temp)}°C</p>
            </div>
        `;
    }

    document.getElementById("hourly").innerHTML = html;

    const labels = data.list.slice(0, 6).map(item => item.dt_txt.split(" ")[1].slice(0, 5));
    const temps = data.list.slice(0, 6).map(item => Math.round(item.main.temp));

    drawChart(labels, temps);
}

function drawChart(labels, temps) {
    const ctx = document.getElementById("weatherChart");

    if (!ctx) return;

    if (weatherChart) {
        weatherChart.destroy();
    }

    weatherChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Sıcaklık °C",
                data: temps,
                borderColor: "#222",
                backgroundColor: "rgba(34,34,34,0.2)",
                tension: 0.4,
                fill: true
            }]
        }
    });
}

function updateMap(lat, lon) {
    const map = document.getElementById("mapFrame");
    if (!map) return;

    map.src =
        `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.1},${lat - 0.1},${lon + 0.1},${lat + 0.1}&layer=mapnik&marker=${lat},${lon}`;
}

function addFavorite() {
    if (!currentCity) {
        alert("Önce şehir aramalısın.");
        return;
    }

    if (!favorites.includes(currentCity)) {
        favorites.push(currentCity);
        localStorage.setItem("favorites", JSON.stringify(favorites));
        updateFavorites();
    } else {
        alert("Bu şehir zaten favorilerde.");
    }
}

function updateFavorites() {
    document.getElementById("favorites").innerHTML =
        favorites.map(city => `
            <div class="favorite-item">
                <span class="tag" onclick="quickSearch('${city}')">${city}</span>
                <button class="delete-btn" onclick="removeFavorite('${city}')">❌</button>
            </div>
        `).join("");
}

function removeFavorite(city) {
    favorites = favorites.filter(item => item !== city);
    localStorage.setItem("favorites", JSON.stringify(favorites));
    updateFavorites();
}

function addHistory(city) {
    historyList = historyList.filter(item => item !== city);
    historyList.unshift(city);

    if (historyList.length > 5) historyList.pop();

    localStorage.setItem("historyList", JSON.stringify(historyList));
    updateHistory();
}

function updateHistory() {
    document.getElementById("history").innerHTML =
        historyList.map(city => `<span class="tag" onclick="quickSearch('${city}')">${city}</span>`).join("");
}

function quickSearch(city) {
    document.getElementById("cityInput").value = city;
    updateWeather();
}

function getIcon(condition) {
    if (condition.includes("yağmur")) return "🌧️";
    if (condition.includes("bulut")) return "☁️";
    if (condition.includes("kar")) return "❄️";
    if (condition.includes("açık")) return "☀️";
    return "🌤️";
}

function getLocationWeather() {
    if (!navigator.geolocation) {
        alert("Tarayıcınız konum özelliğini desteklemiyor.");
        return;
    }

    navigator.geolocation.getCurrentPosition(async position => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=tr`
        );

        const data = await res.json();

        document.getElementById("cityInput").value = data.name;
        updateWeather();
    });
}

document.getElementById("cityInput").addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        updateWeather();
    }
});

window.onload = function() {
    updateFavorites();
    updateHistory();

    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        document.getElementById("cityInput").value = lastCity;
        updateWeather();
    }
};