// Game Score Keeper (Closures): both scores are PRIVATE
function createScoreKeeper() {
  let scoreA = 0;
  let scoreB = 0;

  function toPoints(text) {   // whole number >= 1, otherwise NaN
    const t = String(text).trim();
    if (t === "") return NaN;
    const n = Number(t);
    if (!Number.isInteger(n) || n <= 0) return NaN;   // 2.5, 0, -1, abc -> NaN
    return n;
  }
  function scores() {
    return "Team A: " + scoreA + ", Team B: " + scoreB;
  }

  return {
    addA: function (text) {
      const n = toPoints(text);
      if (isNaN(n)) return "Invalid Points";
      scoreA += n;
      return scores();
    },
    addB: function (text) {
      const n = toPoints(text);
      if (isNaN(n)) return "Invalid Points";
      scoreB += n;
      return scores();
    },
    show: function () {
      return scores();
    },
    leader: function () {
      if (scoreA > scoreB) return "Team A leads";
      if (scoreB > scoreA) return "Team B leads";
      return "Tie";
    },
    reset: function () {
      scoreA = 0;
      scoreB = 0;
      return "Scores reset";
    }
  };
}

const game = createScoreKeeper();

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("addABtn").addEventListener("click", function () {
  show(game.addA(document.getElementById("points").value));
});
document.getElementById("addBBtn").addEventListener("click", function () {
  show(game.addB(document.getElementById("points").value));
});
document.getElementById("showBtn").addEventListener("click", function () {
  show(game.show() + " - " + game.leader());
});
document.getElementById("resetBtn").addEventListener("click", function () {
  show(game.reset());
});
