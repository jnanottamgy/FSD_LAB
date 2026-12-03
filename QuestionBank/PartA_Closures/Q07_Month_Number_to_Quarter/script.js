// Month Number to Quarter (Closures)
function createQuarterConverter() {
  // PRIVATE list: only the function returned below can see it
  const quarters = ["Q1", "Q1", "Q1", "Q2", "Q2", "Q2", "Q3", "Q3", "Q3", "Q4", "Q4", "Q4"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";          // abc
    if (n < 1 || n > 12) return "Bad Number";   // range checked on the number AS TYPED
    return quarters[Math.trunc(n) - 1];         // 3.9 -> 3 -> Q1
  };
}

const convertQuarter = createQuarterConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("quarter").value = convertQuarter(typed);
});
