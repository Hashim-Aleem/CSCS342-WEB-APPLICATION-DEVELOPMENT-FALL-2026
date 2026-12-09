import { useEffect, useState } from "react";
import { useAuthUser } from "../context/AuthContext";
import { createReview, deleteReview, fetchReviews, updateReview } from "../services/catalogApi";

const STARS = [1, 2, 3, 4, 5];

function Stars({ rating }) {
  return (
    <span className="stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {STARS.map((star) => {
        let icon = "fa-regular fa-star";
        if (star <= Math.round(rating)) icon = "fa-solid fa-star";
        return <i key={star} className={icon} aria-hidden="true" />;
      })}
    </span>
  );
}

export default function ProductReviews({ productId }) {
  const { user, profile } = useAuthUser();
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      setData(await fetchReviews(productId));
    } catch (problem) {
      setError(problem.message);
    }
  }

  useEffect(() => { load(); }, [productId, user?.id]);

  function closeForm() {
    setEditing(false);
    setRating(0);
    setComment("");
    setError("");
  }

  function startEditing(review) {
    setEditing(true);
    setRating(review.rating);
    setComment(review.comment);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (rating === 0) return setError("Choose how many stars to give.");
    if (!comment.trim()) return setError("Write a short comment.");

    const review = { rating: rating, comment: comment.trim() };
    setSaving(true);
    try {
      if (editing) await updateReview(data.my_review_id, review);
      else await createReview(productId, review);
      closeForm();
      await load();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(review) {
    if (!window.confirm("Delete this review?")) return;
    try {
      await deleteReview(review.id);
      closeForm();
      await load();
    } catch (problem) {
      setError(problem.message);
    }
  }

  if (!data) {
    if (error) return <p className="catalog-notice" role="alert">{error}</p>;
    return null;
  }

  const showForm = data.can_review || editing;
  const isAdmin = profile?.role === "admin";

  return (
    <section className="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Customer reviews</h2>
      {data.count > 0 && <p className="reviews-average"><Stars rating={data.average} /> <strong>{data.average.toFixed(1)}</strong> out of 5 ({data.count})</p>}
      {data.count === 0 && <p>No reviews yet. Customers can review this product after receiving it.</p>}
      {error && <p className="catalog-notice" role="alert">{error}</p>}

      {showForm && (
        <form className="review-form" onSubmit={submit}>
          <fieldset>
            <legend>Your rating</legend>
            {STARS.map((star) => (
              <label key={star}>
                <input type="radio" name="rating" value={star} checked={rating === star} onChange={() => setRating(star)} />
                <i className={star <= rating ? "fa-solid fa-star" : "fa-regular fa-star"} aria-hidden="true" />
                <span className="visually-hidden">{star} stars</span>
              </label>
            ))}
          </fieldset>
          <textarea aria-label="Your review" placeholder="What did you think of it?" rows="3" maxLength="500" value={comment} onChange={(event) => setComment(event.target.value)} />
          <div>
            <button type="submit" className="dark-button" disabled={saving}>{editing ? "Save review" : "Post review"}</button>
            {editing && <button type="button" className="text-button" onClick={closeForm}>Cancel</button>}
          </div>
        </form>
      )}

      {data.items.map((review) => {
        const isMine = review.id === data.my_review_id;
        return (
          <article className="review" key={review.id}>
            <header><strong>{review.customer}</strong><Stars rating={review.rating} /><small>{new Date(review.created_at).toLocaleDateString("en-PK", { dateStyle: "medium" })}</small></header>
            <p>{review.comment}</p>
            {isMine && <button type="button" className="text-button" onClick={() => startEditing(review)}>Edit</button>}
            {(isMine || isAdmin) && <button type="button" className="text-button" onClick={() => remove(review)}>Delete</button>}
          </article>
        );
      })}
    </section>
  );
}
