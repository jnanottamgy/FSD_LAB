// Q2: Convert month number to month name USING A CLOSURE.
// The outer function keeps the list of months PRIVATE.
// It returns an inner function that does the converting.

function createMonthConverter() {
  let months = ["January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"];

  return function (typed) {
    let text = String(typed).trim();          // what the user typed, spaces removed

    if (text === "") {
      return "Bad Number";                    // empty box
    }

    let num = Number(text);                   // "5" -> 5 , "abc" -> NaN

    if (isNaN(num) || num < 1 || num > 12) {
      return "Bad Number";                    // not a number OR outside 1..12
    }

    num = Math.trunc(num);                    // 4.7 -> 4  (strip the decimal part)
    return months[num - 1];                   // arrays start at 0: month 1 is months[0]
  };
}

let convert = createMonthConverter();         // convert = the inner function (the closure)

document.getElementById("convertBtn").onclick = function () {
  let typed = document.getElementById("monthNumber").value;      // read the input box
  document.getElementById("monthName").value = convert(typed);   // write the answer box
};
