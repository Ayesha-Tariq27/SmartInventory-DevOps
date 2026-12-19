
const API_URL = "/api/products";
const CATEGORY_API = "/api/categories";
const DASHBOARD_API = "/api/dashboard/stats";

let allProducts = [];
let allCategories = [];
let editingCategoryId = null;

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
    return "Rs. " + Number(value || 0).toLocaleString("en-PK", {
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

    } catch (error) {
        console.error("Category loading error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="4">Unable to load categories. Please try again.</td>
            </tr>
        `;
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
