const assert = require("assert");
const productRepository = require("../src/repositories/ProductRepository");
const { Product } = require("../src/database/models");

(async () => {
  const originalFindAll = Product.findAll;
  Product.findAll = async () => [
    {
      get: () => ({
        id: 1,
        name: "Filtro",
        category_id: 1,
        minimum_amount: 1,
        minimum_stock_scope: "product",
        variants: [
          { id: 11, reference: "MARCA-A", amount: 1 },
          { id: 12, reference: "MARCA-B", amount: 0 },
        ],
      }),
    },
    {
      get: () => ({
        id: 2,
        name: "Vela",
        category_id: 1,
        minimum_amount: 1,
        minimum_stock_scope: "variant",
        variants: [
          { id: 21, reference: "VELA-A", amount: 1 },
          { id: 22, reference: "VELA-B", amount: 0 },
        ],
      }),
    },
  ];

  try {
    const lowStock = await productRepository.findLowStock();
    assert.strictEqual(lowStock.length, 1);
    assert.strictEqual(lowStock[0].id, 2);
    assert.strictEqual(lowStock[0].variant.reference, "VELA-B");
    assert.strictEqual(lowStock[0].missing_amount, 1);
  } finally {
    Product.findAll = originalFindAll;
  }

  console.log("OK: low stock respects product and variant scopes.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
