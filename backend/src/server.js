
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

    const categoryId = category_id === "" || category_id === null || category_id === undefined
        ? null
        : Number(category_id);

    if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) {
        return res.status(400).json({ error: "Please select a valid category" });
    }

    const insertProduct = () => {
        const sql = `
            INSERT INTO products (name, sku, category_id, quantity, price)
            VALUES (?, ?, ?, ?, ?)
        `;

        db.query(
            sql,
            [name, sku, categoryId, quantity ?? 0, price],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                res.status(201).json({
                    message: "Product added successfully",
                    productId: result.insertId
                });
            }
        );
    };

    if (categoryId === null) return insertProduct();

    db.query("SELECT id FROM categories WHERE id = ?", [categoryId], (categoryError, categories) => {
        if (categoryError) return res.status(500).json({ error: categoryError.message });
        if (categories.length === 0) {
            return res.status(400).json({ error: "Selected category does not exist" });
        }
        insertProduct();
    });
});

// Update an existing product
app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { name, sku, category_id, quantity, price } = req.body;

    if (!name || !sku || price === undefined || price === null || price === "") {
        return res.status(400).json({ error: "Name, SKU and price are required" });
    }

    const categoryId = category_id === "" || category_id === null || category_id === undefined
        ? null
        : Number(category_id);
    const nextQuantity = Number(quantity);
    const nextPrice = Number(price);

    if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) {
        return res.status(400).json({ error: "Please select a valid category" });
    }
    if (!Number.isInteger(nextQuantity) || nextQuantity < 0 || !Number.isFinite(nextPrice) || nextPrice < 0) {
        return res.status(400).json({ error: "Quantity and price must be valid" });
    }

    const updateProduct = () => {
        const sql = `
            UPDATE products
            SET name = ?, sku = ?, category_id = ?, quantity = ?, price = ?
            WHERE id = ?
        `;
        db.query(sql, [name, sku, categoryId, nextQuantity, nextPrice, id], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.affectedRows === 0) return res.status(404).json({ error: "Product not found" });
            res.json({ message: "Product updated successfully" });
        });
    };

    if (categoryId === null) return updateProduct();
    db.query("SELECT id FROM categories WHERE id = ?", [categoryId], (categoryError, categories) => {
        if (categoryError) return res.status(500).json({ error: categoryError.message });
        if (categories.length === 0) return res.status(400).json({ error: "Selected category does not exist" });
        updateProduct();
    });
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

// Supplier management
app.get("/api/suppliers", (req, res) => {
    db.query(
        `SELECT s.id, s.name, s.contact_name, s.email, s.phone, s.address,
                COUNT(p.id) AS purchase_count
         FROM suppliers s
         LEFT JOIN purchase_orders p ON p.supplier_id = s.id
         GROUP BY s.id
         ORDER BY s.name`,
        (err, suppliers) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(suppliers.map(supplier => ({
                ...supplier,
                purchase_count: Number(supplier.purchase_count)
            })));
        }
    );
});

app.post("/api/suppliers", (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const contactName = String(req.body.contact_name || "").trim();
    const email = String(req.body.email || "").trim();
    const phone = String(req.body.phone || "").trim();
    const address = String(req.body.address || "").trim();
    if (!name || name.length > 150) {
        return res.status(400).json({ error: "Supplier name is required (maximum 150 characters)" });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Enter a valid supplier email" });
    }

    db.query(
        "INSERT INTO suppliers (name, contact_name, email, phone, address) VALUES (?, ?, ?, ?, ?)",
        [name, contactName || null, email || null, phone || null, address || null],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "Supplier added successfully", supplierId: result.insertId });
        }
    );
});

app.put("/api/suppliers/:id", (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = String(req.body.email || "").trim();
    if (!name || name.length > 150) return res.status(400).json({ error: "Supplier name is required" });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Enter a valid supplier email" });
    }
    db.query(
        `UPDATE suppliers SET name = ?, contact_name = ?, email = ?, phone = ?, address = ?
         WHERE id = ?`,
        [
            name,
            String(req.body.contact_name || "").trim() || null,
            email || null,
            String(req.body.phone || "").trim() || null,
            String(req.body.address || "").trim() || null,
            req.params.id
        ],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.affectedRows === 0) return res.status(404).json({ error: "Supplier not found" });
            res.json({ message: "Supplier updated successfully" });
        }
    );
});

app.delete("/api/suppliers/:id", (req, res) => {
    db.query("DELETE FROM suppliers WHERE id = ?", [req.params.id], (err, result) => {
        if (err) {
            if (err.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({ error: "Supplier has purchase history and cannot be deleted" });
            }
            return res.status(500).json({ error: err.message });
        }
        if (result.affectedRows === 0) return res.status(404).json({ error: "Supplier not found" });
        res.json({ message: "Supplier deleted successfully" });
    });
});

// Receiving a purchase increases stock and records both the order and stock movement atomically.
app.get("/api/purchases", (req, res) => {
    db.query(
        `SELECT po.id, po.quantity, po.unit_cost, po.received_at,
                s.name AS supplier_name, p.name AS product_name, p.sku
         FROM purchase_orders po
         JOIN suppliers s ON s.id = po.supplier_id
         JOIN products p ON p.id = po.product_id
         ORDER BY po.received_at DESC, po.id DESC`,
        (err, purchases) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(purchases);
        }
    );
});

app.post("/api/purchases", (req, res) => {
    const supplierId = Number(req.body.supplier_id);
    const productId = Number(req.body.product_id);
    const quantity = Number(req.body.quantity);
    const unitCost = Number(req.body.unit_cost);
    if (!Number.isInteger(supplierId) || supplierId < 1 ||
        !Number.isInteger(productId) || productId < 1 ||
        !Number.isInteger(quantity) || quantity < 1 ||
        !Number.isFinite(unitCost) || unitCost < 0) {
        return res.status(400).json({ error: "Choose a supplier and product, then enter a valid quantity and unit cost" });
    }

    db.beginTransaction(beginError => {
        if (beginError) return res.status(500).json({ error: beginError.message });
        db.query("SELECT id FROM suppliers WHERE id = ?", [supplierId], (supplierError, suppliers) => {
            if (supplierError) return db.rollback(() => res.status(500).json({ error: supplierError.message }));
            if (suppliers.length === 0) return db.rollback(() => res.status(400).json({ error: "Selected supplier does not exist" }));

            db.query("SELECT quantity FROM products WHERE id = ? FOR UPDATE", [productId], (productError, products) => {
                if (productError) return db.rollback(() => res.status(500).json({ error: productError.message }));
                if (products.length === 0) return db.rollback(() => res.status(400).json({ error: "Selected product does not exist" }));
                const nextQuantity = Number(products[0].quantity || 0) + quantity;

                db.query("UPDATE products SET quantity = ? WHERE id = ?", [nextQuantity, productId], updateError => {
                    if (updateError) return db.rollback(() => res.status(500).json({ error: updateError.message }));
                    db.query(
                        "INSERT INTO purchase_orders (supplier_id, product_id, quantity, unit_cost) VALUES (?, ?, ?, ?)",
                        [supplierId, productId, quantity, unitCost],
                        (purchaseError, purchase) => {
                            if (purchaseError) return db.rollback(() => res.status(500).json({ error: purchaseError.message }));
                            db.query(
                                "INSERT INTO stock_transactions (product_id, transaction_type, quantity) VALUES (?, 'IN', ?)",
                                [productId, quantity],
                                transactionError => {
                                    if (transactionError) return db.rollback(() => res.status(500).json({ error: transactionError.message }));
                                    db.commit(commitError => {
                                        if (commitError) return db.rollback(() => res.status(500).json({ error: commitError.message }));
                                        res.status(201).json({
                                            message: "Purchase received and stock updated",
                                            purchaseId: purchase.insertId,
                                            quantity: nextQuantity
                                        });
                                    });
                                }
                            );
                        }
                    );
                });
            });
        });
    });
});

// Stock transaction and inventory update
app.get("/api/transactions", (req, res) => {
    const sql = `
        SELECT t.id, t.transaction_type, t.quantity, t.transaction_date,
               p.name AS product_name, p.sku
        FROM stock_transactions t
        JOIN products p ON p.id = t.product_id
        ORDER BY t.transaction_date DESC, t.id DESC
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post("/api/stock/transaction", (req, res) => {
    const productId = Number(req.body.product_id);
    const transactionType = String(req.body.transaction_type || "").toUpperCase();
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(productId) || productId < 1 ||
        !["IN", "OUT"].includes(transactionType) ||
        !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ error: "Valid product, type and quantity are required" });
    }

    db.beginTransaction((beginError) => {
        if (beginError) return res.status(500).json({ error: beginError.message });

        db.query("SELECT quantity FROM products WHERE id = ? FOR UPDATE", [productId], (stockError, products) => {
            if (stockError) {
                return db.rollback(() => res.status(500).json({ error: stockError.message }));
            }
            if (products.length === 0) {
                return db.rollback(() => res.status(404).json({ error: "Product not found" }));
            }

            const currentQuantity = Number(products[0].quantity || 0);
            if (transactionType === "OUT" && quantity > currentQuantity) {
                return db.rollback(() => res.status(400).json({
                    error: `Insufficient stock. Available quantity: ${currentQuantity}`
                }));
            }

            const nextQuantity = transactionType === "IN"
                ? currentQuantity + quantity
                : currentQuantity - quantity;

            db.query(
                "UPDATE products SET quantity = ? WHERE id = ?",
                [nextQuantity, productId],
                (updateError) => {
                    if (updateError) {
                        return db.rollback(() => res.status(500).json({ error: updateError.message }));
                    }

                    db.query(
                        "INSERT INTO stock_transactions (product_id, transaction_type, quantity) VALUES (?, ?, ?)",
                        [productId, transactionType, quantity],
                        (insertError, result) => {
                            if (insertError) {
                                return db.rollback(() => res.status(500).json({ error: insertError.message }));
                            }

                            db.commit((commitError) => {
                                if (commitError) {
                                    return db.rollback(() => res.status(500).json({ error: commitError.message }));
                                }
                                res.status(201).json({
                                    message: "Stock updated successfully",
                                    transactionId: result.insertId,
                                    quantity: nextQuantity
                                });
                            });
                        }
                    );
                }
            );
        });
    });
});

// Inventory reports
app.get("/api/analytics", (req, res) => {
    const dailySql = `
        SELECT DATE_FORMAT(transaction_date, '%Y-%m-%d') AS day,
               SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE 0 END) AS stockIn,
               SUM(CASE WHEN transaction_type = 'OUT' THEN quantity ELSE 0 END) AS stockOut,
               COUNT(*) AS transactions
        FROM stock_transactions
        WHERE transaction_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        GROUP BY DATE_FORMAT(transaction_date, '%Y-%m-%d')
        ORDER BY day
    `;
    const categorySql = `
        SELECT COALESCE(c.name, 'Uncategorized') AS name,
               COUNT(p.id) AS productCount,
               COALESCE(SUM(p.quantity), 0) AS quantity,
               COALESCE(SUM(p.quantity * p.price), 0) AS inventoryValue
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        GROUP BY c.id, c.name
        ORDER BY inventoryValue DESC
    `;
    const topProductsSql = `
        SELECT name, sku, quantity, price, (quantity * price) AS inventoryValue
        FROM products
        ORDER BY inventoryValue DESC, name
        LIMIT 5
    `;

    db.query(dailySql, (dailyError, daily) => {
        if (dailyError) return res.status(500).json({ error: dailyError.message });
        db.query(categorySql, (categoryError, categories) => {
            if (categoryError) return res.status(500).json({ error: categoryError.message });
            db.query(topProductsSql, (productError, topProducts) => {
                if (productError) return res.status(500).json({ error: productError.message });
                res.json({
                    daily: daily.map(row => ({
                        day: row.day,
                        stockIn: Number(row.stockIn),
                        stockOut: Number(row.stockOut),
                        transactions: Number(row.transactions)
                    })),
                    categories: categories.map(row => ({
                        name: row.name,
                        productCount: Number(row.productCount),
                        quantity: Number(row.quantity),
                        inventoryValue: Number(row.inventoryValue)
                    })),
                    topProducts: topProducts.map(row => ({
                        name: row.name,
                        sku: row.sku,
                        quantity: Number(row.quantity),
                        inventoryValue: Number(row.inventoryValue)
                    }))
                });
            });
        });
    });
});

app.get("/api/reports/summary", (req, res) => {
    db.query("SELECT setting_value FROM app_settings WHERE setting_key = 'low_stock_threshold'", (settingError, settingRows) => {
        if (settingError) return res.status(500).json({ error: settingError.message });
        const threshold = Number(settingRows[0]?.setting_value || 10);

        const sql = `
            SELECT
                (SELECT COUNT(*) FROM products WHERE quantity <= ?) AS lowStockCount,
                (SELECT COALESCE(SUM(quantity), 0) FROM stock_transactions WHERE transaction_type = 'IN') AS stockInCount,
                (SELECT COALESCE(SUM(quantity), 0) FROM stock_transactions WHERE transaction_type = 'OUT') AS stockOutCount,
                (SELECT COALESCE(SUM(quantity * price), 0) FROM products) AS inventoryValue
        `;

        db.query(sql, [threshold], (err, totals) => {
            if (err) return res.status(500).json({ error: err.message });
            db.query(
                "SELECT id, name, sku, quantity, price FROM products ORDER BY quantity ASC, name ASC",
                (productError, products) => {
                    if (productError) return res.status(500).json({ error: productError.message });
                    res.json({
                        threshold,
                        lowStockCount: Number(totals[0].lowStockCount),
                        stockInCount: Number(totals[0].stockInCount),
                        stockOutCount: Number(totals[0].stockOutCount),
                        inventoryValue: Number(totals[0].inventoryValue),
                        products
                    });
                }
            );
        });
    });
});

// Application settings
app.get("/api/settings", (req, res) => {
    db.query("SELECT setting_key, setting_value FROM app_settings", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(Object.fromEntries(rows.map(row => [row.setting_key, row.setting_value])));
    });
});

app.put("/api/settings", (req, res) => {
    const allowed = [
        "company_name",
        "currency",
        "low_stock_threshold",
        "email_notifications"
    ];
    const entries = Object.entries(req.body).filter(([key]) => allowed.includes(key));
    if (entries.length === 0) return res.status(400).json({ error: "No valid settings provided" });

    let remaining = entries.length;
    let firstError = null;
    entries.forEach(([key, value]) => {
        db.query(
            "INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
            [key, String(value)],
            (err) => {
                if (err && !firstError) firstError = err;
                remaining -= 1;
                if (remaining === 0) {
                    if (firstError) return res.status(500).json({ error: firstError.message });
                    res.json({ message: "Settings saved successfully" });
                }
            }
        );
    });
});

// Shared workspace profile for installations without authentication.
app.get("/api/profile", (req, res) => {
    const keys = ["profile_name", "profile_email", "profile_phone", "profile_timezone"];
    db.query(
        "SELECT setting_key, setting_value FROM app_settings WHERE setting_key IN (?)",
        [keys],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            const profile = Object.fromEntries(rows.map(row => [row.setting_key, row.setting_value]));
            res.json({
                name: profile.profile_name || "Administrator",
                email: profile.profile_email || "",
                phone: profile.profile_phone || "",
                timezone: profile.profile_timezone || "Asia/Karachi"
            });
        }
    );
});

app.put("/api/profile", (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
    const timezone = typeof req.body.timezone === "string" ? req.body.timezone : "Asia/Karachi";
    const allowedTimezones = ["Asia/Karachi", "UTC", "America/New_York", "Europe/London"];

    if (!name || name.length > 100) {
        return res.status(400).json({ error: "Display name is required and must be 100 characters or fewer" });
    }
    if (email && (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return res.status(400).json({ error: "Enter a valid email address" });
    }
    if (phone.length > 40 || !allowedTimezones.includes(timezone)) {
        return res.status(400).json({ error: "Enter a valid phone and timezone" });
    }

    const values = [
        ["profile_name", name],
        ["profile_email", email],
        ["profile_phone", phone],
        ["profile_timezone", timezone]
    ];
    let remaining = values.length;
    let firstError = null;
    values.forEach(([key, value]) => {
        db.query(
            "INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
            [key, value],
            err => {
                if (err && !firstError) firstError = err;
                remaining -= 1;
                if (remaining === 0) {
                    if (firstError) return res.status(500).json({ error: firstError.message });
                    res.json({ message: "Profile saved successfully", name });
                }
            }
        );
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

const startupSchema = [
    `CREATE TABLE IF NOT EXISTS app_settings (
        setting_key VARCHAR(100) PRIMARY KEY,
        setting_value TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS suppliers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        contact_name VARCHAR(100),
        email VARCHAR(150),
        phone VARCHAR(40),
        address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS purchase_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        supplier_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        unit_cost DECIMAL(10,2) NOT NULL,
        received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
    )`
];

function initializeSchema(index) {
    if (index >= startupSchema.length) {
        return db.query(
            `INSERT IGNORE INTO app_settings (setting_key, setting_value) VALUES
             ('company_name', 'SmartStock'),
             ('currency', 'Rs.'),
             ('low_stock_threshold', '10'),
             ('email_notifications', 'enabled'),
             ('profile_name', 'Administrator'),
             ('profile_email', ''),
             ('profile_phone', ''),
             ('profile_timezone', 'Asia/Karachi')`,
            (seedError) => {
                if (seedError) {
                    console.error("Database initialization failed:", seedError.message);
                    process.exitCode = 1;
                    return db.end();
                }
                app.listen(PORT, () => {
                    console.log(`Server running on http://localhost:${PORT}`);
                });
            }
        );
    }

    db.query(startupSchema[index], schemaError => {
        if (schemaError) {
            console.error("Database schema initialization failed:", schemaError.message);
            process.exitCode = 1;
            return db.end();
        }
        initializeSchema(index + 1);
    });
}

initializeSchema(0);
