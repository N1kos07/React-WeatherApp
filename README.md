<<<<<<< HEAD
# Weather Forecast App

A React app that looks up current weather by city using the OpenWeatherMap API.

## Features

- Search by city name using the Search button or Enter.
- View the current temperature, humidity, and wind speed.
- Switch the temperature between Celsius and Fahrenheit without making another API request.
- See loading feedback and messages for invalid input, unknown cities, or failed requests.

## Run locally

Use Node.js 20.19 or later in the Node 20 release line, or Node.js 22.12 or later. You also need an [OpenWeatherMap API key](https://home.openweathermap.org/api_keys).

1. Open the repository folder containing `package.json` and install the dependencies.

   ```sh
   npm ci
   ```

2. Create `.env.local` next to `package.json` and replace the placeholder with your own key.

   ```env
   VITE_OPENWEATHER_API_KEY=your_key_here
   ```

3. Start the development server and open the local URL printed by Vite.

   ```sh
   npm run dev
   ```

The `VITE_` key is available to browser code, so this setup is intended for local testing. For a public deployment, keep the key in a server-side environment variable and have the app call a server endpoint for weather data.

## How the code is organized

| File | Purpose |
| --- | --- |
| `src/App.jsx` | Handles city input, requests current weather, and manages loading and error states. |
| `src/WeatherCard.jsx` | Displays the weather result and converts the temperature when the unit changes. |
| `src/App.css`, `src/index.css` | Style the search form and weather card, including a responsive layout and reduced-motion support. |

React renders the interface, Vite runs the development server and builds the app, and OpenWeatherMap provides the weather data. Run `npm run lint` to check the code with Oxlint or `npm run build` to create a build in `dist/`.
=======
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
>>>>>>> 4a9a2017e3ee76dc8297c6f5aae3b46bc6ab4ec4
