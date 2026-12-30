const element = document.getElementById("air-data");

function readValue(name) {
    const value = element.dataset[name];

    if (value === "" || value === undefined) {
        return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

const aqi = readValue("aqi");

const pollutants = {
    pm25: readValue("pm25"),
    pm10: readValue("pm10"),
    co: readValue("co"),
    no2: readValue("no2"),
    so2: readValue("so2"),
    o3: readValue("o3")
};

function getStatus(value) {
    if (value <= 50) {
        return ["Good", "#22c55e", "Air quality is satisfactory."];
    }

    if (value <= 100) {
        return ["Moderate", "#eab308", "Air quality is acceptable for most people."];
    }

    if (value <= 150) {
        return ["Unhealthy for Sensitive Groups", "#f97316", "Sensitive people may be affected."];
    }

    if (value <= 200) {
        return ["Unhealthy", "#ef4444", "Air quality may affect everyone."];
    }

    if (value <= 300) {
        return ["Very Unhealthy", "#a855f7", "Health risk is elevated."];
    }

    return ["Hazardous", "#991b1b", "Serious air quality conditions."];
}

const gauge = document.querySelector(".gauge");
const statusText = document.getElementById("status");
const description = document.getElementById("description");
const valueText = document.getElementById("aqi-value");

if (aqi === null) {
    statusText.textContent = "Data unavailable";
    description.textContent = "Air quality data could not be loaded.";
} else {
    const [status, color, message] = getStatus(aqi);

    statusText.textContent = status;
    statusText.style.color = color;
    description.textContent = message;

    const angle = Math.min(Math.max(aqi, 0), 500) / 500 * 360;

    gauge.style.background =
        `conic-gradient(${color} ${angle}deg, #ffffff15 ${angle}deg)`;

    let current = 0;
    const start = performance.now();

    function animate(time) {
        const progress = Math.min((time - start) / 1200, 1);

        current = Math.round(aqi * progress);
        valueText.textContent = current;

        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }

    requestAnimationFrame(animate);
}

const limits = {
    pm25: 100,
    pm10: 150,
    co: 1000,
    no2: 200,
    so2: 200,
    o3: 180
};

Object.keys(pollutants).forEach(key => {
    const value = pollutants[key];
    const label = document.getElementById(key);
    const bar = document.getElementById("bar-" + key);

    if (value === null) {
        label.textContent = "--";
        return;
    }

    label.textContent = value.toFixed(1);

    setTimeout(() => {
        bar.style.width =
            Math.min(Math.max(value, 0) / limits[key] * 100, 100) + "%";
    }, 100);
});

if (typeof Chart !== "undefined") {
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: "#ffffff"
                }
            }
        },
        scales: {
            x: {
                ticks: { color: "#aab6c8" },
                grid: { color: "#ffffff08" }
            },
            y: {
                beginAtZero: true,
                ticks: { color: "#aab6c8" },
                grid: { color: "#ffffff10" }
            }
        }
    };

    new Chart(
        document.getElementById("pollutionChart"),
        {
            type: "bar",
            data: {
                labels: ["PM2.5", "PM10", "CO", "NO₂", "SO₂", "O₃"],
                datasets: [{
                    label: "Concentration",
                    data: Object.values(pollutants),
                    backgroundColor: [
                        "#38bdf8",
                        "#818cf8",
                        "#a78bfa",
                        "#2dd4bf",
                        "#f59e0b",
                        "#f472b6"
                    ],
                    borderRadius: 8
                }]
            },
            options: chartOptions
        }
    );

    new Chart(
        document.getElementById("particleChart"),
        {
            type: "bar",
            data: {
                labels: ["PM2.5", "PM10"],
                datasets: [{
                    label: "Particles",
                    data: [
                        pollutants.pm25,
                        pollutants.pm10
                    ],
                    backgroundColor: [
                        "#38bdf8",
                        "#a78bfa"
                    ],
                    borderRadius: 12,
                    barThickness: 55
                }]
            },
            options: chartOptions
        }
    );
}