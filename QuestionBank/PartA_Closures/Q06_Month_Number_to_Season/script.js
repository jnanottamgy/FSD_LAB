// Month Number to Season (Closures)
function createSeasonConverter() {
  // PRIVATE list: only the function returned below can see it
  const seasons = ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer",
                   "Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";          // abc
    if (n < 1 || n > 12) return "Bad Number";   // range checked on the number AS TYPED
    return seasons[Math.trunc(n) - 1];          // 6.8 -> 6 -> Summer
  };
}

const convertSeason = createSeasonConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("season").value = convertSeason(typed);
});
