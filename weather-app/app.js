const API = "https://api.open-meteo.com/v1/forecast";
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const state = { unit: "celsius", place: null, weather: null, suggestions: [], debounce: null };
const $ = (id) => document.getElementById(id);
const weatherCodes = {
  0:["Clear sky","☀"],1:["Mainly clear","🌤"],2:["Partly cloudy","⛅"],3:["Overcast","☁"],
  45:["Fog","🌫"],48:["Depositing rime fog","🌫"],51:["Light drizzle","🌦"],53:["Drizzle","🌦"],55:["Dense drizzle","🌧"],
  56:["Freezing drizzle","🌧"],57:["Dense freezing drizzle","🌧"],61:["Slight rain","🌦"],63:["Moderate rain","🌧"],65:["Heavy rain","🌧"],
  66:["Freezing rain","🌧"],67:["Heavy freezing rain","🌧"],71:["Slight snow","🌨"],73:["Moderate snow","🌨"],75:["Heavy snow","❄"],
  77:["Snow grains","🌨"],80:["Rain showers","🌦"],81:["Moderate showers","🌧"],82:["Violent showers","⛈"],
  85:["Snow showers","🌨"],86:["Heavy snow showers","❄"],95:["Thunderstorm","⛈"],96:["Thunderstorm with hail","⛈"],99:["Severe thunderstorm with hail","⛈"]
};
const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function celsius(value){return state.unit==="fahrenheit" ? value*9/5+32 : value}
function temp(value){return Math.round(celsius(value))+"°"}
function wind(value){return Math.round(value)+" km/h"}
function condition(code){return weatherCodes[code] || ["Unknown conditions","◌"]}
function localDate(value, options){return new Intl.DateTimeFormat(undefined,{timeZone:state.weather?.timezone,...options}).format(new Date(value))}
function setStatus(message="",isError=false){$("status").textContent=message;$("status").style.color=isError?"#ff9f9f":"#ffcf9e"}
function uvLabel(value){if(value<3)return "Low";if(value<6)return "Moderate";if(value<8)return "High";if(value<11)return "Very high";return "Extreme"}
function degrees(value){return ["N","NE","E","SE","S","SW","W","NW"][Math.round(value/45)%8]}
async function fetchWeather(place){
  setStatus("Loading forecast…");
  $("dashboard").setAttribute("aria-busy","true");
  try{
    const params=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,current:"temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m",hourly:"temperature_2m,precipitation_probability,weather_code",daily:"weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",timezone:"auto",forecast_days:"7",forecast_hours:"24"});
    const response=await fetch(API+"?"+params);
    if(!response.ok)throw new Error("Weather service returned "+response.status);
    const data=await response.json();
    if(data.error)throw new Error(data.reason||"Weather data is unavailable.");
    state.place=place;state.weather=data;render();
    setStatus("");$("dashboard").setAttribute("aria-busy","false");
    $("updated").textContent="Updated "+localDate(data.current.time,{hour:"2-digit",minute:"2-digit"});
  }catch(error){setStatus("Could not load weather. "+error.message+" Check your connection and try again.",true);$("dashboard").setAttribute("aria-busy","false")}
}
function render(){
  const d=state.weather,c=d.current,day=d.daily;
  const [desc,icon]=condition(c.weather_code);
  $("location-name").textContent=state.place.name;
  $("location-region").textContent=[state.place.admin1,state.place.country].filter(Boolean).join(", ");
  $("today-date").textContent=localDate(c.time,{weekday:"short",day:"numeric",month:"short"});
  $("current-icon").textContent=icon;
  $("current-temp").innerHTML=esc(temp(c.temperature_2m).replace("°",""))+'<span>°</span>';
  $("current-description").textContent=desc;
  $("feels-like").textContent="Feels like "+temp(c.apparent_temperature);
  $("high-low").textContent="H: "+temp(day.temperature_2m_max[0])+"   L: "+temp(day.temperature_2m_min[0]);
  $("daylight").textContent="Sunset "+localDate(day.sunset[0],{hour:"2-digit",minute:"2-digit"});
  $("stat-feels").textContent=temp(c.apparent_temperature);
  $("stat-humidity").textContent=c.relative_humidity_2m+"%";
  $("stat-wind").textContent=wind(c.wind_speed_10m);
  $("wind-direction").textContent=degrees(c.wind_direction_10m)+" · "+Math.round(c.wind_direction_10m)+"°";
  $("stat-uv").textContent=Number(day.uv_index_max[0]).toFixed(1);
  $("uv-note").textContent=uvLabel(day.uv_index_max[0])+" exposure";
  renderHourly();renderDaily();
}
function renderHourly(){
  const d=state.weather,h=d.hourly;
  $("hourly-list").innerHTML=h.time.slice(0,24).map((time,i)=>{
    const [desc,icon]=condition(h.weather_code[i]);
    const label=i===0?"Now":localDate(time,{hour:"numeric"});
    return '<div class="hour-item" title="'+esc(desc)+'"><span class="hour-time">'+esc(label)+'</span><span class="hour-icon" aria-hidden="true">'+icon+'</span><strong class="hour-temp">'+esc(temp(h.temperature_2m[i]))+'</strong><span class="hour-rain">'+(h.precipitation_probability[i]??0)+'% rain</span></div>';
  }).join("");
}
function renderDaily(){
  const d=state.weather.daily;
  const min=Math.min(...d.temperature_2m_min),max=Math.max(...d.temperature_2m_max),span=Math.max(1,max-min);
  $("daily-list").innerHTML=d.time.map((date,i)=>{
    const [desc,icon]=condition(d.weather_code[i]);
    const left=((d.temperature_2m_min[i]-min)/span)*100;
    const width=Math.max(8,((d.temperature_2m_max[i]-d.temperature_2m_min[i])/span)*100);
    const day=i===0?"Today":localDate(date,{weekday:"long"});
    return '<div class="day-row"><div class="day-name">'+day+'<span class="day-date">'+localDate(date,{day:"numeric",month:"short"})+'</span></div><div class="day-condition"><span aria-hidden="true">'+icon+'</span><span>'+esc(desc)+'</span></div><div class="day-range"><span>'+esc(temp(d.temperature_2m_min[i]))+'</span><div class="range-track" style="margin-left:'+left.toFixed(1)+'%;width:'+width.toFixed(1)+'%"></div><span>'+esc(temp(d.temperature_2m_max[i]))+'</span></div><div class="day-rain">'+(d.precipitation_probability_max[i]??0)+'% rain</div></div>';
  }).join("");
}
async function searchPlaces(query){
  const params=new URLSearchParams({name:query,count:"6",language:"en",format:"json"});
  const response=await fetch(GEO_API+"?"+params);
  if(!response.ok)throw new Error("City search is temporarily unavailable.");
  const data=await response.json();return data.results||[];
}
function choosePlace(place){$("suggestions").hidden=true;$("city-search").value="";fetchWeather(place)}
$("search-form").addEventListener("submit",async event=>{
  event.preventDefault();const query=$("city-search").value.trim();if(!query)return;
  const button=$("search-form").querySelector("button");button.disabled=true;
  try{const results=await searchPlaces(query);if(!results.length){setStatus("No matching city found. Try another spelling or a nearby city.",true);return}if(results.length>1){showSuggestions(results);setStatus("Choose the correct location from the results.");return}choosePlace(results[0]);setStatus("")}
  catch(error){setStatus(error.message,true)}finally{button.disabled=false}
});
function showSuggestions(results){
  const box=$("suggestions");box.innerHTML="";
  results.forEach(place=>{
    const button=document.createElement("button");button.type="button";button.className="suggestion";button.setAttribute("role","option");
    button.textContent=[place.name,place.admin1,place.country].filter(Boolean).join(", ");
    button.addEventListener("click",()=>choosePlace(place));box.appendChild(button);
  });box.hidden=false;
}
$("city-search").addEventListener("input",()=>{
  clearTimeout(state.debounce);const query=$("city-search").value.trim();
  if(query.length<3){$("suggestions").hidden=true;return}
  state.debounce=setTimeout(async()=>{try{const results=await searchPlaces(query);if(results.length)showSuggestions(results);else $("suggestions").hidden=true}catch{$("suggestions").hidden=true}},350);
});
document.addEventListener("click",event=>{if(!event.target.closest(".search"))$("suggestions").hidden=true});
$("location-button").addEventListener("click",()=>{
  if(!navigator.geolocation){setStatus("Location is not supported by this browser.",true);return}
  const button=$("location-button");button.disabled=true;setStatus("Getting your location…");
  navigator.geolocation.getCurrentPosition(async position=>{
    try{const {latitude,longitude}=position.coords;const params=new URLSearchParams({latitude,longitude,count:"1",language:"en",format:"json"});const response=await fetch(GEO_API+"?"+params);const data=await response.json();const place=data.results?.[0]||{name:"Your location",latitude,longitude,country:""};place.latitude=latitude;place.longitude=longitude;choosePlace(place)}
    catch{fetchWeather({name:"Your location",latitude:position.coords.latitude,longitude:position.coords.longitude,country:""})}
    finally{button.disabled=false}
  },error=>{const messages={1:"Location permission was denied. Allow location access in your browser settings.",2:"Your location could not be determined.",3:"Location request timed out."};setStatus(messages[error.code]||"Could not access your location.",true);button.disabled=false},{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
});
$("unit-toggle").addEventListener("click",()=>{
  state.unit=state.unit==="celsius"?"fahrenheit":"celsius";
  $("celsius-label").classList.toggle("unit-active",state.unit==="celsius");
  $("fahrenheit-label").classList.toggle("unit-active",state.unit==="fahrenheit");
  if(state.weather)render();
});
const initialPlace={name:"Mbombela",admin1:"Mpumalanga",country:"South Africa",latitude:-25.4658,longitude:30.9853};
fetchWeather(initialPlace);
