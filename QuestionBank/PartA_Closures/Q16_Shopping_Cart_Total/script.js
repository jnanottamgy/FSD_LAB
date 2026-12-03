// Shopping Cart Total (Closures): the item count and total are PRIVATE
function createCart() {
  let items = 0;
  let total = 0;

  return {
    add: function (priceText, qtyText) {
      const p = String(priceText).trim();
      const q = String(qtyText).trim();
      if (p === "" || q === "") return "Invalid Item";   // empty boxes
      const price = Number(p);
      const qty = Number(q);
      if (isNaN(price) || price <= 0) return "Invalid Item";          // decimals allowed
      if (!Number.isInteger(qty) || qty < 1) return "Invalid Item";   // whole number >= 1
      items += qty;
      total += price * qty;
      return "Added. Items: " + items + ", Total: " + total.toFixed(2);
    },
    getTotal: function () {
      return "Total: " + total.toFixed(2);
    },
    clear: function () {
      items = 0;
      total = 0;
      return "Cart cleared";
    }
  };
}

const cart = createCart();

function show(msg) { document.getElementById("output").textContent = msg; }

document.getElementById("addBtn").addEventListener("click", function () {
  show(cart.add(document.getElementById("price").value, document.getElementById("quantity").value));
});
document.getElementById("totalBtn").addEventListener("click", function () {
  show(cart.getTotal());
});
document.getElementById("clearBtn").addEventListener("click", function () {
  show(cart.clear());
});
