const { Product, ProductVariant, sequelize } = require("../database/models");
const { Op } = require("sequelize");

class ProductRepository {
  async create(data) {
    const { variants, ...productData } = data;
    return await Product.create(
      { ...productData, variants },
      { include: [{ model: ProductVariant, as: "variants" }] },
    );
  }

  async findLowStock() {
    const products = await Product.findAll({
      where: { status: "active" },
      include: [{ model: ProductVariant, as: "variants" }],
    });
    const lowStock = [];

    for (const product of products) {
      const record = product.get({ plain: true });
      const minimumAmount = Number(record.minimum_amount);
      const variants = record.variants || [];

      if (record.minimum_stock_scope === "product") {
        const amount = variants.reduce(
          (total, variant) => total + Number(variant.amount),
          0,
        );
        if (amount < minimumAmount) {
          lowStock.push({
            ...record,
            amount,
            missing_amount: minimumAmount - amount,
          });
        }
        continue;
      }

      for (const variant of variants) {
        const amount = Number(variant.amount);
        if (amount < minimumAmount) {
          lowStock.push({
            ...record,
            variant,
            amount,
            minimum_amount: minimumAmount,
            missing_amount: minimumAmount - amount,
          });
        }
      }
    }

    return lowStock.sort(
      (first, second) =>
        first.amount - second.amount ||
        second.minimum_amount - first.minimum_amount ||
        first.name.localeCompare(second.name),
    );
  }

  async findById(id) {
    return await Product.findOne({
      where: { id },
      include: [{ model: ProductVariant, as: "variants" }],
    });
  }

  async findByVariantReference(reference) {
    return await ProductVariant.findOne({
      where: { reference },
    });
  }

  async findBySearchTerm(searchTerm) {
    return await Product.findAll({
      where: {
        status: "active",
        [Op.or]: [
          { name: { [Op.like]: `%${searchTerm}%` } },
          { "$variants.reference$": { [Op.like]: `%${searchTerm}%` } },
        ],
      },
      include: [{ model: ProductVariant, as: "variants" }],
      order: [["id", "ASC"]],
      subQuery: false,
    });
  }

  async findAll({ page = 1, limit = 10 } = {}) {
    const result = await Product.findAndCountAll({
      where: { status: "active" },
      include: [{ model: ProductVariant, as: "variants" }],
      distinct: true,
      limit,
      offset: (page - 1) * limit,
      order: [["id", "ASC"]],
    });

    return {
      products: result.rows,
      pagination: {
        page,
        limit,
        total: result.count,
        totalPages: Math.ceil(result.count / limit),
      },
    };
  }

  async findByCategoryId(categoryId) {
    return await Product.findAll({
      where: { category_id: categoryId, status: "active" },
      include: [{ model: ProductVariant, as: "variants" }],
    });
  }

  async update(id, data) {
    const { variants, ...productData } = data;
    await sequelize.transaction(async (transaction) => {
      const product = await Product.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!product) return;

      await product.update(productData, { transaction });

      for (const variantData of variants || []) {
        const { id: variantId, ...variantFields } = variantData;
        if (variantId === undefined) {
          await ProductVariant.create(
            { ...variantFields, product_id: product.id },
            { transaction },
          );
          continue;
        }

        const variant = await ProductVariant.findOne({
          where: { id: variantId, product_id: product.id },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!variant) {
          const error = new Error(
            `Product variant ${variantId} does not belong to this product`,
          );
          error.name = "ValidationError";
          throw error;
        }
        await variant.update(variantFields, { transaction });
      }
    });

    return await this.findById(id);
  }

  async archive(id) {
    await Product.update({ status: "archived" }, { where: { id } });

    return await this.findById(id);
  }
}

module.exports = new ProductRepository();
