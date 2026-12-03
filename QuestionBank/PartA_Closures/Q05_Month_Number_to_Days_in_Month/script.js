// Month Number to Days in Month (Closures)
function createDaysInMonthConverter() {
  // PRIVATE list: only the function returned below can see it
  const daysInMonth = ["31", "28", "31", "30", "31", "30", "31", "31", "30", "31", "30", "31"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";          // abc
    if (n < 1 || n > 12) return "Bad Number";   // range checked on the number AS TYPED
    return daysInMonth[Math.trunc(n) - 1];      // 2.5 -> 2 -> 28
  };
}

const convertDays = createDaysInMonthConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("days").value = convertDays(typed);
});
