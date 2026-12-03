// Number to Number Word (Closures)
function createNumberWordConverter() {
  // PRIVATE list: only the function returned below can see it
  const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

  return function (text) {
    const trimmed = String(text).trim();
    if (trimmed === "") return "Bad Number";   // empty box (Number("") would be 0!)
    const n = Number(trimmed);
    if (isNaN(n)) return "Bad Number";         // abc
    if (n < 0 || n > 9) return "Bad Number";   // range checked on the number AS TYPED
    return words[Math.trunc(n)];               // 7.9 -> 7 -> Seven (no "- 1": the list starts at Zero)
  };
}

const convertWord = createNumberWordConverter();   // made ONCE, outside the click

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("number").value;
  document.getElementById("word").value = convertWord(typed);
});
