// Semester Number to Year of Study (Closures)
function createYearConverter() {
  // PRIVATE list: only the function returned below can see it
  const years = ["First Year", "First Year", "Second Year", "Second Year",
                 "Third Year", "Third Year", "Fourth Year", "Fourth Year"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";         // abc
    if (n < 1 || n > 8) return "Bad Number";   // range checked on the number AS TYPED
    return years[Math.trunc(n) - 1];           // 5.5 -> 5 -> Third Year
  };
}

const convertYear = createYearConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("semesterNumber").value;
  document.getElementById("year").value = convertYear(typed);
});
