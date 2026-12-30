document.addEventListener("DOMContentLoaded", () => {

    // Live date and time
    function updateDateTime() {
        const now = new Date();

        const dateElement = document.getElementById("current-date");
        const timeElement = document.getElementById("current-time");

        if (dateElement) {
            dateElement.textContent = now.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });
        }

        if (timeElement) {
            timeElement.textContent = now.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });
        }
    }

    updateDateTime();
    setInterval(updateDateTime, 1000);


    // Theme toggle
    const themeButton = document.getElementById("theme-toggle");

    if (localStorage.getItem("skycast-theme") === "light") {
        document.body.classList.add("light-theme");
    }

    if (themeButton) {

        function updateThemeIcon() {
            themeButton.textContent =
                document.body.classList.contains("light-theme")
                    ? "🌙 Dark Mode"
                    : "☀️ Light Mode";
        }

        updateThemeIcon();

        themeButton.addEventListener("click", () => {
            document.body.classList.toggle("light-theme");

            const selectedTheme =
                document.body.classList.contains("light-theme")
                    ? "light"
                    : "dark";

            localStorage.setItem("skycast-theme", selectedTheme);

            updateThemeIcon();
        });
    }


    // Search loading animation
    const searchForm = document.querySelector("form");
    const searchInput = document.querySelector('input[name="city"]');
    const searchButton = searchForm?.querySelector('button[type="submit"]');

    if (searchForm && searchInput) {

        searchForm.addEventListener("submit", (event) => {

            if (searchInput.value.trim() === "") {
                event.preventDefault();
                searchInput.focus();
                return;
            }

            if (searchButton) {
                searchButton.textContent = "Loading...";
                searchButton.disabled = true;
            }
        });
    }


    // =====================================
    // AQI DRAG AND SCROLL SLIDER
    // =====================================

    const aqiSlider = document.getElementById("aqiSlider");
    const sliderArrow = document.getElementById("sliderArrow");
    const sliderProgress = document.getElementById("sliderProgress");

    const aqiOverlay = document.getElementById("aqiOverlay");
    const aqiClose = document.getElementById("aqiClose");
    const aqiFrame = document.getElementById("aqiFrame");

    let isDragging = false;
    let startX = 0;
    let currentPosition = 0;


    // Open AQI dashboard
    function openAQI() {

        if (!aqiFrame.getAttribute("src")) {

            const params = new URLSearchParams(
                window.location.search
            );

            aqiFrame.src = "/aqi" +
                (params.toString() ? "?" + params : "");
        }

        aqiOverlay.classList.add("active");

        document.body.style.overflow = "hidden";

        setTimeout(() => {

            if (aqiFrame.contentWindow) {
                aqiFrame.contentWindow.scrollTo(0, 0);
            }

        }, 300);
    }


    // Close AQI dashboard
    function closeAQI() {

        aqiOverlay.classList.remove("active");

        document.body.style.overflow = "";

        resetSlider();
    }


    // Reset arrow
    function resetSlider() {

        currentPosition = 0;

        sliderArrow.style.transition = "left 0.4s ease";
        sliderProgress.style.transition = "width 0.4s ease";

        sliderArrow.style.left = "5px";
        sliderProgress.style.width = "0%";
    }


    if (
        aqiSlider &&
        sliderArrow &&
        sliderProgress &&
        aqiOverlay &&
        aqiClose &&
        aqiFrame
    ) {

        // Open AQI by normal mouse scrolling
        aqiSlider.addEventListener("wheel", (event) => {

            if (
                event.deltaY > 0 &&
                !aqiOverlay.classList.contains("active")
            ) {

                event.preventDefault();

                openAQI();
            }

        }, { passive: false });


        // Start dragging
        sliderArrow.addEventListener("pointerdown", (event) => {

            event.preventDefault();

            isDragging = true;
            startX = event.clientX;

            sliderArrow.setPointerCapture(event.pointerId);

            sliderArrow.style.transition = "none";
            sliderProgress.style.transition = "none";
        });


        // Move arrow
        sliderArrow.addEventListener("pointermove", (event) => {

            if (!isDragging) return;

            const distance = event.clientX - startX;

            const maxPosition =
                aqiSlider.clientWidth -
                sliderArrow.offsetWidth -
                10;

            if (maxPosition <= 0) return;

            currentPosition = Math.max(
                0,
                Math.min(distance, maxPosition)
            );

            sliderArrow.style.left =
                currentPosition + 5 + "px";

            sliderProgress.style.width =
                (currentPosition / maxPosition) * 100 + "%";

            // Open automatically at 85%
            if (currentPosition >= maxPosition * 0.85) {

                isDragging = false;

                openAQI();
            }
        });


        // Release arrow
        sliderArrow.addEventListener("pointerup", () => {

            if (!isDragging) return;

            isDragging = false;

            resetSlider();
        });


        // Cancel dragging
        sliderArrow.addEventListener("pointercancel", () => {

            if (!isDragging) return;

            isDragging = false;

            resetSlider();
        });


        // Close button
        aqiClose.addEventListener("click", closeAQI);


        // Escape key
        document.addEventListener("keydown", (event) => {

            if (
                event.key === "Escape" &&
                aqiOverlay.classList.contains("active")
            ) {

                closeAQI();
            }
        });
    }

});
const aqiTrigger = document.getElementById("aqiTrigger");

if (aqiTrigger) {
    aqiTrigger.addEventListener("wheel", function(event) {
        if (event.deltaY > 0) {
            event.preventDefault();
            window.location.href = "/aqi";
        }
    }, { passive: false });

    aqiTrigger.addEventListener("click", function() {
        window.location.href = "/aqi";
    });
}
const slider = document.getElementById("aqiSlider");
const thumb = document.getElementById("aqiThumb");
const progress = document.getElementById("aqiProgress");

if (slider && thumb && progress) {
    let dragging = false;
    let current = 0;

    thumb.addEventListener("pointerdown", function(event) {
        dragging = true;
        thumb.setPointerCapture(event.pointerId);
    });

    thumb.addEventListener("pointermove", function(event) {
        if (!dragging) return;

        const rect = slider.getBoundingClientRect();
        const max = slider.clientWidth - thumb.offsetWidth - 10;

        current = event.clientX - rect.left - thumb.offsetWidth / 2 - 5;
        current = Math.max(0, Math.min(current, max));

        thumb.style.left = (current + 5) + "px";
        progress.style.width = (current + 25) + "px";
    });

    thumb.addEventListener("pointerup", function() {
        if (!dragging) return;

        dragging = false;

        const max = slider.clientWidth - thumb.offsetWidth - 10;

        if (current >= max * 0.85) {
            window.location.href = "/aqi";
        } else {
            thumb.style.left = "5px";
            progress.style.width = "0px";
            current = 0;
        }
    });
}