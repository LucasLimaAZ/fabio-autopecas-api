const assert = require("assert");
const saleService = require("../src/services/SaleService");
const { ProductVariant } = require("../src/database/models");

(async () => {
  const variantWithCustomPrice = {
    id: 10,
    reference: "FLT-001",
    sale_price: 39.9,
    amount: 5,
    product: { id: 1, name: "Filtro de Óleo", status: "active" },
    async save() {
      return this;
    },
  };

  ProductVariant.findByPk = async () => variantWithCustomPrice;

  saleService.validateItems([
    { product_variant_id: "10", quantity: 2, unit_price: "29.90" },
  ]);

  const customResult = await saleService.calculateSaleItems(
    [{ product_variant_id: 10, quantity: 2, unit_price: 29.9 }],
    { LOCK: { UPDATE: "UPDATE" } },
  );

  assert.strictEqual(customResult.total, "59.80");
  assert.strictEqual(customResult.items[0].unit_price, "29.90");
  assert.strictEqual(customResult.items[0].subtotal, "59.80");
  assert.strictEqual(variantWithCustomPrice.amount, 3);

  const variantWithDefaultPrice = {
    id: 11,
    reference: "VEL-001",
    sale_price: 18.5,
    amount: 4,
    product: { id: 2, name: "Vela", status: "active" },
    async save() {
      return this;
    },
  };

  ProductVariant.findByPk = async () => variantWithDefaultPrice;

  const defaultResult = await saleService.calculateSaleItems(
    [{ product_variant_id: 11, quantity: 2 }],
    { LOCK: { UPDATE: "UPDATE" } },
  );

  assert.strictEqual(defaultResult.total, "37.00");
  assert.strictEqual(defaultResult.items[0].unit_price, "18.50");
  assert.strictEqual(defaultResult.items[0].subtotal, "37.00");
  assert.strictEqual(variantWithDefaultPrice.amount, 2);

  console.log(
    "OK: sale item price override works and the selected variant stock is decremented.",
  );
})();
