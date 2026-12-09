const MEN_PATTERN = /\b(men|man|mens|men's|male|boys?)\b/i;
const WOMEN_PATTERN = /\b(women|woman|womens|women's|ladies|lady|female|girls?)\b/i;
const UNISEX_PATTERN = /\b(unisex|gender[\s-]?neutral)\b/i;

// Corrections for source records whose supplied imagery conflicts with the imported gender.
const CATALOG_GENDER_OVERRIDES = {
  "csv-ke4024-blk": "women"
};

function toSearchText(value) {
  if (Array.isArray(value)) return value.map(toSearchText).join(" ");
  return String(value || "").trim();
}

export function getProductGender(product = {}) {
  if (CATALOG_GENDER_OVERRIDES[product.id]) return CATALOG_GENDER_OVERRIDES[product.id];

  const explicitGender = toSearchText(product.gender);
  const context = [
    product.department,
    product.audience,
    product.section,
    product.category,
    product.site_category,
    product.tags,
    product.name
  ].map(toSearchText).join(" ");
  const explicitText = explicitGender.toLowerCase();
  const text = `${explicitGender} ${context}`.trim();

  if (UNISEX_PATTERN.test(explicitText) || (!explicitText && UNISEX_PATTERN.test(text))) return "unisex";
  if (WOMEN_PATTERN.test(explicitText) || (!explicitText && WOMEN_PATTERN.test(text))) return "women";
  if (MEN_PATTERN.test(explicitText) || (!explicitText && MEN_PATTERN.test(text))) return "men";
  return "other";
}

export function matchesCollectionGender(product, selectedGender) {
  const gender = getProductGender(product);
  return gender === selectedGender || gender === "unisex";
}
