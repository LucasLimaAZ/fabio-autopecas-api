const productRepository = require("../repositories/ProductRepository");
const categoryRepository = require("../repositories/CategoryRepository");

class ProductService {
  async create(data) {
    this.validateProduct(data);
    this.validateVariants(data.variants, true);

    const category = await categoryRepository.findById(data.category_id);
    if (!category) {
      throw new Error("Category not found");
    }

    await this.validateVariantReferences(data.variants);
    return await productRepository.create(data);
  }

  async findAll({ page = 1, limit = 10 } = {}) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    if (
      !Number.isInteger(parsedPage) ||
      parsedPage < 1 ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      const error = new Error(
        "page must be a positive integer and limit must be between 1 and 100",
      );
      error.name = "ValidationError";
      throw error;
    }

    return await productRepository.findAll({
      page: parsedPage,
      limit: parsedLimit,
    });
  }

  async findById(id) {
    if (!id) {
      throw new Error("Product id is required");
    }

    const product = await productRepository.findById(id);
    if (!product) {
      throw new Error("Product not found");
    }

    return product;
  }

  async findBySearchTerm(searchTerm) {
    if (typeof searchTerm !== "string" || !searchTerm.trim()) {
      const error = new Error("Search term is required");
      error.name = "ValidationError";
      throw error;
    }

    return await productRepository.findBySearchTerm(searchTerm.trim());
  }

  async findLowStock() {
    return await productRepository.findLowStock();
  }

  async update(id, data) {
    if (!id) {
      throw new Error("Product id is required");
    }

    const product = await productRepository.findById(id);
    if (!product) {
      throw new Error("Product not found");
    }

    this.validateProduct(data, product);
    if (data.variants !== undefined) {
      this.validateVariants(data.variants, false, product.variants);
      await this.validateVariantReferences(data.variants, product.variants);
    }

    if (data.category_id !== undefined) {
      const category = await categoryRepository.findById(data.category_id);
      if (!category) {
        throw new Error("Category not found");
      }
    }

    return await productRepository.update(id, data);
  }

  async delete(id) {
    if (!id) {
      throw new Error("Product id is required");
    }

    const product = await productRepository.findById(id);
    if (!product) {
      throw new Error("Product not found");
    }

    await productRepository.archive(id);
  }

  validateProduct(data, existingProduct) {
    if (
      (!existingProduct || data.name !== undefined) &&
      (typeof data.name !== "string" || !data.name.trim())
    ) {
      this.throwValidationError("name is required");
    }

    if (
      !existingProduct &&
      (!Number.isInteger(Number(data.category_id)) ||
        Number(data.category_id) < 1)
    ) {
      this.throwValidationError("category_id is required");
    }

    const minimumAmount = data.minimum_amount;
    if (
      minimumAmount !== undefined &&
      (minimumAmount === null ||
        (typeof minimumAmount === "string" && !minimumAmount.trim()) ||
        !Number.isInteger(Number(minimumAmount)) ||
        Number(minimumAmount) < 0)
    ) {
      this.throwValidationError("minimum_amount must be a non-negative integer");
    }

    const scope = data.minimum_stock_scope;
    if (
      scope !== undefined &&
      !["product", "variant"].includes(scope)
    ) {
      this.throwValidationError(
        "minimum_stock_scope must be product or variant",
      );
    }

  }

  validateVariants(variants, required, existingVariants = []) {
    if (
      !Array.isArray(variants) ||
      (required && variants.length === 0)
    ) {
      this.throwValidationError("At least one product variant is required");
    }

    const existingById = new Map(
      existingVariants.map((variant) => [Number(variant.id), variant]),
    );
    const variantIds = new Set();
    const references = new Set();

    for (const variant of variants) {
      if (!variant || typeof variant !== "object") {
        this.throwValidationError("Each product variant must be an object");
      }

      const current =
        variant.id === undefined
          ? null
          : existingById.get(Number(variant.id));
      if (variant.id !== undefined) {
        if (!current || variantIds.has(Number(variant.id))) {
          this.throwValidationError("Invalid or duplicate product variant id");
        }
        variantIds.add(Number(variant.id));
      }

      if (
        variant.id === undefined &&
        (typeof variant.reference !== "string" || !variant.reference.trim())
      ) {
        this.throwValidationError("Variant reference is required");
      }
      if (
        variant.reference !== undefined &&
        (typeof variant.reference !== "string" || !variant.reference.trim())
      ) {
        this.throwValidationError("Variant reference is required");
      }
      if (variant.reference !== undefined) {
        variant.reference = variant.reference.trim();
      }
      if (
        variant.reference &&
        references.has(variant.reference.trim().toLowerCase())
      ) {
        this.throwValidationError("Variant references must be unique");
      }
      if (variant.reference) {
        references.add(variant.reference.trim().toLowerCase());
      }

      const amount =
        variant.amount === undefined && current
          ? Number(current.amount)
          : Number(variant.amount);
      if (
        variant.amount !== undefined &&
        (!Number.isInteger(amount) || amount < 0)
      ) {
        this.throwValidationError("Variant amount must be a non-negative integer");
      }

      const costPrice =
        variant.cost_price === undefined && current
          ? current.cost_price
          : variant.cost_price;
      const salePrice =
        variant.sale_price === undefined && current
          ? current.sale_price
          : variant.sale_price;
      for (const [field, value] of [
        ["cost_price", costPrice],
        ["sale_price", salePrice],
      ]) {
        if (
          value !== undefined &&
          value !== null &&
          (!Number.isFinite(Number(value)) || Number(value) < 0)
        ) {
          this.throwValidationError(`${field} must be a non-negative number`);
        }
      }
      if (
        costPrice !== undefined &&
        costPrice !== null &&
        salePrice !== undefined &&
        salePrice !== null &&
        Number(salePrice) < Number(costPrice)
      ) {
        this.throwValidationError(
          "Sale price cannot be lower than cost price",
        );
      }
    }
  }

  async validateVariantReferences(variants, existingVariants = []) {
    const existingIds = new Set(
      existingVariants.map((variant) => Number(variant.id)),
    );
    for (const variant of variants) {
      if (!variant.reference) continue;

      const existing = await productRepository.findByVariantReference(
        variant.reference.trim(),
      );
      if (existing && !existingIds.has(Number(existing.id))) {
        this.throwValidationError("Variant reference already exists");
      }
    }
  }

  throwValidationError(message) {
    const error = new Error(message);
    error.name = "ValidationError";
    throw error;
  }
}

module.exports = new ProductService();
