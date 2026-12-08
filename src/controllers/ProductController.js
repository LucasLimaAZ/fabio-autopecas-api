const { productService } = require("../services");

class ProductController {
  async create(req, res) {
    try {
      const {
        name,
        notes,
        minimum_amount,
        minimum_stock_scope,
        category_id,
        variants,
      } = req.body;

      if (!name || !category_id) {
        return res.status(400).json({
          error: "name and category_id are required",
        });
      }

      const data = {
        name,
        notes,
        minimum_amount,
        minimum_stock_scope,
        category_id,
        variants,
      };

      const product = await productService.create(data);

      return res.status(201).json(product);
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).json({ error: error.message });
      }

      return res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  }

  async findAll(req, res) {
    try {
      const { page, limit } = req.query;
      const products = await productService.findAll({ page, limit });

      return res.json(products);
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).json({
          error: error.message,
        });
      }

      return res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  }

  async search(req, res) {
    try {
      const products = await productService.findBySearchTerm(req.query.term);

      return res.json(products);
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).json({
          error: error.message,
        });
      }

      return res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  }

  async findLowStock(req, res) {
    try {
      const products = await productService.findLowStock();

      return res.json(products);
    } catch (error) {
      return res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  }

  async findById(req, res) {
    try {
      const { id } = req.params;

      const product = await productService.findById(id);

      return res.json(product);
    } catch (error) {
      return res.status(404).json({
        error: error.message || "Product not found",
      });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;

      const {
        name,
        notes,
        minimum_amount,
        minimum_stock_scope,
        category_id,
        variants,
      } = req.body;

      const data = Object.fromEntries(
        Object.entries({
          name,
          notes,
          minimum_amount,
          minimum_stock_scope,
          category_id,
          variants,
        }).filter(([, value]) => value !== undefined),
      );

      const product = await productService.update(id, data);

      return res.json(product);
    } catch (error) {
      return res.status(400).json({
        error: error.message,
      });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;

      await productService.delete(id);

      return res.status(204).send();
    } catch (error) {
      return res.status(400).json({
        error: error.message,
      });
    }
  }
}

module.exports = new ProductController();
