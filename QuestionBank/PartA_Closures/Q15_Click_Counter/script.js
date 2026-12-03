// Click Counter (Closures): the simplest closure. The count is PRIVATE
function createClickCounter() {
  let count = 0;

  return {
    click: function () {
      count++;
      return "Clicks: " + count;
    },
    reset: function () {
      count = 0;
      return "Clicks: " + count;
    }
  };
}

const clicks = createClickCounter();   // made ONCE (inside the click it would restart at 0 every time)

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("clickBtn").addEventListener("click", function () {
  show(clicks.click());
});
document.getElementById("resetBtn").addEventListener("click", function () {
  show(clicks.reset());
});
