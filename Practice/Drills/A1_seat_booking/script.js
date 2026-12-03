// Drill A1: a seat counter with a LIMIT, using a closure.
// booked is PRIVATE: only the inner function can read or change it.

function createSeatCounter(maxSeats) {
  let booked = 0;

  return function () {
    if (booked < maxSeats) {
      booked = booked + 1;
      return "Seat booked. Seats left: " + (maxSeats - booked);
    }
    return "Sorry, all seats are booked";
  };
}

let bookSeat = createSeatCounter(3);    // this hall has 3 seats

document.getElementById("bookBtn").onclick = function () {
  document.getElementById("status").value = bookSeat();
};
