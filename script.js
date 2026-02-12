// API Configuration
const API_KEY = 'YOUR_OPENWEATHERMAP_API_KEY'; // Get from https://openweathermap.org/api
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const errorMessage = document.getElementById('errorMessage');
const weatherContainer = document.getElementById('weatherContainer');

// Create particles on page load
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particle.style.animationDelay = Math.random() * 5 + 's';
        particlesContainer.appendChild(particle);
    }
}

// Initialize particles
createParticles();

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = searchInput.value.trim();
    if (city) {
        getWeatherByCity(city);
    }
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = searchInput.value.trim();
        if (city) {
            getWeatherByCity(city);
        }
    }
});

locationBtn.addEventListener('click', getWeatherByLocation);

// Get weather by city name
async function getWeatherByCity(city) {
    try {
        showLoading();
        const response = await fetch(
            `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric`
        );

        if (!response.ok) {
            throw new Error('City not found. Please try again.');
        }

        const data = await response.json();
        const forecast = await getForecast(data.coord.lat, data.coord.lon);
        const uvIndex = await getUVIndex(data.coord.lat, data.coord.lon);
        displayWeather(data, forecast, uvIndex);
        searchInput.value = '';
    } catch (err) {
        showError(err.message);
    }
}

// Get weather by current location
async function getWeatherByLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }

    try {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const response = await fetch(
                        `${BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`
                    );

                    if (!response.ok) {
                        throw new Error('Could not fetch weather data');
                    }

                    const data = await response.json();
                    const forecast = await getForecast(latitude, longitude);
                    const uvIndex = await getUVIndex(latitude, longitude);
                    displayWeather(data, forecast, uvIndex);
                } catch (err) {
                    showError('Error fetching weather data: ' + err.message);
                }
            },
            (err) => {
                showError('Unable to access your location. Please enable location services.');
            }
        );
    } catch (err) {
        showError(err.message);
    }
}

// Get 5-day forecast
async function getForecast(lat, lon) {
    try {
        const response = await fetch(
            `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        );

        if (!response.ok) {
            throw new Error('Could not fetch forecast');
        }

        return await response.json();
    } catch (err) {
        console.error('Forecast error:', err);
        return null;
    }
}

// Get UV Index
async function getUVIndex(lat, lon) {
    try {
        const response = await fetch(
            `${BASE_URL}/uvi?lat=${lat}&lon=${lon}&appid=${API_KEY}`
        );

        if (!response.ok) {
            throw new Error('Could not fetch UV Index');
        }

        return await response.json();
    } catch (err) {
        console.error('UV Index error:', err);
        return null;
    }
}

// Display weather information
function displayWeather(data, forecast, uvIndex) {
    const { name, sys, main, weather, wind, clouds, visibility } = data;
    const country = sys.country;
    const temp = Math.round(main.temp);
    const feelsLike = Math.round(main.feels_like);
    const maxTemp = Math.round(main.temp_max);
    const minTemp = Math.round(main.temp_min);
    const weatherIcon = `https://openweathermap.org/img/wn/${weather[0].icon}@4x.png`;
    const description = weather[0].main;
    const humidity = main.humidity;
    const windSpeed = wind.speed;
    const pressure = main.pressure;
    const visibilityKm = (visibility / 1000).toFixed(1);

    // Format times
    const sunrise = new Date(sys.sunrise * 1000).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
    const sunset = new Date(sys.sunset * 1000).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });

    // Update DOM
    document.getElementById('locationName').textContent = `${name}, ${country}`;
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    document.getElementById('temperature').textContent = `${temp}°C`;
    document.getElementById('weatherIcon').src = weatherIcon;
    document.getElementById('condition').textContent = `${description}`;
    document.getElementById('feelsLike').textContent = `Feels like ${feelsLike}°C`;
    document.getElementById('humidity').textContent = `${humidity}%`;
    document.getElementById('windSpeed').textContent = `${windSpeed.toFixed(1)} m/s`;
    document.getElementById('pressure').textContent = `${pressure} hPa`;
    document.getElementById('visibility').textContent = `${visibilityKm} km`;
    document.getElementById('maxTemp').textContent = `${maxTemp}°C`;
    document.getElementById('minTemp').textContent = `${minTemp}°C`;
    document.getElementById('sunrise').textContent = sunrise;
    document.getElementById('sunset').textContent = sunset;

    // Display UV Index
    if (uvIndex) {
        const uvValue = uvIndex.value.toFixed(1);
        document.getElementById('uvIndex').textContent = uvValue;
    }

    // Display forecast
    if (forecast) {
        displayForecast(forecast);
    }

    hideLoading();
    showWeather();
}

// Display 5-day forecast
function displayForecast(forecast) {
    const forecastContainer = document.getElementById('forecastContainer');
    forecastContainer.innerHTML = '';

    // Get forecast for every 8th item (24-hour intervals)
    const dailyForecasts = forecast.list.filter((item, index) => index % 8 === 0).slice(0, 5);

    dailyForecasts.forEach((item, index) => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        const temp = Math.round(item.main.temp);
        const icon = `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`;
        const condition = item.weather[0].main;

        const forecastItem = document.createElement('div');
        forecastItem.className = 'forecast-item';
        forecastItem.innerHTML = `
            <div class="forecast-day">${day}</div>
            <img src="${icon}" alt="${condition}" class="forecast-icon">
            <div class="forecast-temp">${temp}°C</div>
            <div class="forecast-condition">${condition}</div>
        `;

        forecastItem.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-15px) scale(1.05)';
        });

        forecastItem.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(-15px)';
        });

        forecastContainer.appendChild(forecastItem);
    });
}

// UI Helper Functions
function showLoading() {
    loading.classList.remove('hidden');
    error.classList.add('hidden');
    weatherContainer.classList.add('hidden');
}

function showError(message) {
    errorMessage.textContent = message;
    error.classList.remove('hidden');
    loading.classList.add('hidden');
    weatherContainer.classList.add('hidden');
}

function showWeather() {
    weatherContainer.classList.remove('hidden');
    loading.classList.add('hidden');
    error.classList.add('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

// Add ripple effect to buttons
document.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;

        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
    });
});

// Load weather on page load for demo
window.addEventListener('load', () => {
    // Optionally auto-load user's location
    // getWeatherByLocation();
});