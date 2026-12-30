from flask import Flask, render_template, request, send_from_directory
import requests
import sqlite3

app = Flask(__name__, template_folder=".")
import os
print("CURRENT FOLDER:", os.path.abspath("."))
session = requests.Session()
session.headers.update({
    "User-Agent": "SkyCastStudentProject/1.0"
}) 


# DATABASE

def init_database():

    conn = sqlite3.connect("subscribers.db")

    conn.execute("""
        CREATE TABLE IF NOT EXISTS subscribers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            city TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


init_database()


# CSS AND JAVASCRIPT ROUTES
@app.route("/logo.png")
def logo():
    return send_from_directory(".", "logo.png")

@app.route("/style.css")
def css():
    return send_from_directory(".", "style.css")


@app.route("/script.js") 
def javascript():
    return send_from_directory(".", "script.js")


@app.route("/aqi.css")
def aqi_css():
    return send_from_directory(".", "aqi.css")


@app.route("/aqi.js")
def aqi_js():
    return send_from_directory(".", "aqi.js")


# WEATHER CODE AND ICON

def get_weather_info(code):

    if code == 0:
        return "Clear Sky", "☀️"

    elif code in [1, 2, 3]:
        return "Partly Cloudy", "🌤️"

    elif code in [45, 48]:
        return "Foggy", "🌫️"

    elif code in [51, 53, 55, 56, 57]:
        return "Drizzle", "🌦️"

    elif code in [61, 63, 65, 66, 67]:
        return "Rainy", "🌧️"

    elif code in [71, 73, 75, 77, 85, 86]:
        return "Snowy", "🌨️"

    elif code in [80, 81, 82]:
        return "Rain Showers", "🌦️"

    elif code in [95, 96, 99]:
        return "Thunderstorm", "⛈️"

    else:
        return "Unknown", "☁️"


# LOCATION SEARCH

def get_location(city):

    geo_url = "https://geocoding-api.open-meteo.com/v1/search"
    map_url = "https://nominatim.openstreetmap.org/search"

    parts = [
        part.strip()
        for part in city.split(",")
        if part.strip()
    ]

    if not parts:
        return None

    if len(parts) > 1 or city.isdigit():

        response = session.get(
            map_url,
            params={
                "q": city,
                "format": "json",
                "limit": 1,
                "addressdetails": 1
            },
            timeout=15
        )

        response.raise_for_status()
        results = response.json()

        if results:
            location = results[0]

            return (
                float(location["lat"]),
                float(location["lon"]),
                location["display_name"]
            )

    if len(parts) == 1 and not city.isdigit():

        response = session.get(
            geo_url,
            params={
                "name": city,
                "count": 5,
                "language": "en",
                "format": "json"
            },
            timeout=15
        )

        response.raise_for_status()
        results = response.json().get("results", [])

        if results:
            location = results[0]

            return (
                location["latitude"],
                location["longitude"],
                f"{location['name']}, {location['country']}"
            )

    return None


# DAILY WEATHER REPORT PAGE

@app.route("/subscribe", methods=["GET", "POST"])
def subscribe():

    print("TEMPLATE PATH:", app.jinja_loader.get_source(
        app.jinja_env, "subscribe.html"
    )[1])

    message = ""

    if request.method == "POST":

        email = request.form.get(
            "email", ""
        ).strip().lower()

        city = request.form.get(
            "city", ""
        ).strip()

        if not email or not city:

            message = "Please enter your email and city."

        else:

            try:

                location = get_location(city)

                if location is None:

                    message = "City not found. Please try again."

                else:

                    latitude, longitude, city_name = location

                    conn = sqlite3.connect("subscribers.db")

                    try:

                        conn.execute(
                            """
                            INSERT INTO subscribers (email, city)
                            VALUES (?, ?)
                            ON CONFLICT(email)
                            DO UPDATE SET city = excluded.city
                            """,
                            (email, city_name)
                        )

                        conn.commit()

                    finally:

                        conn.close()

                    message = (
                        "Subscription saved successfully! "
                        "Preferred city: " + city_name
                    )

            except requests.RequestException:

                message = (
                    "Unable to verify your city. "
                    "Please try again."
                )

            except sqlite3.Error as error:

                print("Database Error:", error)

                message = (
                    "Unable to save subscription. "
                    "Please try again."
                )

    return render_template(
        "subscribe.html",
        message=message
    )


# HOME WEATHER PAGE

@app.route("/", methods=["GET", "POST"])
def home():

    if request.method == "GET":
        return render_template("index.html")

    city = request.form.get("city", "").strip()

    if not city:
        return render_template(
            "index.html",
            error="Please enter a city or village name."
        )

    try:

        location = get_location(city)

        if location is None:
            return render_template(
                "index.html",
                error="Location not found."
            )

        latitude, longitude, city_name = location

        weather_response = session.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": latitude,
                "longitude": longitude,

                "current": (
                    "temperature_2m,"
                    "relative_humidity_2m,"
                    "apparent_temperature,"
                    "weather_code,"
                    "wind_speed_10m,"
                    "visibility"
                ),

                "hourly": (
                    "temperature_2m,"
                    "weather_code"
                ),

                "daily": (
                    "weather_code,"
                    "temperature_2m_max,"
                    "temperature_2m_min,"
                    "sunrise,"
                    "sunset,"
                    "uv_index_max"
                ),

                "timezone": "auto",
                "forecast_days": 7
            },
            timeout=15
        )

        weather_response.raise_for_status()
        weather_data = weather_response.json()

        current = weather_data["current"]
        hourly = weather_data["hourly"]
        daily = weather_data["daily"]

        temperature = current["temperature_2m"]
        feels_like = current["apparent_temperature"]
        humidity = current["relative_humidity_2m"]
        wind_speed = current["wind_speed_10m"]
        weather_code = current["weather_code"]

        visibility = round(
            current["visibility"] / 1000, 1
        )

        weather_description, weather_icon = (
            get_weather_info(weather_code)
        )

        sunrise = daily["sunrise"][0].split("T")[1]
        sunset = daily["sunset"][0].split("T")[1]

        uv_index = daily["uv_index_max"][0] 
  
        hourly_forecast = []
        current_hour = current["time"][:13]

        for index, timestamp in enumerate(hourly["time"]):

            if timestamp[:13] >= current_hour:

                code = hourly["weather_code"][index]
                description, icon = get_weather_info(code)

                hourly_forecast.append({
                    "time": timestamp.split("T")[1],
                    "temperature": hourly["temperature_2m"][index],
                    "icon": icon
                })

            if len(hourly_forecast) == 12:
                break

        weekly_forecast = []

        for index, date in enumerate(daily["time"]):

            code = daily["weather_code"][index]
            description, icon = get_weather_info(code)

            weekly_forecast.append({
                "date": date,
                "description": description,
                "icon": icon,
                "max_temp": daily["temperature_2m_max"][index],
                "min_temp": daily["temperature_2m_min"][index]
            })

        return render_template(
            "index.html",

            city=city_name,
            latitude=latitude,
            longitude=longitude,

            temperature=temperature,
            feels_like=feels_like,
            humidity=humidity,
            wind_speed=wind_speed,
            weather_code=weather_code,
            weather_description=weather_description,
            weather_icon=weather_icon,
            sunrise=sunrise,
            sunset=sunset,
            uv_index=uv_index,
            visibility=visibility,

            hourly_forecast=hourly_forecast,
            weekly_forecast=weekly_forecast
        )

    except (
        requests.RequestException,
        KeyError,
        TypeError,
        ValueError
    ) as error:

        print("Weather Error:", error)

        return render_template(
            "index.html",
            error="Unable to fetch weather data."
        )


# AIR QUALITY PAGE

@app.route("/aqi")
def aqi():

    latitude = request.args.get("lat", "31.32556")
    longitude = request.args.get("lon", "75.57917")
    city = request.args.get("city", "Jalandhar")

    try:

        response = session.get(
            "https://air-quality-api.open-meteo.com/v1/air-quality",

            params={
                "latitude": latitude,
                "longitude": longitude,

                "current": (
                    "us_aqi,"
                    "pm10,"
                    "pm2_5,"
                    "carbon_monoxide,"
                    "nitrogen_dioxide,"
                    "sulphur_dioxide,"
                    "ozone"
                ),

                "timezone": "auto"
            },

            timeout=15
        )

        response.raise_for_status()

        data = response.json()["current"]

        return render_template(
            "aqi.html",

            city=city,
            aqi=data.get("us_aqi"),
            pm25=data.get("pm2_5"),
            pm10=data.get("pm10"),
            co=data.get("carbon_monoxide"),
            no2=data.get("nitrogen_dioxide"),
            so2=data.get("sulphur_dioxide"),
            ozone=data.get("ozone")
        )

    except (
        requests.RequestException,
        KeyError,
        TypeError,
        ValueError
    ) as error:

        print("AQI Error:", error)

        return render_template(
            "aqi.html",

            city=city,
            aqi=None,
            pm25=None,
            pm10=None,
            co=None,
            no2=None,
            so2=None,
            ozone=None,

            error="Unable to fetch air quality data."
        )


# START SERVER

if __name__ == "__main__":
    app.run(debug=True) 