import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthUser } from "../context/AuthContext";
import { fetchRecommendations } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError, money } from "../utils/store";

// Products chosen by the AI engine in Django (backend/recommendations/engine.py).
export default function RecommendedProducts() {
  const { user, loading } = useAuthUser();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (loading) return undefined;
    let active = true;
    fetchRecommendations()
      .then((result) => { if (active) setData(result); })
      .catch(console.error);
    return () => { active = false; };
  }, [loading, user?.id]);

  // If there is nothing to show, leave the section out.
  if (!data || data.products.length === 0) return null;

  let eyebrow = "Popular picks";
  let title = "Featured pieces";
  if (data.personal) {
    eyebrow = "Based on what you like";
    title = "Recommended for you";
  }

  return (
    <section className="recommended" aria-labelledby="recommended-title">
      <div className="related-products__head">
        <div><p>{eyebrow}</p><h2 id="recommended-title">{title}</h2></div>
        <Link to="/collections">View all <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
      </div>
      <div className="related-products__grid">
        {data.products.map((item) => (
          <Link className="related-product-card" key={item.id} to={`/products/${item.id}`}>
            <img src={item.image || catalogPlaceholderImage} onError={handleCatalogImageError} alt={item.name} loading="lazy" />
            <div><p>{item.category}</p><h3>{item.name}</h3><strong>{money(item.price)}</strong></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
