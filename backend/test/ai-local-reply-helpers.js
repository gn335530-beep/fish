/* 在地直回 formatter 測試共用：與 get_local_conditions 相同形狀的假結果。 */

function weather(overrides) {
  return Object.assign({
    current_temperature_c: 21.9,
    current_weather_text: "陰",
    current_wind_speed_kmh: 11,
    current_wind_scale: 2,
    current_wind_direction_text: "東北",
    current_wind_gust_kmh: null,
    current_wind_gust_scale: null,
    today: {
      date: "2026-12-01",
      weather_text: "陰",
      high_c: 22,
      low_c: 22,
      rain_probability: 0,
      wind_speed_kmh: 11,
      wind_scale: 2,
      wind_direction_text: "東北"
    },
    days: []
  }, overrides || {});
}

function weatherLocal(overrides) {
  const local = {
    found: true,
    mode: "weather",
    city: "澎湖縣",
    timezone: "Asia/Taipei",
    weather: weather(),
    observation: {
      station_name: "澎湖測站",
      observed_at: "2026-12-01T20:00:00+08:00",
      temperature_c: 21.9
    },
    observation_error: null
  };
  return Object.assign(local, overrides || {});
}

function seaWeather(overrides) {
  return weather(Object.assign({
    current_temperature_c: null,
    current_weather_text: "陰天",
    current_wind_speed_kmh: 23.2,
    current_wind_scale: 4,
    current_wind_gust_kmh: 33.1,
    current_wind_gust_scale: 5,
    today: {
      date: "2026-12-01",
      weather_text: "陰天",
      high_c: 22,
      low_c: 22,
      rain_probability: 0,
      wind_speed_kmh: 23.2,
      wind_scale: 4,
      wind_direction_text: "東北"
    }
  }, overrides || {}));
}

function seaLocal(overrides) {
  const local = {
    found: true,
    mode: "sea",
    city: "澎湖縣",
    sea_area: "澎湖海面",
    timezone: "Asia/Taipei",
    marine: {
      wave_height_m: 0.66,
      wave_direction_text: "東北",
      wave_period_s: 4.2,
      sea_temperature_c: 25
    },
    weather: seaWeather(),
    tide: {
      station: "澎湖",
      location: "澎湖縣馬公市",
      today: {
        date: "2026-12-01",
        high: [{ time: "16:49" }, { time: "03:33" }],
        low: [{ time: "22:47" }, { time: "10:05" }]
      },
      tomorrow: null
    },
    errors: { marine: null, weather: null, tide: null }
  };
  return Object.assign(local, overrides || {});
}

module.exports = {
  weather: weather,
  weatherLocal: weatherLocal,
  seaWeather: seaWeather,
  seaLocal: seaLocal
};
