// main.js -- uses the two modules.   Run with:  node main.js
let stack = require("./stack.js");   // load our stack module
let queue = require("./queue.js");   // load our queue module

console.log("----- STACK -----");
stack.push(10);
stack.push(20);
stack.push(30);
stack.display();                                  // 10, 20, 30
console.log("Top element: " + stack.peek());      // 30
console.log("Popped: " + stack.pop());            // 30
stack.display();                                  // 10, 20

console.log("----- QUEUE -----");
queue.enqueue(10);
queue.enqueue(20);
queue.enqueue(30);
queue.display();                                  // 10, 20, 30
console.log("Front element: " + queue.front());   // 10
console.log("Dequeued: " + queue.dequeue());      // 10
queue.display();                                  // 20, 30
