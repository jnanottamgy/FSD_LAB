// stack.js  -- a STACK module (Last In, First Out: like a pile of plates)
let items = [];

function push(element) {          // put on top
  items.push(element);
  console.log("Pushed " + element);
}

function pop() {                  // take from top
  if (items.length === 0) {
    return "Stack is empty";
  }
  return items.pop();
}

function peek() {                 // look at top without removing
  if (items.length === 0) {
    return "Stack is empty";
  }
  return items[items.length - 1];
}

function isEmpty() {
  return items.length === 0;
}

function display() {
  console.log("Stack (bottom -> top): " + items.join(", "));
}

// make these functions usable from other files
module.exports = {
  push: push,
  pop: pop,
  peek: peek,
  isEmpty: isEmpty,
  display: display
};
