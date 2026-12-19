
const API_URL = "/api/products";
const CATEGORY_API = "/api/categories";
const DASHBOARD_API = "/api/dashboard/stats";

let allProducts = [];
let allCategories = [];
let allSuppliers = [];
let editingCategoryId = null;
let editingSupplierId = null;
let reportData = null;
let currentCurrency = "Rs.";

// Escape HTML to prevent unsafe content
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Format currency
function formatCurrency(value) {
    return currentCurrency + " " + Number(value || 0).toLocaleString("en-PK", {
        maximumFractionDigits: 2
    });
}

/* ==============================
   DASHBOARD MANAGEMENT
================================ */

// Load dashboard statistics from backend API
async function loadDashboardStats() {
    const statusElement = document.getElementById("systemStatus");

    try {
        const response = await fetch(DASHBOARD_API, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Dashboard API is unavailable.");
        }

        const stats = await response.json();

        document.getElementById("totalProducts").textContent =
            Number(stats.totalProducts).toLocaleString();

        document.getElementById("totalStock").textContent =
            Number(stats.totalStock).toLocaleString();

        document.getElementById("inventoryValue").textContent =
            formatCurrency(stats.inventoryValue);

        if (statusElement) {
            statusElement.textContent = "Online";
        }

    } catch (error) {
        console.error("Dashboard loading error:", error);

        if (statusElement) {
            statusElement.textContent = "Offline";
        }

        document.getElementById("totalProducts").textContent = "--";
        document.getElementById("totalStock").textContent = "--";
        document.getElementById("inventoryValue").textContent = "--";
    }
}

/* ==============================
   PRODUCT MANAGEMENT
================================ */

// Load products
async function loadProducts() {
    const table = document.getElementById("productTable");

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load products.");
        }

        allProducts = await response.json();

        displayProducts(allProducts);

    } catch (error) {
        console.error("Product loading error:", error);

        if (table) {
            table.innerHTML = `
                <tr>
                    <td colspan="6">Unable to load products. Check backend connection.</td>
                </tr>
            `;
        }
    }

    // Always refresh dashboard from the database API
    await loadDashboardStats();
    await loadAnalytics();
}

// Display products
function displayProducts(products) {
    const table = document.getElementById("productTable");

    if (!table) return;

    if (products.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:30px;">
                    No products found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = products.map(product => `
        <tr>
            <td>#${Number(product.id)}</td>
            <td><strong>${escapeHTML(product.name)}</strong></td>
            <td>${escapeHTML(product.sku)}</td>
            <td>${Number(product.quantity || 0)}</td>
            <td>${formatCurrency(product.price)}</td>
            <td>
                <button class="edit-btn"
                    onclick="editProduct(${Number(product.id)})">
                    Edit
                </button>

                <button class="delete-btn"
                    onclick="deleteProduct(${Number(product.id)})">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

// Add product
const productForm = document.getElementById("productForm");

if (productForm) {
    productForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const product = {
            name: document.getElementById("name").value.trim(),
            sku: document.getElementById("sku").value.trim(),
            category_id: document.getElementById("category_id").value || null,
            quantity: Number(document.getElementById("quantity").value || 0),
            price: Number(document.getElementById("price").value)
        };

        if (
            !product.name ||
            !product.sku ||
            !Number.isFinite(product.price) ||
            product.price < 0 ||
            !Number.isInteger(product.quantity) ||
            product.quantity < 0
        ) {
            alert("Please enter valid product details.");
            return;
        }

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(product)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to add product.");
            }

            alert("Product added successfully!");

            productForm.reset();
            await loadProducts();

        } catch (error) {
            alert(error.message);
        }
    });
}

// Edit product quantity
async function editProduct(id) {
    const product = allProducts.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) {
        alert("Product not found.");
        return;
    }

    const newQuantity = prompt(
        `Enter new quantity for ${product.name}:`,
        product.quantity
    );

    if (newQuantity === null) return;

    if (
        newQuantity.trim() === "" ||
        !Number.isInteger(Number(newQuantity)) ||
        Number(newQuantity) < 0
    ) {
        alert("Enter a valid non-negative whole number.");
        return;
    }

    const updatedProduct = {
        name: product.name,
        sku: product.sku,
        category_id: product.category_id || null,
        quantity: Number(newQuantity),
        price: Number(product.price)
    };

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(updatedProduct)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to update product.");
        }

        alert("Product updated successfully!");
        await loadProducts();

    } catch (error) {
        alert(error.message);
    }
}

// Delete product
async function deleteProduct(id) {
    if (!confirm("Are you sure you want to delete this product?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to delete product.");
        }

        alert("Product deleted successfully!");
        await loadProducts();

    } catch (error) {
        alert(error.message);
    }
}

// Product search
const productSearch = document.getElementById("productSearch");

if (productSearch) {
    productSearch.addEventListener("input", function() {
        const searchValue = this.value.toLowerCase().trim();

        const filteredProducts = allProducts.filter(product =>
            String(product.name).toLowerCase().includes(searchValue) ||
            String(product.sku).toLowerCase().includes(searchValue) ||
            String(product.id).includes(searchValue)
        );

        displayProducts(filteredProducts);
    });
}

/* ==============================
   CATEGORY MANAGEMENT
================================ */

// Load categories
async function loadCategories() {
    const table = document.getElementById("categoryTable");

    if (!table) return;

    table.innerHTML = `
        <tr><td colspan="4">Loading categories...</td></tr>
    `;

    try {
        const response = await fetch(CATEGORY_API);

        if (!response.ok) {
            throw new Error("Unable to load categories.");
        }

        allCategories = await response.json();

        displayCategories();
        populateProductCategories();

    } catch (error) {
        console.error("Category loading error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="4">Unable to load categories. Please try again.</td>
            </tr>
        `;
    }

    function populateProductCategories() {
        const categorySelect = document.getElementById("category_id");
        if (!categorySelect) return;

        const selectedValue = categorySelect.value;
        categorySelect.innerHTML = `
            <option value="">Uncategorized</option>
            ${allCategories.map(category =>
                `<option value="${Number(category.id)}">${escapeHTML(category.name)}</option>`
            ).join("")}
        `;

        if ([...categorySelect.options].some(option => option.value === selectedValue)) {
            categorySelect.value = selectedValue;
        }
    }
}

// Display categories
function displayCategories() {
    const table = document.getElementById("categoryTable");

    if (!table) return;

    if (allCategories.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="4" style="text-align:center;padding:25px;">
                    No categories found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = allCategories.map(category => `
        <tr>
            <td>#${Number(category.id)}</td>
            <td><strong>${escapeHTML(category.name)}</strong></td>
            <td>${escapeHTML(category.description || "No description")}</td>
            <td>
                <button class="edit-btn"
                    onclick="editCategory(${Number(category.id)})">
                    Edit
                </button>

                <button class="delete-btn"
                    onclick="deleteCategory(${Number(category.id)})">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

// Add or update category
async function addCategory() {
    const nameElement = document.getElementById("categoryName");
    const descriptionElement = document.getElementById("categoryDescription");

    if (!nameElement || !descriptionElement) {
        alert("Category form elements are missing.");
        return;
    }

    const name = nameElement.value.trim();
    const description = descriptionElement.value.trim();

    if (!name) {
        alert("Please enter a category name.");
        return;
    }

    const category = { name, description };
    const isEditing = editingCategoryId !== null;

    const url = isEditing
        ? `${CATEGORY_API}/${editingCategoryId}`
        : CATEGORY_API;

    try {
        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(category)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Category operation failed.");
        }

        alert(result.message || "Category saved successfully!");

        cancelCategoryEdit();
        await loadCategories();

    } catch (error) {
        alert(error.message);
    }
}

// Edit category
function editCategory(id) {
    const category = allCategories.find(
        item => Number(item.id) === Number(id)
    );

    if (!category) {
        alert("Category not found.");
        return;
    }

    editingCategoryId = Number(id);

    const nameElement = document.getElementById("categoryName");
    const descriptionElement = document.getElementById("categoryDescription");
    const submitButton = document.getElementById("categorySubmitBtn");
    const cancelButton = document.getElementById("cancelCategoryEdit");

    if (nameElement) nameElement.value = category.name;
    if (descriptionElement) {
        descriptionElement.value = category.description || "";
    }

    if (submitButton) submitButton.textContent = "Save Changes";
    if (cancelButton) cancelButton.hidden = false;

    const section = document.getElementById("categories");

    if (section) {
        section.scrollIntoView({ behavior: "smooth" });
    }
}

// Cancel category editing
function cancelCategoryEdit() {
    editingCategoryId = null;

    const nameElement = document.getElementById("categoryName");
    const descriptionElement = document.getElementById("categoryDescription");
    const submitButton = document.getElementById("categorySubmitBtn");
    const cancelButton = document.getElementById("cancelCategoryEdit");

    if (nameElement) nameElement.value = "";
    if (descriptionElement) descriptionElement.value = "";

    if (submitButton) {
        submitButton.textContent = "+ Add Category";
    }

    if (cancelButton) cancelButton.hidden = true;
}

// Delete category
async function deleteCategory(id) {
    if (!confirm("Are you sure you want to delete this category?")) {
        return;
    }

    try {
        const response = await fetch(`${CATEGORY_API}/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to delete category.");
        }

        alert(result.message || "Category deleted successfully!");

        await loadCategories();

    } catch (error) {
        alert(error.message);
    }
}

async function loadSuppliers() {
    const table = document.getElementById("supplierTable");
    try {
        const response = await fetch("/api/suppliers");
        const suppliers = await response.json();
        if (!response.ok) throw new Error(suppliers.error || "Unable to load suppliers");
        allSuppliers = suppliers;
        if (table) {
            table.innerHTML = suppliers.length ? suppliers.map(supplier => `
                <tr>
                    <td><strong>${escapeHTML(supplier.name)}</strong><br><small>${escapeHTML(supplier.address || "")}</small></td>
                    <td>${escapeHTML(supplier.contact_name || "—")}</td>
                    <td>${escapeHTML(supplier.email || "—")}<br>${escapeHTML(supplier.phone || "")}</td>
                    <td>${Number(supplier.purchase_count)}</td>
                    <td>
                        <button class="edit-btn" type="button" onclick="editSupplier(${Number(supplier.id)})">Edit</button>
                        <button class="delete-btn" type="button" onclick="deleteSupplier(${Number(supplier.id)})">Delete</button>
                    </td>
                </tr>
            `).join("") : `<tr><td colspan="5" class="empty-table">Add a supplier to start tracking purchases.</td></tr>`;
        }
        populateSupplierSelect();
    } catch (error) {
        if (table) table.innerHTML = `<tr><td colspan="5">${escapeHTML(error.message)}</td></tr>`;
    }
}

function populateSupplierSelect() {
    const select = document.getElementById("purchaseSupplier");
    if (!select) return;
    const selected = select.value;
    select.innerHTML = allSuppliers.length
        ? `<option value="">Choose a supplier</option>${allSuppliers.map(supplier =>
            `<option value="${Number(supplier.id)}">${escapeHTML(supplier.name)}</option>`
        ).join("")}`
        : `<option value="">No suppliers yet — add one first</option>`;
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
}

function editSupplier(id) {
    const supplier = allSuppliers.find(item => Number(item.id) === Number(id));
    if (!supplier) return alert("Supplier not found.");
    editingSupplierId = Number(id);
    document.getElementById("supplierName").value = supplier.name;
    document.getElementById("supplierContact").value = supplier.contact_name || "";
    document.getElementById("supplierEmail").value = supplier.email || "";
    document.getElementById("supplierPhone").value = supplier.phone || "";
    document.getElementById("supplierAddress").value = supplier.address || "";
    document.getElementById("supplierSubmit").textContent = "Save supplier";
    document.getElementById("supplierCancel").hidden = false;
    document.getElementById("supplierName").focus();
}

function cancelSupplierEdit() {
    editingSupplierId = null;
    document.getElementById("supplierForm").reset();
    document.getElementById("supplierSubmit").textContent = "＋ Add supplier";
    document.getElementById("supplierCancel").hidden = true;
}

const supplierForm = document.getElementById("supplierForm");
if (supplierForm) {
    supplierForm.addEventListener("submit", async event => {
        event.preventDefault();
        const supplier = {
            name: document.getElementById("supplierName").value.trim(),
            contact_name: document.getElementById("supplierContact").value.trim(),
            email: document.getElementById("supplierEmail").value.trim(),
            phone: document.getElementById("supplierPhone").value.trim(),
            address: document.getElementById("supplierAddress").value.trim()
        };
        const editing = editingSupplierId !== null;
        try {
            const response = await fetch(editing ? `/api/suppliers/${editingSupplierId}` : "/api/suppliers", {
                method: editing ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(supplier)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to save supplier");
            cancelSupplierEdit();
            await loadSuppliers();
        } catch (error) {
            alert(error.message);
        }
    });
}

async function deleteSupplier(id) {
    const supplier = allSuppliers.find(item => Number(item.id) === Number(id));
    if (!supplier || !confirm(`Delete supplier "${supplier.name}"?`)) return;
    try {
        const response = await fetch(`/api/suppliers/${id}`, { method: "DELETE" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to delete supplier");
        await loadSuppliers();
    } catch (error) {
        alert(error.message);
    }
}

async function preparePurchaseForm() {
    await Promise.all([loadSuppliers(), loadProducts()]);
    const productSelect = document.getElementById("purchaseProduct");
    if (!productSelect) return;
    productSelect.innerHTML = allProducts.length
        ? `<option value="">Choose a product</option>${allProducts.map(product =>
            `<option value="${Number(product.id)}">${escapeHTML(product.name)} (${escapeHTML(product.sku)} · ${Number(product.quantity)} on hand)</option>`
        ).join("")}`
        : `<option value="">No products yet — add one first</option>`;
    await loadPurchases();
}

async function loadPurchases() {
    const table = document.getElementById("purchaseTable");
    if (!table) return;
    try {
        const response = await fetch("/api/purchases");
        const purchases = await response.json();
        if (!response.ok) throw new Error(purchases.error || "Unable to load purchase history");
        table.innerHTML = purchases.length ? purchases.map(purchase => `
            <tr>
                <td>${new Date(purchase.received_at).toLocaleString()}</td>
                <td><strong>${escapeHTML(purchase.supplier_name)}</strong></td>
                <td>${escapeHTML(purchase.product_name)}<br><small>${escapeHTML(purchase.sku)}</small></td>
                <td>${Number(purchase.quantity)}</td>
                <td>${formatCurrency(purchase.unit_cost)}</td>
                <td><strong>${formatCurrency(Number(purchase.unit_cost) * Number(purchase.quantity))}</strong></td>
            </tr>
        `).join("") : `<tr><td colspan="6" class="empty-table">No received purchases yet.</td></tr>`;
    } catch (error) {
        table.innerHTML = `<tr><td colspan="6">${escapeHTML(error.message)}</td></tr>`;
    }
}

const purchaseForm = document.getElementById("purchaseForm");
if (purchaseForm) {
    purchaseForm.addEventListener("submit", async event => {
        event.preventDefault();
        const payload = {
            supplier_id: Number(document.getElementById("purchaseSupplier").value),
            product_id: Number(document.getElementById("purchaseProduct").value),
            quantity: Number(document.getElementById("purchaseQuantity").value),
            unit_cost: Number(document.getElementById("purchaseUnitCost").value)
        };
        try {
            const response = await fetch("/api/purchases", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to receive purchase");
            alert(`${result.message}. New stock: ${result.quantity}`);
            purchaseForm.reset();
            await Promise.all([loadProducts(), loadPurchases()]);
            await populateStockProducts();
            await loadTransactions();
            await loadReports();
            await loadAnalytics();
            await loadNotifications();
        } catch (error) {
            alert(error.message);
        }
    });
}

/* ==============================
   INITIAL LOAD
================================ */

loadProducts();
loadCategories();

window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.addCategory = addCategory;
window.editCategory = editCategory;
window.deleteCategory = deleteCategory;
window.loadSuppliers = loadSuppliers;
window.editSupplier = editSupplier;
window.cancelSupplierEdit = cancelSupplierEdit;
window.deleteSupplier = deleteSupplier;
window.loadPurchases = loadPurchases;

const titleLabels = {
    dashboard: ["Pages / Dashboard", "Dashboard Overview"],
    products: ["Pages / Products", "Product Management"],
    categories: ["Pages / Categories", "Category Management"],
    suppliers: ["Pages / Suppliers", "Supplier Directory"],
    purchasing: ["Pages / Purchasing", "Purchase Receiving"],
    stock: ["Pages / Stock", "Stock Management"],
    transactions: ["Pages / Transactions", "Stock Transactions"],
    reports: ["Pages / Reports", "Inventory Reports"],
    settings: ["Pages / Settings", "Application Settings"],
    profile: ["Account / Profile", "My Profile"]
};

function showPage(page) {
    let target = page || "dashboard";
    if (target === "add-product") target = "products";
    document.querySelectorAll(".page-section").forEach(section => {
        const sectionPage = section.dataset.section || section.id;
        section.classList.toggle("active-page",
            sectionPage === target || (target === "dashboard" && section.id === "dashboard"));
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === target);
    });

    const labels = titleLabels[target] || titleLabels.dashboard;
    document.querySelector(".breadcrumb").textContent = labels[0];
    document.querySelector(".topbar h1").textContent = labels[1];

    if (target === "stock") populateStockProducts();
    if (target === "suppliers") loadSuppliers();
    if (target === "purchasing") preparePurchaseForm();
    if (target === "dashboard") loadAnalytics();
    if (target === "transactions") loadTransactions();
    if (target === "reports") loadReports();
    if (target === "settings") loadSettings();
    if (target === "profile") loadProfile();
}

window.addEventListener("hashchange", () => {
    showPage(location.hash.replace("#", ""));
});

const chartColors = ["#237c59", "#5a9ee6", "#f0a35e", "#9674d8", "#e36c83", "#45b7a4"];

function renderMovementChart(rows) {
    const chart = document.getElementById("movementChart");
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (6 - index));
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        const movement = rows.find(row => String(row.day).slice(0, 10) === key);
        return {
            label: date.toLocaleDateString(undefined, { weekday: "short" }),
            stockIn: Number(movement?.stockIn || 0),
            stockOut: Number(movement?.stockOut || 0)
        };
    });
    const rawMax = Math.max(0, ...days.map(day => Math.max(day.stockIn, day.stockOut)));
    const maxValue = Math.max(3, Math.ceil(rawMax / 3) * 3);
    const chartHeight = 150;
    const chartTop = 12;
    const groupWidth = 640 / days.length;
    const bars = days.map((day, index) => {
        const center = 42 + groupWidth * index + groupWidth / 2;
        const inHeight = day.stockIn / maxValue * chartHeight;
        const outHeight = day.stockOut / maxValue * chartHeight;
        return `
            <rect x="${center - 23}" y="${chartTop + chartHeight - inHeight}" width="19" height="${inHeight}" rx="5" fill="#237c59"><title>${day.label}: ${day.stockIn} units in</title></rect>
            <rect x="${center + 3}" y="${chartTop + chartHeight - outHeight}" width="19" height="${outHeight}" rx="5" fill="#efaa69"><title>${day.label}: ${day.stockOut} units out</title></rect>
            <text x="${center}" y="190" text-anchor="middle" class="chart-axis-label">${day.label}</text>
        `;
    }).join("");
    const grid = [0, 1, 2, 3].map(step => {
        const y = chartTop + chartHeight - (chartHeight / 3) * step;
        const value = Math.round(maxValue * step / 3);
        return `<line x1="48" y1="${y}" x2="675" y2="${y}" class="chart-grid-line"/><text x="38" y="${y + 4}" text-anchor="end" class="chart-y-label">${value}</text>`;
    }).join("");
    chart.innerHTML = `<svg viewBox="0 0 700 205" class="movement-svg" preserveAspectRatio="none" aria-hidden="true">${grid}${bars}</svg>`;
    const total = days.reduce((sum, day) => sum + day.stockIn + day.stockOut, 0);
    document.getElementById("movementTotal").textContent = `${total.toLocaleString()} units`;
}

function renderCategoryChart(categories) {
    const chart = document.getElementById("categoryChart");
    const legend = document.getElementById("categoryLegend");
    const totalValue = categories.reduce((sum, category) => sum + category.inventoryValue, 0);
    if (totalValue <= 0) {
        chart.style.background = "conic-gradient(#e9eeeb 0 100%)";
        chart.innerHTML = `<span class="donut-center-value">${formatCurrency(0)}</span>`;
        legend.innerHTML = `<p class="chart-empty">Add inventory to see category analytics.</p>`;
        return;
    }

    let offset = 0;
    const segments = categories.map((category, index) => {
        const value = category.inventoryValue / totalValue * 100;
        const segment = `${chartColors[index % chartColors.length]} ${offset}% ${offset + value}%`;
        offset += value;
        return segment;
    });
    chart.style.background = `conic-gradient(${segments.join(", ")})`;
    chart.innerHTML = `<span class="donut-center-value">${formatCurrency(totalValue)}</span>`;
    legend.innerHTML = categories.map((category, index) => `
        <div class="category-legend-item">
            <i style="--legend-color:${chartColors[index % chartColors.length]}"></i>
            <span><strong>${escapeHTML(category.name)}</strong><small>${category.productCount} products · ${formatCurrency(category.inventoryValue)}</small></span>
        </div>
    `).join("");
}

function renderTopProducts(products) {
    const container = document.getElementById("topProductsChart");
    if (!products.length) {
        container.innerHTML = `<p class="chart-empty">Add products to see your top inventory value.</p>`;
        return;
    }
    const maxValue = Math.max(1, ...products.map(product => product.inventoryValue));
    container.innerHTML = products.map((product, index) => {
        const percentage = Math.max(2, product.inventoryValue / maxValue * 100);
        return `
            <div class="top-product-row">
                <div class="top-product-meta"><span class="rank-badge">${index + 1}</span><span class="top-product-name"><strong>${escapeHTML(product.name)}</strong><small>${escapeHTML(product.sku)} · ${product.quantity} units</small></span><strong class="top-product-value">${formatCurrency(product.inventoryValue)}</strong></div>
                <div class="value-track"><span style="width:${percentage}%;--bar-color:${chartColors[index % chartColors.length]}"></span></div>
            </div>
        `;
    }).join("");
}

async function loadAnalytics() {
    try {
        const response = await fetch("/api/analytics");
        const analytics = await response.json();
        if (!response.ok) throw new Error(analytics.error || "Unable to load analytics");
        renderMovementChart(analytics.daily);
        renderCategoryChart(analytics.categories);
        renderTopProducts(analytics.topProducts);
    } catch (error) {
        document.getElementById("movementChart").innerHTML = `<p class="chart-empty">${escapeHTML(error.message)}</p>`;
        document.getElementById("categoryLegend").innerHTML = "";
        document.getElementById("topProductsChart").innerHTML = "";
    }
}

async function populateStockProducts() {
    const select = document.getElementById("stockProduct");
    if (!select) return;
    await loadProducts();
    if (allProducts.length === 0) {
        select.innerHTML = `<option value="">No products available</option>`;
        return;
    }
    select.innerHTML = allProducts.map(product =>
        `<option value="${Number(product.id)}">${escapeHTML(product.name)} (${Number(product.quantity || 0)} available)</option>`
    ).join("");
}

async function loadTransactions() {
    const table = document.getElementById("transactionTable");
    if (!table) return;
    try {
        const response = await fetch("/api/transactions");
        const rows = await response.json();
        if (!response.ok) throw new Error(rows.error || "Unable to load transactions");
        table.innerHTML = rows.length ? rows.map(row => `
            <tr><td>#${Number(row.id)}</td><td><strong>${escapeHTML(row.product_name)}</strong><br><small>${escapeHTML(row.sku)}</small></td>
            <td><span class="${row.transaction_type === "IN" ? "stock-in" : "stock-out"}">${row.transaction_type}</span></td>
            <td>${Number(row.quantity)}</td><td>${new Date(row.transaction_date).toLocaleString()}</td></tr>
        `).join("") : `<tr><td colspan="5" style="text-align:center;padding:30px;">No transactions found.</td></tr>`;
    } catch (error) {
        table.innerHTML = `<tr><td colspan="5">${escapeHTML(error.message)}</td></tr>`;
    }
}

const stockForm = document.getElementById("stockForm");
if (stockForm) {
    stockForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (allProducts.length === 0) {
            alert("Add a product before updating stock.");
            showPage("products");
            return;
        }
        const payload = {
            product_id: Number(document.getElementById("stockProduct").value),
            transaction_type: document.getElementById("stockType").value,
            quantity: Number(document.getElementById("stockQuantity").value)
        };
        try {
            const response = await fetch("/api/stock/transaction", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to update stock");
            alert(result.message);
            await loadProducts();
            await populateStockProducts();
            await loadTransactions();
        } catch (error) {
            alert(error.message);
        }
    });
}

async function loadReports() {
    try {
        const response = await fetch("/api/reports/summary");
        const report = await response.json();
        if (!response.ok) throw new Error(report.error || "Unable to load report");
        reportData = report;
        document.getElementById("lowStockCount").textContent = Number(report.lowStockCount).toLocaleString();
        document.getElementById("stockInCount").textContent = Number(report.stockInCount).toLocaleString();
        document.getElementById("stockOutCount").textContent = Number(report.stockOutCount).toLocaleString();
        document.getElementById("reportValue").textContent = formatCurrency(report.inventoryValue);
        document.getElementById("reportTable").innerHTML = report.products.length ? report.products.map(product => {
            const quantity = Number(product.quantity || 0);
            const status = quantity <= report.threshold
                ? `<span class="stock-out">Low stock</span>`
                : `<span class="stock-in">Healthy</span>`;
            return `<tr><td><strong>${escapeHTML(product.name)}</strong></td><td>${escapeHTML(product.sku)}</td><td>${quantity}</td><td>${status}</td></tr>`;
        }).join("") : `<tr><td colspan="4" style="text-align:center;padding:30px;">No products found.</td></tr>`;
    } catch (error) {
        document.getElementById("reportTable").innerHTML = `<tr><td colspan="4">${escapeHTML(error.message)}</td></tr>`;
    }
}

async function loadSettings() {
    try {
        const response = await fetch("/api/settings");
        const settings = await response.json();
        if (!response.ok) throw new Error(settings.error || "Unable to load settings");
        currentCurrency = settings.currency || "Rs.";
        document.querySelector(".brand h2").textContent = settings.company_name || "SmartStock";
        document.getElementById("companyName").value = settings.company_name || "SmartStock";
        document.getElementById("currencySymbol").value = settings.currency || "Rs.";
        document.getElementById("lowStockThreshold").value = settings.low_stock_threshold || "10";
        document.getElementById("emailNotifications").value = settings.email_notifications || "enabled";
    } catch (error) {
        alert(error.message);
    }
}

function updateProfileIdentity(name) {
    const safeName = name || "Administrator";
    document.querySelectorAll(".profile-name").forEach(element => {
        element.textContent = safeName;
    });
    document.getElementById("profileHeading").textContent = safeName;
    document.getElementById("profileInitial").textContent = safeName.trim().charAt(0).toUpperCase() || "A";
    document.querySelector(".avatar-button").textContent = safeName.trim().charAt(0).toUpperCase() || "A";
    document.getElementById("welcomeLabel").textContent = `WELCOME BACK, ${safeName.toUpperCase()}`;
}

async function loadProfile() {
    try {
        const response = await fetch("/api/profile");
        const profile = await response.json();
        if (!response.ok) throw new Error(profile.error || "Unable to load profile");
        document.getElementById("profileName").value = profile.name || "";
        document.getElementById("profileEmail").value = profile.email || "";
        document.getElementById("profilePhone").value = profile.phone || "";
        document.getElementById("profileTimezone").value = profile.timezone || "Asia/Karachi";
        updateProfileIdentity(profile.name);
    } catch (error) {
        document.getElementById("profileSaveStatus").textContent = error.message;
    }
}

const profileForm = document.getElementById("profileForm");
if (profileForm) {
    profileForm.addEventListener("submit", async event => {
        event.preventDefault();
        const status = document.getElementById("profileSaveStatus");
        status.textContent = "Saving...";
        const profile = {
            name: document.getElementById("profileName").value.trim(),
            email: document.getElementById("profileEmail").value.trim(),
            phone: document.getElementById("profilePhone").value.trim(),
            timezone: document.getElementById("profileTimezone").value
        };
        try {
            const response = await fetch("/api/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(profile)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to save profile");
            updateProfileIdentity(result.name);
            status.textContent = result.message;
        } catch (error) {
            status.textContent = error.message;
        }
    });
}

async function loadNotifications() {
    const list = document.getElementById("notificationList");
    const count = document.getElementById("notificationCount");
    try {
        const response = await fetch("/api/reports/summary");
        const report = await response.json();
        if (!response.ok) throw new Error(report.error || "Unable to load inventory alerts");
        const lowStock = report.products.filter(product => Number(product.quantity || 0) <= report.threshold);
        count.textContent = lowStock.length;
        count.hidden = lowStock.length === 0;
        list.innerHTML = lowStock.length
            ? lowStock.map(product => `
                <button type="button" class="notification-item" onclick="showPage('reports'); toggleNotifications()">
                    <span class="notification-dot"></span>
                    <span><strong>${escapeHTML(product.name)}</strong><small>${Number(product.quantity)} in stock · ${escapeHTML(product.sku)}</small></span>
                    <span class="notification-chevron">›</span>
                </button>
            `).join("")
            : `<p class="notification-empty">All good — no products are below the stock threshold.</p>`;
    } catch (error) {
        list.innerHTML = `<p class="notification-empty">${escapeHTML(error.message)}</p>`;
    }
}

function toggleNotifications() {
    const panel = document.getElementById("notificationPanel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) loadNotifications();
}

const settingsForm = document.getElementById("settingsForm");
if (settingsForm) {
    settingsForm.addEventListener("submit", async event => {
        event.preventDefault();
        const payload = {
            company_name: document.getElementById("companyName").value.trim(),
            currency: document.getElementById("currencySymbol").value.trim(),
            low_stock_threshold: Number(document.getElementById("lowStockThreshold").value),
            email_notifications: document.getElementById("emailNotifications").value
        };
        try {
            const response = await fetch("/api/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to save settings");
            alert(result.message);
        } catch (error) {
            alert(error.message);
        }
    });
}

function downloadCsv(filename, headers, rows) {
    const csv = [
        headers.map(value => `"${String(value).replace(/"/g, '""')}"`).join(","),
        ...rows.map(row => row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(","))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

async function exportTransactions() {
    try {
        const response = await fetch("/api/transactions");
        const rows = await response.json();
        if (!response.ok) throw new Error(rows.error || "Unable to export transactions");
        downloadCsv(
            "stock-transactions.csv",
            ["ID", "Product", "SKU", "Type", "Quantity", "Date"],
            rows.map(row => [
                row.id,
                row.product_name,
                row.sku,
                row.transaction_type,
                row.quantity,
                row.transaction_date
            ])
        );
    } catch (error) {
        alert(error.message);
    }
}

async function exportReport() {
    if (!reportData) await loadReports();
    if (!reportData) return;
    downloadCsv(
        "inventory-report.csv",
        ["Product", "SKU", "Quantity", "Price", "Status"],
        reportData.products.map(product => {
            const quantity = Number(product.quantity || 0);
            return [
                product.name,
                product.sku,
                quantity,
                product.price,
                quantity <= reportData.threshold ? "Low stock" : "Healthy"
            ];
        })
    );
}

window.loadTransactions = loadTransactions;
window.loadReports = loadReports;
window.exportTransactions = exportTransactions;
window.exportReport = exportReport;
window.showPage = showPage;
window.toggleNotifications = toggleNotifications;

loadSettings();
loadProfile();
loadNotifications();
showPage(location.hash.replace("#", "") || "dashboard");
