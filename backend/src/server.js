
const express = require("express");
const db = require("./db");
const cors = require("cors");

const app = express();
const PORT = Number(process.env.PORT || 5000);

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send("Smart Inventory Management API is running!");
});

// Health check route
app.get("/health", (req, res) => {
    db.query("SELECT 1 AS database_ready", (err) => {
        if (err) {
            return res.status(503).json({
                status: "ERROR",
                message: "Backend is running but the database is unavailable"
            });
        }

        res.json({
            status: "OK",
            message: "Backend server and database are healthy"
        });
    });
});

// Get all products
app.get("/api/products", (req, res) => {
    const sql = "SELECT * FROM products";

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                error: "Failed to fetch products"
            });
        }

        res.json(results);
    });
});

// Add a new product
app.post("/api/products", (req, res) => {
    const { name, sku, category_id, quantity, price } = req.body;

    if (!name || !sku || price === undefined || price === null || price === "") {
        return res.status(400).json({
            error: "Name, SKU and price are required"
        });
    }

    const sql = `
        INSERT INTO products (name, sku, category_id, quantity, price)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [name, sku, category_id || null, quantity ?? 0, price],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.status(201).json({
                message: "Product added successfully",
                productId: result.insertId
            });
        }
    );
});

// Update an existing product
app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { name, sku, category_id, quantity, price } = req.body;

    const sql = `
        UPDATE products
        SET name = ?, sku = ?, category_id = ?, quantity = ?, price = ?
        WHERE id = ?
    `;

    db.query(
        sql,
        [name, sku, category_id || null, quantity, price, id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Product not found"
                });
            }

            res.json({
                message: "Product updated successfully"
            });
        }
    );
});

// Delete an existing product
app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;

    const sql = "DELETE FROM products WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(500).json({
                error: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Product not found"
            });
        }

        res.json({
            message: "Product deleted successfully"
        });
    });
});


/* ==============================
   CATEGORIES MANAGEMENT APIs
================================ */

// Get all categories
app.get("/api/categories", (req, res) => {
    const sql = "SELECT * FROM categories ORDER BY id DESC";

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                error: err.message
            });
        }

        res.json(results);
    });
});

// Add category
app.post("/api/categories", (req, res) => {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            error: "Category name is required"
        });
    }

    const sql = `
        INSERT INTO categories (name, description)
        VALUES (?, ?)
    `;

    db.query(sql, [name.trim(), description || null], (err, result) => {
        if (err) {
            return res.status(500).json({
                error: err.message
            });
        }

        res.status(201).json({
            message: "Category added successfully",
            categoryId: result.insertId
        });
    });
});

// Update category
app.put("/api/categories/:id", (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            error: "Category name is required"
        });
    }

    const sql = `
        UPDATE categories
        SET name = ?, description = ?
        WHERE id = ?
    `;

    db.query(sql, [name.trim(), description || null, id], (err, result) => {
        if (err) {
            return res.status(500).json({
                error: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Category not found"
            });
        }

        res.json({
            message: "Category updated successfully"
        });
    });
});

// Delete category
app.delete("/api/categories/:id", (req, res) => {
    const { id } = req.params;

    const sql = "DELETE FROM categories WHERE id = ?";

    db.query(sql, [id], (err, result) => {
        if (err) {
            return res.status(400).json({
                error: "Cannot delete this category. It may be assigned to existing products."
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Category not found"
            });
        }

        res.json({
            message: "Category deleted successfully"
        });
    });
});


// Dashboard Statistics API
app.get("/api/dashboard/stats", (req, res) => {
    const query = `
        SELECT
            COUNT(*) AS totalProducts,
            COALESCE(SUM(quantity), 0) AS totalStock,
            COALESCE(SUM(quantity * price), 0) AS inventoryValue
        FROM products
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error("Dashboard Stats Error:", err);
            return res.status(500).json({
                status: "ERROR",
                message: "Unable to fetch dashboard statistics"
            });
        }

        res.json({
            totalProducts: Number(results[0].totalProducts),
            totalStock: Number(results[0].totalStock),
            inventoryValue: Number(results[0].inventoryValue),
            systemStatus: "Online"
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
