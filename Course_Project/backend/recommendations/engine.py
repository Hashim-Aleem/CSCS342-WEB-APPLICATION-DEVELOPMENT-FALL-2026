"""
The AI recommendation engine.

Method: content-based filtering with TF-IDF and cosine similarity.

1. Every product is turned into a list of words (category, colour, name...).
2. TF-IDF gives each word a score. Rare words ("denim") score higher than
   common ones ("fit"), because rare words tell us more about a product.
3. Each product becomes a vector (a dictionary of word -> score).
4. Cosine similarity compares two vectors: 0 = nothing alike, 1 = the same.

For a customer, we add up the vectors of the products they viewed, saved and
bought. That total is their "taste". We then recommend the products closest to it.
"""

import math
import re
from collections import Counter

from catalog.models import Product
from orders.models import CartItem, OrderItem, WishlistItem

from .models import ProductView

# How strongly each action shows that a customer likes a product.
BOUGHT = 4
IN_CART = 3
IN_WISHLIST = 3
VIEWED = 1

RECENT_VIEWS = 20


def get_words(product):
    """Turn one product into a list of words. Important words are repeated."""
    words = re.findall(r'[a-z]{3,}', f'{product.name} {product.color}'.lower())
    words = words * 2
    words += re.findall(r'[a-z]{3,}', product.description.lower())
    words += [f'category:{product.category_id}'] * 4
    words += [f'gender:{product.gender}'] * 4
    return words


def build_vectors(products):
    """Return {product id: {word: TF-IDF score}} for all products."""
    word_counts = {}
    for product in products:
        word_counts[product.id] = Counter(get_words(product))

    # In how many products does each word appear?
    products_with_word = Counter()
    for counts in word_counts.values():
        products_with_word.update(counts.keys())

    vectors = {}
    for product_id, counts in word_counts.items():
        total_words = sum(counts.values())
        vector = {}
        for word, count in counts.items():
            tf = count / total_words
            idf = math.log((1 + len(products)) / (1 + products_with_word[word])) + 1
            vector[word] = tf * idf
        vectors[product_id] = vector
    return vectors


def cosine_similarity(a, b):
    """Compare two vectors. 0 = nothing alike, 1 = the same."""
    dot_product = sum(score * b.get(word, 0) for word, score in a.items())
    length_a = math.sqrt(sum(score ** 2 for score in a.values()))
    length_b = math.sqrt(sum(score ** 2 for score in b.values()))
    if length_a == 0 or length_b == 0:
        return 0
    return dot_product / (length_a * length_b)


def rank(target, products, vectors, skip_ids, limit):
    """Return the in-stock products whose vectors are closest to the target."""
    choices = [p for p in products if p.stock > 0 and p.id not in skip_ids]
    choices.sort(key=lambda p: cosine_similarity(target, vectors[p.id]), reverse=True)
    return choices[:limit]


def similar_products(product, limit=4):
    """Products like this one."""
    products = list(Product.objects.select_related('category'))
    vectors = build_vectors(products)
    return rank(vectors[product.id], products, vectors, {product.id}, limit)


def get_interests(user):
    """Return {product id: points} from everything this customer has done."""
    bought = OrderItem.objects.filter(order__user=user, product__isnull=False)
    actions = [
        (BOUGHT, bought.values_list('product_id', flat=True)),
        (IN_CART, CartItem.objects.filter(user=user).values_list('product_id', flat=True)),
        (IN_WISHLIST, WishlistItem.objects.filter(user=user).values_list('product_id', flat=True)),
        (VIEWED, ProductView.objects.filter(user=user).values_list('product_id', flat=True)[:RECENT_VIEWS]),
    ]
    interests = Counter()
    for points, product_ids in actions:
        for product_id in set(product_ids):
            interests[product_id] += points
    return interests


def recommend_for(user, limit=8):
    """
    Return (products, is_personal).
    A visitor with no history gets featured products, so is_personal is False.
    """
    interests = Counter()
    if user.is_authenticated:
        interests = get_interests(user)

    if not interests:
        featured = Product.objects.select_related('category').filter(stock__gt=0)
        return list(featured.order_by('-is_featured', '-created_at', '-id')[:limit]), False

    products = list(Product.objects.select_related('category'))
    vectors = build_vectors(products)

    # Add up the vectors of the products this customer likes.
    taste = Counter()
    for product_id, points in interests.items():
        for word, score in vectors[product_id].items():
            taste[word] += score * points

    # Do not recommend what they already know about.
    return rank(taste, products, vectors, set(interests), limit), True
