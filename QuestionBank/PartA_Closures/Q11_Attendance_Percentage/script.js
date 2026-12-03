// Attendance Percentage (Closures): classes attended and held are PRIVATE
function createAttendance() {
  let attended = 0;
  let held = 0;

  function report() {   // a private helper, also inside the closure
    const pct = attended / held * 100;
    let line = "Attendance: " + pct.toFixed(2) + "% (" + attended + " of " + held + ")";
    if (pct < 75) line += " - Shortage";   // exactly 75 is NOT a shortage
    return line;
  }

  return {
    present: function () {
      attended++;
      held++;
      return report();
    },
    absent: function () {
      held++;
      return report();
    },
    percentage: function () {
      if (held === 0) return "No classes yet";
      return report();
    }
  };
}

const attendance = createAttendance();

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("presentBtn").addEventListener("click", function () {
  show(attendance.present());
});
document.getElementById("absentBtn").addEventListener("click", function () {
  show(attendance.absent());
});
document.getElementById("percentBtn").addEventListener("click", function () {
  show(attendance.percentage());
});
