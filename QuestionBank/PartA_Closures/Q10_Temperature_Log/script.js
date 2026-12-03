// Temperature Log (Closures): the list of readings is PRIVATE
function createTemperatureLog() {
  const readings = [];   // private list

  return {
    add: function (text) {
      const t = String(text).trim();
      if (t === "") return "Invalid Temperature";   // empty box
      const value = Number(t);
      if (isNaN(value)) return "Invalid Temperature";   // abc (negatives and decimals are fine)
      readings.push(value);
      return "Logged " + value + ". Readings: " + readings.length;
    },
    average: function () {
      if (readings.length === 0) return "No readings yet";
      let sum = 0;
      for (let i = 0; i < readings.length; i++) sum += readings[i];
      return "Average: " + (sum / readings.length).toFixed(2);
    },
    highest: function () {
      if (readings.length === 0) return "No readings yet";
      return "Highest: " + Math.max(...readings);
    },
    getReadings: function () {
      return readings.slice();   // a COPY, so the real list stays private
    }
  };
}

const tempLog = createTemperatureLog();

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("addBtn").addEventListener("click", function () {
  show(tempLog.add(document.getElementById("temperature").value));
});
document.getElementById("averageBtn").addEventListener("click", function () {
  show(tempLog.average());
});
document.getElementById("highestBtn").addEventListener("click", function () {
  show(tempLog.highest());
});
