// createDayConverter keeps the list of days PRIVATE inside it (closure)
function createDayConverter() {
  var days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // this inner function is returned; it can still see "days" later
  return function (typed) {
    var text = String(typed).trim();        // what the user typed, spaces removed
    if (text === "") {
      return "Bad Number";                  // empty box
    }
    var num = Number(text);                 // "4" -> 4, "abc" -> NaN
    if (isNaN(num) || num < 1 || num > 7) {
      return "Bad Number";                  // not a number, or out of range
    }
    num = Math.trunc(num);                  // 6.9 -> 6 (cut off decimal part)
    return days[num - 1];                   // arrays start at 0, so day 1 is days[0]
  };
}

var convert = createDayConverter();         // convert is now the inner function

document.getElementById("convertBtn").onclick = function () {
  var typed = document.getElementById("dayNumber").value;
  document.getElementById("dayName").value = convert(typed);
};
