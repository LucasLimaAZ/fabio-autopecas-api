"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Product extends Model {
    static associate(models) {
      Product.belongsTo(models.Category, {
        foreignKey: {
          name: "category_id",
          allowNull: false,
        },
        as: "category",
      });
      Product.hasMany(models.SaleItem, {
        foreignKey: "product_id",
        as: "saleItems",
      });
      Product.hasMany(models.ProductVariant, {
        foreignKey: "product_id",
        as: "variants",
        onDelete: "CASCADE",
      });
    }
  }

  Product.init(
    {
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      minimum_amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },

      minimum_stock_scope: {
        type: DataTypes.ENUM("product", "variant"),
        allowNull: false,
        defaultValue: "product",
        validate: {
          isIn: [["product", "variant"]],
        },
      },

      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "active",
        validate: {
          isIn: [["active", "archived"]],
        },
      },

      category_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "Product",
      tableName: "products",
    },
  );

  return Product;
};
