// Number to Roman Numeral (Closures)
function createRomanConverter() {
  // PRIVATE list: only the function returned below can see it
  const pairs = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
                 [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
                 [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";            // abc
    if (n < 1 || n > 3999) return "Bad Number";   // range checked on the number AS TYPED
    let num = Math.trunc(n);                      // 4.7 -> 4
    let result = "";
    for (let i = 0; i < pairs.length; i++) {
      while (num >= pairs[i][0]) {   // take the biggest value that still fits
        result = result + pairs[i][1];
        num = num - pairs[i][0];
      }
    }
    return result;
  };
}

const convertRoman = createRomanConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("number").value;
  document.getElementById("roman").value = convertRoman(typed);
});
