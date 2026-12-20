import { Router } from 'express';
import { Restaurant, MenuItem } from '../models/index.js';
import { ApiError } from '../utils/errors.js';

const r = Router();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = { popular: { popularity: -1 }, time: { estimatedDeliveryTime: 1 }, fee: { deliveryFee: 1 }, rating: { rating: -1 } };

// GET /api/restaurants?q=&cuisine=&minRating=&sort=  (q matches restaurant name, cuisine or dish name)
r.get('/', async (req, res) => {
  const { q, cuisine, minRating, sort = 'popular' } = req.query;
  const filter = {};
  if (q) {
    const rx = new RegExp(esc(String(q)), 'i');
    const dishRestaurants = await MenuItem.distinct('restaurantId', { name: rx });
    filter.$or = [{ name: rx }, { cuisine: rx }, { _id: { $in: dishRestaurants } }];
  }
  if (cuisine) filter.cuisine = String(cuisine);
  if (minRating) filter.rating = { $gte: Number(minRating) || 0 };
  res.json(await Restaurant.find(filter).sort(SORTS[sort] || SORTS.popular));
});
r.get('/cuisines', async (_req, res) => res.json(await Restaurant.distinct('cuisine')));
r.get('/dishes/popular', async (_req, res) => res.json(await MenuItem.find({ isAvailable: true }).sort({ price: -1 }).limit(8).populate('restaurantId', 'name')));
r.get('/:id', async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');
  res.json(restaurant);
});
r.get('/:id/menu', async (req, res) => res.json(await MenuItem.find({ restaurantId: req.params.id }).sort({ category: 1, name: 1 })));
export default r;
