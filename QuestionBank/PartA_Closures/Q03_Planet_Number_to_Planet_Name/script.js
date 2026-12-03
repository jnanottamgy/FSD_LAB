// Planet Number to Planet Name (Closures)
function createPlanetConverter() {
  // PRIVATE list: only the function returned below can see it
  const planets = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";         // abc
    if (n < 1 || n > 8) return "Bad Number";   // range checked on the number AS TYPED
    return planets[Math.trunc(n) - 1];         // 3.6 -> 3 -> Earth
  };
}

const convertPlanet = createPlanetConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("planetNumber").value;
  document.getElementById("planetName").value = convertPlanet(typed);
});
