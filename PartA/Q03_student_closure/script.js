// Q3: Manage student data with a CLOSURE.
// cie and see are PRIVATE: they are only parameters of createStudent.
// Nobody outside can read or change them; only the inner functions can use them.

function createStudent(usn, subjectCode, subjectName, cie, see) {
  return {
    usn: usn,                      // public (anyone can read)
    subjectCode: subjectCode,      // public
    subjectName: subjectName,      // public

    getTotal: function () {        // inner function -> remembers cie and see (closure)
      return cie + see;
    },

    display: function () {
      return "USN: " + usn +
             " | Subject: " + subjectCode + " - " + subjectName +
             " | Total Marks: " + this.getTotal();
    }
  };
}

document.getElementById("showBtn").onclick = function () {
  let usn     = document.getElementById("usn").value;
  let subCode = document.getElementById("subCode").value;
  let subName = document.getElementById("subName").value;
  let cie     = Number(document.getElementById("cie").value);   // text -> number
  let see     = Number(document.getElementById("see").value);

  let student = createStudent(usn, subCode, subName, cie, see);

  document.getElementById("result").innerHTML =
    student.display() + "<br>" +
    "Trying student.cie from outside gives: " + student.cie;   // undefined -> it is private!

  console.log(student.display());
};
