// Drill A2: a bank account whose balance is PRIVATE (closure).
// createAccount returns an OBJECT holding three inner functions.
// All three remember the same balance variable.

function createAccount(openingBalance) {
  let balance = openingBalance;

  function toAmount(typed) {                 // helper: text -> number, or null if invalid
    let text = String(typed).trim();
    let amount = Number(text);
    if (text === "" || isNaN(amount) || amount <= 0) {
      return null;
    }
    return amount;
  }

  return {
    deposit: function (typed) {
      let amount = toAmount(typed);
      if (amount === null) {
        return "Invalid Amount";
      }
      balance = balance + amount;
      return "Balance: " + balance;
    },

    withdraw: function (typed) {
      let amount = toAmount(typed);
      if (amount === null) {
        return "Invalid Amount";
      }
      if (amount > balance) {
        return "Insufficient Balance";
      }
      balance = balance - amount;
      return "Balance: " + balance;
    },

    getBalance: function () {
      return balance;
    }
  };
}

let account = createAccount(1000);

document.getElementById("depositBtn").onclick = function () {
  let typed = document.getElementById("amount").value;
  document.getElementById("balance").value = account.deposit(typed);
};

document.getElementById("withdrawBtn").onclick = function () {
  let typed = document.getElementById("amount").value;
  document.getElementById("balance").value = account.withdraw(typed);
};
