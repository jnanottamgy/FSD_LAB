// Q10: Ticket Booking Counter using LEXICAL SCOPING and a CLOSURE.

// A. outer function that creates the variable tickets = 0
function ticketCounter() {
  let tickets = 0;                      // private: only bookTicket can touch it

  // B. inner function: +1 each call and display the message
  function bookTicket() {
    tickets = tickets + 1;
    let message = "Ticket booked. Total tickets: " + tickets;

    document.getElementById("output").innerHTML += message + "<br>";  // show on page
    console.log(message);                                              // show in console
    return message;
  }

  // C. return the inner function -> this forms the closure
  return bookTicket;
}

// D. call the returned function three times
let book = ticketCounter();
book();   // Ticket booked. Total tickets: 1
book();   // Ticket booked. Total tickets: 2
book();   // Ticket booked. Total tickets: 3

// extra: every click on the button books one more ticket (4, 5, 6 ...)
document.getElementById("bookBtn").onclick = function () {
  book();
};
