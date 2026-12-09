// Small helpers shared by many pages (from the FYP).

export const catalogPlaceholderImage = "/product-placeholder.svg";

export const money = (value = 0) => `PKR ${Number(value || 0).toLocaleString()}`;

export const PAKISTAN_CITIES = [
  "Abbottabad", "Bahawalpur", "Bannu", "Burewala", "Chakwal", "Chiniot", "Dera Ghazi Khan", "Dera Ismail Khan",
  "Faisalabad", "Gilgit", "Gujranwala", "Gujrat", "Hyderabad", "Islamabad", "Jacobabad", "Jhang", "Jhelum",
  "Karachi", "Kasur", "Khairpur", "Khanewal", "Khuzdar", "Kohat", "Lahore", "Larkana", "Mardan", "Mingora",
  "Mirpur Khas", "Multan", "Muzaffarabad", "Muzaffargarh", "Nawabshah", "Nowshera", "Okara", "Peshawar", "Quetta",
  "Rahim Yar Khan", "Rawalpindi", "Sahiwal", "Sargodha", "Sheikhupura", "Sialkot", "Sukkur", "Swabi", "Taxila",
  "Turbat", "Vehari", "Wah Cantt", "Wazirabad", "Zhob"
];

export function handleCatalogImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = catalogPlaceholderImage;
}

const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "24", "26", "28", "30", "32", "34", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"];

export function sortSizes(sizes) {
  return [...sizes].sort((a, b) => {
    const left = sizeOrder.indexOf(a);
    const right = sizeOrder.indexOf(b);
    if (left !== -1 || right !== -1) return (left === -1 ? 999 : left) - (right === -1 ? 999 : right);
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

export function getCategoryLabel(category) {
  return category === "Tops" ? "Shirts" : category;
}
