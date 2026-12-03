// Library Shelf Copies (Closures): the number of copies on the shelf is PRIVATE
function createShelf(totalCopies) {
  let onShelf = totalCopies;   // private: every copy starts on the shelf

  return {
    borrow: function () {
      if (onShelf === 0) return "No copies left";   // guard BEFORE changing
      onShelf--;
      return "Borrowed. Copies on shelf: " + onShelf;
    },
    giveBack: function () {
      if (onShelf === totalCopies) return "All copies are already on the shelf";
      onShelf++;
      return "Returned. Copies on shelf: " + onShelf;
    },
    getCopies: function () {
      return onShelf;
    }
  };
}

const shelf = createShelf(3);   // made ONCE, at the top level

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("borrowBtn").addEventListener("click", function () {
  show(shelf.borrow());
});
document.getElementById("returnBtn").addEventListener("click", function () {
  show(shelf.giveBack());
});
