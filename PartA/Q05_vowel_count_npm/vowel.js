// Q5: vowelCount() counts how many times EACH vowel appears.
// Run it with:   npm start
// (npm start runs the "start" script written in package.json -> "node vowel.js")

function vowelCount(str) {
  let counts = { a: 0, e: 0, i: 0, o: 0, u: 0 };   // one counter per vowel
  let lower = str.toLowerCase();                    // so "A" and "a" count the same

  for (let i = 0; i < lower.length; i++) {
    let ch = lower[i];
    if (counts[ch] !== undefined) {                 // is this character one of a,e,i,o,u ?
      counts[ch] = counts[ch] + 1;                  // yes -> add 1 to its counter
    }
  }
  return counts;
}

// use the text typed after "npm start --" if given, else the example from the question
let input = process.argv[2] || " Le Tour de France ";
let c = vowelCount(input);

console.log("Input: '" + input + "'");
console.log("a, e, i, o, and u appear, respectively, " +
            c.a + ", " + c.e + ", " + c.i + ", " + c.o + ", " + c.u + " times.");
