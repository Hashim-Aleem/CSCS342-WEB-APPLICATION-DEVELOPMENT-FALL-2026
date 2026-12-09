import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import freeDeliveryImage from "../assets/free-delivery.jpg";
import heroVideo from "../assets/hero.mp4";
import Navbar from "../components/Navbar";
import RecommendedProducts from "../components/RecommendedProducts";
import { fetchProductPage } from "../services/catalogApi";
import { catalogPlaceholderImage, handleCatalogImageError } from "../utils/store";

export default function Home() {
  const experienceRef = useRef(null);
  const [experienceVisible, setExperienceVisible] = useState(false);
  const [assistantProduct, setAssistantProduct] = useState(null);
  const [giftProduct, setGiftProduct] = useState(null);

  // Show one shirt and one dress from the database in the cards below.
  useEffect(() => {
    fetchProductPage({ category: "Tops", gender: "men", limit: 1 })
      .then((page) => setAssistantProduct(page.products[0] || null))
      .catch(console.error);
    fetchProductPage({ category: "Dresses", gender: "women", limit: 1 })
      .then((page) => setGiftProduct(page.products[0] || null))
      .catch(console.error);
  }, []);

  useEffect(() => {
    const section = experienceRef.current;
    if (!section) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setExperienceVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setExperienceVisible(true);
      observer.disconnect();
    }, { threshold: 0.16 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Navbar overlay />
      <main className="home-page">
        <section className="home-video-hero" aria-labelledby="home-hero-title">
          <video src={heroVideo} autoPlay loop muted playsInline className="home-video-hero__video" />
          <div className="home-video-hero__shade" />
          <div className="home-video-hero__content">
            <p>ANDAAZ</p>
            <h1 id="home-hero-title">Andaaz Classic</h1>
            <Link className="home-video-hero__button" to="/collections">
              Discover the Collections <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="andaaz-experience" ref={experienceRef} aria-labelledby="experience-title">
          <div className="andaaz-experience__inner">
            <header className="andaaz-experience__heading">
              <p><i aria-hidden="true" />The Andaaz experience</p>
              <h2 id="experience-title">Thoughtful service, every <em>step</em></h2>
              <span>From discovering a new favourite to receiving it at your door, we make getting dressed feel easy.</span>
            </header>

            <div className={`andaaz-experience__grid ${experienceVisible ? "is-visible" : ""}`}>
              <article className="experience-card experience-card--assistant">
                <div className="experience-card__image experience-card__image--catalog">
                  <img src={assistantProduct?.image || catalogPlaceholderImage} alt={assistantProduct?.name || "Andaaz clothing collection"} loading="lazy" onError={handleCatalogImageError} />
                  <span className="experience-card__overlay" aria-hidden="true"><i className="fa-solid fa-shirt" /></span>
                </div>
                <div className="experience-card__content">
                  <p>Everyday style</p>
                  <h3>Shirts for <em>every day</em></h3>
                  <span>Formal, casual and everything in between, in sizes that fit.</span>
                  <Link className="experience-action experience-action--dark" to="/collections?type=Tops">Shop shirts <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
                </div>
              </article>

              <article className="experience-card experience-card--gift">
                <div className="experience-card__image experience-card__image--catalog">
                  <img src={giftProduct?.image || catalogPlaceholderImage} alt={giftProduct?.name || "Andaaz gift selection"} loading="lazy" onError={handleCatalogImageError} />
                </div>
                <div className="experience-card__content">
                  <p>For someone special</p>
                  <h3>The gift <em>edit</em></h3>
                  <span>Hand-picked pieces for the people you love, ready for every occasion.</span>
                  <div className="experience-action-group">
                    <Link className="experience-action experience-action--outline" to="/collections?gender=women">Gifts for her</Link>
                    <Link className="experience-action experience-action--outline" to="/collections?gender=men">Gifts for him</Link>
                  </div>
                </div>
              </article>

              <article className="experience-card experience-card--delivery">
                <div className="experience-card__image experience-card__image--delivery">
                  <img src={freeDeliveryImage} alt="Andaaz free delivery and easy returns" loading="lazy" />
                </div>
                <div className="experience-card__content">
                  <p>Made for Pakistan</p>
                  <h3>Free delivery, easy <em>returns</em></h3>
                  <span>Enjoy free delivery across Pakistan and a simple 7-day return process.</span>
                  <Link className="experience-action experience-action--dark" to="/collections">Start shopping <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <RecommendedProducts />

        <footer className="andaaz-footer">
          <div className="andaaz-footer__inner">
            <section className="andaaz-footer__links" aria-label="Footer navigation">
              <div className="andaaz-footer__brand"><strong>ANDAAZ</strong><p>Curated edits for everyday dressing.</p></div>
              <nav aria-label="Shop"><h2>Shop</h2><Link to="/collections">New arrivals</Link><Link to="/collections?gender=women">Women</Link><Link to="/collections?gender=men">Men</Link><Link to="/collections">All collections</Link></nav>
              
              <nav aria-label="Account"><h2>Account</h2><Link to="/profile">My profile</Link><Link to="/profile/orders">My orders</Link><Link to="/profile/wishlist">Wishlist</Link><Link to="/cart">Shopping bag</Link></nav>
            </section>

            <div className="andaaz-footer__bottom"><span>© {new Date().getFullYear()} ANDAAZ. All rights reserved.</span></div>
          </div>
        </footer>
      </main>
    </>
  );
}
