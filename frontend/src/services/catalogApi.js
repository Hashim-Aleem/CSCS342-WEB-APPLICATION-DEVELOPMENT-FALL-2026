// The FYP's API file, changed to call Django instead of FastAPI and Firebase.
// Pages use these functions and never call fetch directly.
import { apiRequest } from "./api";

// Django's field names -> the names the FYP pages use.
function toProduct(data) {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    category: data.category_name,
    price: Number(data.price),
    stock: data.stock,
    sizes: data.size_list,
    gender: data.gender,
    color: data.color,
    brand: data.brand,
    image: data.image_url,
    featured: data.is_featured,
  };
}

function toCartItem(data) {
  const product = toProduct(data.product);
  return {
    id: data.id,
    productId: product.id,
    name: product.name,
    price: product.price,
    image: product.image,
    color: product.color,
    size: data.size,
    quantity: data.quantity,
  };
}

function toOrder(data) {
  return {
    id: data.id,
    orderNumber: "AZ-" + String(data.id).padStart(5, "0"),
    customerName: data.name,
    email: data.email,
    phone: data.phone,
    city: data.city,
    address: data.address,
    total: Number(data.total),
    status: data.status,
    created_at: data.created_at,
    items: data.items.map(function (item) {
      return { id: item.id, name: item.product_name, image: item.image_url, size: item.size, price: Number(item.price), quantity: item.quantity };
    }),
  };
}

// ---------- Products ----------

export async function fetchProductPage(filters) {
  const params = new URLSearchParams();
  Object.keys(filters).forEach(function (key) {
    const value = filters[key];
    if (value !== "" && value !== "All" && value !== null && value !== undefined) {
      params.set(key, value);
    }
  });
  const data = await apiRequest("/products/?" + params);
  return { products: data.results.map(toProduct), total: data.count, hasMore: data.next !== null };
}

export async function fetchProduct(id) {
  return toProduct(await apiRequest("/products/" + id + "/"));
}

export function fetchProductStats() {
  return apiRequest("/products/stats/");
}

// FormData lets us send a picture together with the text.
function productFormData(form) {
  const data = new FormData();
  ["name", "category", "price", "stock", "sizes", "gender", "description", "is_featured"].forEach(function (key) {
    data.append(key, form[key]);
  });
  if (form.file) {
    data.append("image", form.file);
  }
  return data;
}

export function createProduct(form) {
  return apiRequest("/products/", "POST", productFormData(form));
}

export function updateProduct(id, form) {
  return apiRequest("/products/" + id + "/", "PATCH", productFormData(form));
}

export function deleteProduct(id) {
  return apiRequest("/products/" + id + "/", "DELETE");
}

// ---------- AI recommendations ----------

export async function fetchRecommendations() {
  const data = await apiRequest("/recommendations/");
  return { personal: data.personal, products: data.products.map(toProduct) };
}

export async function fetchSimilarProducts(id) {
  const products = await apiRequest("/products/" + id + "/similar/");
  return products.map(toProduct);
}

export function recordProductView(id) {
  return apiRequest("/products/" + id + "/view/", "POST");
}

// ---------- Notifications ----------

export function fetchNotifications() {
  return apiRequest("/notifications/");
}

export function markNotificationsRead() {
  return apiRequest("/notifications/read/", "POST");
}

// ---------- Categories ----------

export function fetchCategories() {
  return apiRequest("/categories/");
}

export function createCategory(name) {
  return apiRequest("/categories/", "POST", { name: name });
}

export function updateCategory(id, name) {
  return apiRequest("/categories/" + id + "/", "PATCH", { name: name });
}

export function deleteCategory(id) {
  return apiRequest("/categories/" + id + "/", "DELETE");
}

// ---------- Cart ----------

export async function fetchCart() {
  const items = await apiRequest("/cart/");
  return items.map(toCartItem);
}

export function addCartItem(productId, size, quantity) {
  return apiRequest("/cart/", "POST", { product: productId, size: size, quantity: quantity });
}

export function updateCartItem(id, quantity) {
  return apiRequest("/cart/" + id + "/", "PATCH", { quantity: quantity });
}

export function deleteCartItem(id) {
  return apiRequest("/cart/" + id + "/", "DELETE");
}

// ---------- Wishlist ----------

export async function fetchWishlist() {
  const items = await apiRequest("/wishlist/");
  return items.map(function (item) {
    return { id: item.id, product: toProduct(item.product_details) };
  });
}

export function addWishlistItem(productId) {
  return apiRequest("/wishlist/", "POST", { product: productId });
}

export function deleteWishlistItem(id) {
  return apiRequest("/wishlist/" + id + "/", "DELETE");
}

// ---------- Orders ----------

export async function checkoutCart(customer) {
  return toOrder(await apiRequest("/orders/", "POST", customer));
}

export async function fetchMyOrders() {
  const orders = await apiRequest("/orders/");
  return orders.map(toOrder);
}

export async function cancelOrder(id) {
  return toOrder(await apiRequest("/orders/" + id + "/cancel/", "POST"));
}

// ---------- Reviews ----------

export function fetchReviews(productId) {
  return apiRequest("/products/" + productId + "/reviews/");
}

export function createReview(productId, review) {
  return apiRequest("/products/" + productId + "/reviews/", "POST", review);
}

export function updateReview(id, review) {
  return apiRequest("/reviews/" + id + "/", "PATCH", review);
}

export function deleteReview(id) {
  return apiRequest("/reviews/" + id + "/", "DELETE");
}

// ---------- Admin ----------

export async function fetchAdminOrders() {
  const orders = await apiRequest("/admin/orders/");
  return orders.map(toOrder);
}

export async function updateAdminOrderStatus(id, status) {
  return toOrder(await apiRequest("/admin/orders/" + id + "/", "PATCH", { status: status }));
}

export function fetchCustomers() {
  return apiRequest("/customers/");
}

export async function fetchDashboard() {
  const data = await apiRequest("/admin/dashboard/");
  data.recent_orders = data.recent_orders.map(toOrder);
  return data;
}
