// Day Number to Day Name (Closures)
function createDayConverter() {
  // PRIVATE list: only the function returned below can see it
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";         // abc
    if (n < 1 || n > 7) return "Bad Number";   // range checked on the number AS TYPED
    return days[Math.trunc(n) - 1];            // 6.9 -> 6 -> Saturday
  };
}

const convertDay = createDayConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("dayNumber").value;
  document.getElementById("dayName").value = convertDay(typed);
});
