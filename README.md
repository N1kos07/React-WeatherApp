# Daybreak

Daybreak is a weather dashboard for checking current conditions and the next five days in any city. It uses React, JavaScript, Vite, and CSS, with live weather data from OpenWeatherMap.

## Features

- Search for a city or use **My location**.
- See the current temperature, feels-like temperature, humidity, and wind. Switch between Celsius and Fahrenheit without making another weather request.
- Select a day in the five-day forecast to see temperatures and precipitation chances in three-hour intervals.
- Save favorite cities and revisit recent searches. Both are stored in your browser.
- Check the selected city’s local time, sunrise, and sunset.
- Watch the illustrated backdrop change with the weather and time of day. The artwork is AI-generated and depicts an imagined shoreline. The app respects your reduced-motion settings.

## Run locally

You’ll need Node.js 22.12 or newer and npm. From the project folder, run:

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. Daybreak starts in Vancouver. Without an API key, it runs in demo mode with fictional weather. Try London for rain, Anchorage for snow, or Delhi for haze.

### Enable live weather

1. Get an [OpenWeatherMap API key](https://home.openweathermap.org/api_keys) with access to current weather, the 5-day / 3-hour forecast, and geocoding.
2. Copy `.env.example` to `.env.local` in the project folder. In PowerShell, run `Copy-Item .env.example .env.local`.
3. In `.env.local`, replace the placeholder with your key.

   ```env
   OPENWEATHER_API_KEY=your_api_key_here
   ```

4. Restart `npm run dev`. The **Demo data** label should disappear. Search for `Kyoto, JP` to test a city outside the demo list.

Keep the key in `.env.local`, which Git ignores. Use `OPENWEATHER_API_KEY` exactly as shown so the key stays server-side.

## Project structure

| Path | What it contains |
| --- | --- |
| `src/` | React components, search and weather state, forecast details, and styles |
| `server/` | Weather and geocoding requests, forecast grouping, and demo data |
| `public/` | Weather illustrations and other assets |
| `tests/` | API, forecast, and browser tests |

Vite serves the app and its API routes during local development. React calls the app’s own API, and the server uses the key to request data from OpenWeatherMap. The production build packages the frontend and API into a Cloudflare Worker.

The interface uses Lucide icons, Fontsource fonts, and GSAP ScrollTrigger. SunCalc estimates sunrise and sunset for demo cities. Playwright runs the browser tests.

## Tests

```sh
npm test
npm run build
```

To run the browser tests, install Chromium once and run the browser suite:

```sh
npx playwright install chromium
npm run test:browser
```

The tests use demo data or simulated API responses. To verify live weather, run the app with your own key and search for a city outside the demo list.

## Optional deployment

The app is configured for Cloudflare Workers. Set your Worker name in `wrangler.jsonc`, build and deploy the app, then add `OPENWEATHER_API_KEY` as a Worker secret.

```sh
npm run build
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 secret put OPENWEATHER_API_KEY
```

Open the deployed URL and test a city search. The Worker serves both the frontend and the API. A static-only host such as GitHub Pages can’t run the API as configured.

## Reflection

I started this project to learn React. Building the weather app helped me understand components, state, user input, and how to fetch data from an API.

I then used AI to redesign the interface and add features such as city autocomplete, saved locations, and a five-day forecast.

You can find the version I built myself (pre AI-redesign) on the [original-weather-app branch](https://github.com/N1kos07/React-WeatherApp/tree/original-weather-app).
