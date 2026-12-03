// Event Ticket Counter (Closures): tickets sold is PRIVATE
function createTicketCounter(maxTickets) {
  let sold = 0;

  return {
    book: function () {
      if (sold >= maxTickets) return "Sold Out";   // guard BEFORE changing
      sold++;
      return "Ticket booked. Tickets sold: " + sold + ", Left: " + (maxTickets - sold);
    },
    cancel: function () {
      if (sold === 0) return "No tickets to cancel";
      sold--;
      return "Ticket cancelled. Tickets sold: " + sold + ", Left: " + (maxTickets - sold);
    },
    getSold: function () {
      return sold;
    }
  };
}

const counter = createTicketCounter(5);

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("bookBtn").addEventListener("click", function () {
  show(counter.book());
});
document.getElementById("cancelBtn").addEventListener("click", function () {
  show(counter.cancel());
});
