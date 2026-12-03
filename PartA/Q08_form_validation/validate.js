// validate.js -- event handlers that check each field and show an alert on error.
// Each function returns true (ok) or false (error).

// /^[A-Za-z]+$/  means: from start (^) to end ($), ONLY letters, at least one (+)
function checkName(id, label) {
  let value = document.getElementById(id).value;
  if (!/^[A-Za-z]+$/.test(value)) {
    alert(label + " must contain only letters and cannot be empty.");
    return false;
  }
  return true;
}

function checkLastName() {
  return checkName("lastName", "Last name");
}

function checkFirstName() {
  return checkName("firstName", "First name");
}

function checkMiddleInitial() {
  let value = document.getElementById("middleInitial").value;
  if (!/^[A-Za-z]$/.test(value)) {           // exactly ONE letter
    alert("Middle initial must be exactly one letter.");
    return false;
  }
  return true;
}

function checkAge() {
  let value = document.getElementById("age").value;
  let age = Number(value);
  if (value.trim() === "" || isNaN(age) || age <= 17) {
    alert("Age must be a number greater than 17.");
    return false;
  }
  return true;
}

function checkWeight() {
  let value = document.getElementById("weight").value;
  let weight = Number(value);
  if (value.trim() === "" || isNaN(weight) || weight < 45 || weight > 75) {
    alert("Weight must be a number from 45 to 75.");
    return false;
  }
  return true;
}

// runs when Submit is clicked. && stops at the first field that is wrong.
function validateForm() {
  if (checkLastName() && checkFirstName() && checkMiddleInitial() && checkAge() && checkWeight()) {
    alert("All details are correct. Form submitted!");
  }
  return false;   // false = stay on this page (so you can show the output)
}
