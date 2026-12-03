// queue.js  -- a QUEUE module (First In, First Out: like a line at a ticket counter)
let items = [];

function enqueue(element) {       // join at the back
  items.push(element);
  console.log("Enqueued " + element);
}

function dequeue() {              // leave from the front
  if (items.length === 0) {
    return "Queue is empty";
  }
  return items.shift();
}

function front() {                // look at the front without removing
  if (items.length === 0) {
    return "Queue is empty";
  }
  return items[0];
}

function isEmpty() {
  return items.length === 0;
}

function display() {
  console.log("Queue (front -> back): " + items.join(", "));
}

module.exports = {
  enqueue: enqueue,
  dequeue: dequeue,
  front: front,
  isEmpty: isEmpty,
  display: display
};
