// Yes or No Poll (Closures): both vote counts are PRIVATE
function createPoll() {
  let yes = 0;
  let no = 0;

  return {
    voteYes: function () {
      yes++;
      return "Vote recorded. Yes: " + yes + ", No: " + no;
    },
    voteNo: function () {
      no++;
      return "Vote recorded. Yes: " + yes + ", No: " + no;
    },
    results: function () {
      if (yes === 0 && no === 0) return "No votes yet";
      let winner = "Tie";
      if (yes > no) winner = "Yes wins";
      if (no > yes) winner = "No wins";
      return "Yes: " + yes + ", No: " + no + " - " + winner;
    }
  };
}

const poll = createPoll();

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("yesBtn").addEventListener("click", function () {
  show(poll.voteYes());
});
document.getElementById("noBtn").addEventListener("click", function () {
  show(poll.voteNo());
});
document.getElementById("resultBtn").addEventListener("click", function () {
  show(poll.results());
});
