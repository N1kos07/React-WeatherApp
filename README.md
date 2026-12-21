# Weather Forecast App – Original Implementation

This branch contains my original implementation of a weather forecasting app, which I built while learning React. An AI-enhanced version of this project, Daybreak, is available on the [main branch](https://github.com/N1kos07/React-WeatherApp/tree/main).

The app retrieves current weather data for a given city using the OpenWeatherMap API.

## Features

- Search for a city using the Search button or Enter.
- View the current temperature, humidity, and wind speed.
- Switch between Celsius and Fahrenheit without making another API request.
- Display loading feedback and error messages for invalid input, unknown cities, or failed requests.
- Responsive design for desktop and mobile devices.

## Technologies Used

- React
- JavaScript
- Vite
- CSS
- OpenWeatherMap API

## Run Locally

Make sure you have Node.js 20.19+ or 22.12+ and an [OpenWeatherMap API key](https://home.openweathermap.org/api_keys).

1. Open the project folder containing `package.json` and install the dependencies.

   ```sh
   npm ci
   ```

2. Create a `.env.local` file next to `package.json` and add your API key.

   ```env
   VITE_OPENWEATHER_API_KEY=your_key_here
   ```

3. Start the development server.

   ```sh
   npm run dev
   ```

4. Open the local URL displayed in the terminal.

Environment variables prefixed with `VITE_` are accessible to browser code. This setup is intended for local development. For public deployment, the API key should be stored server-side, with weather requests handled through a server endpoint.

## Project Structure

| File | Purpose |
| --- | --- |
| `src/App.jsx` | Handles city input, API requests, loading states, and errors. |
| `src/WeatherCard.jsx` | Displays weather information and handles temperature unit conversion. |
| `src/App.css` | Styles the search form and weather card. |
| `src/index.css` | Defines global styles. |

*[← Return to Daybreak (main branch)](https://github.com/N1kos07/React-WeatherApp/tree/main)*
