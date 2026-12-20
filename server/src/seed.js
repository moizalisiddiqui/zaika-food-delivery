import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { User, Restaurant, MenuItem, Order, Payment, Notification, RiderLocation } from './models/index.js';
import { calcTotals } from './utils/pricing.js';

export const DEMO_PASSWORD = 'Demo@1234';
const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=70`;
const IMG = {
  karahi: img('1585937421612-70a008356fbe'), biryani: img('1563379091339-03b21ab4a4f8'), bbq: img('1529193591184-b1d58069ecdd'),
  burger: img('1568901346375-23c9450c58cd'), fries: img('1573080496219-bb080dd4f877'), pizza: img('1513104890138-7c749659a591'),
  pasta: img('1621996346565-e3dbc646d9a9'), sushi: img('1579871494447-9811cf80d66c'), noodles: img('1585032226651-759b368d7246'),
  dessert: img('1551024601-bec78aea704b'), salad: img('1512621776951-a57141f2eefd'), coffee: img('1509042239860-f550ce710b93'),
};
// [name, price, category, imageKey, description]
const RESTAURANTS = [
  { name: 'Lahori Karahi House', cuisine: 'Pakistani', image: 'karahi', fee: 99, eta: 35, rating: 4.7, featured: true, coords: { lat: 31.5204, lng: 74.3587 }, address: 'MM Alam Road, Gulberg III, Lahore',
    desc: 'Charcoal-fired karahis, dum biryani and tandoori breads cooked the old Lahori way.',
    items: [['Chicken Karahi (Half)', 1450, 'Karahi', 'karahi', 'Tomato, green chilli and ginger cooked in a wok over high flame.'], ['Mutton Karahi (Half)', 2400, 'Karahi', 'karahi', 'Tender mutton in a rich desi ghee masala.'], ['Chicken Biryani', 650, 'Rice', 'biryani', 'Fragrant basmati layered with spiced chicken and aloo.'], ['Beef Pulao', 750, 'Rice', 'biryani', 'Yakhni-cooked rice with tender beef pieces.'], ['Seekh Kebab (4 pcs)', 720, 'BBQ', 'bbq', 'Minced beef skewers grilled over coal.'], ['Chicken Tikka', 560, 'BBQ', 'bbq', 'Leg-quarter marinated overnight in yoghurt spices.'], ['Garlic Naan', 120, 'Breads', 'karahi', 'Tandoor-baked naan with garlic butter.'], ['Kheer', 300, 'Desserts', 'dessert', 'Slow-cooked rice pudding with cardamom and pistachio.']] },
  { name: 'Smash & Stack', cuisine: 'Burgers', image: 'burger', fee: 149, eta: 25, rating: 4.5, featured: true, coords: { lat: 31.4697, lng: 74.2728 }, address: 'Phase 5, DHA, Lahore',
    desc: 'Smashed beef patties, crispy chicken and loaded fries.',
    items: [['Classic Smash Burger', 890, 'Burgers', 'burger', 'Double smashed patty, cheddar, pickles, house sauce.'], ['Crispy Zinger', 750, 'Burgers', 'burger', 'Crunchy fried chicken fillet with spicy mayo.'], ['Jalapeno Melt', 990, 'Burgers', 'burger', 'Pepper jack, grilled jalapenos and chipotle.'], ['Mushroom Swiss', 1050, 'Burgers', 'burger', 'Sauteed mushrooms and melted Swiss cheese.'], ['Loaded Fries', 550, 'Sides', 'fries', 'Fries with cheese sauce, jalapenos and beef bits.'], ['Curly Fries', 390, 'Sides', 'fries', 'Seasoned curly fries.'], ['Caesar Salad', 650, 'Salads', 'salad', 'Romaine, parmesan, croutons, caesar dressing.'], ['Iced Latte', 450, 'Drinks', 'coffee', 'Double espresso over ice and milk.']] },
  { name: 'Napoli Slice', cuisine: 'Italian', image: 'pizza', fee: 120, eta: 40, rating: 4.6, featured: false, coords: { lat: 31.5497, lng: 74.3436 }, address: 'Main Boulevard, Model Town, Lahore',
    desc: 'Wood-fired Neapolitan pizzas and fresh pasta.',
    items: [['Margherita Pizza', 1290, 'Pizza', 'pizza', 'San Marzano tomato, fior di latte, basil.'], ['Pepperoni Pizza', 1590, 'Pizza', 'pizza', 'Beef pepperoni and mozzarella.'], ['Chicken Tikka Pizza', 1490, 'Pizza', 'pizza', 'Desi twist with tikka chunks and onions.'], ['Four Cheese Pizza', 1690, 'Pizza', 'pizza', 'Mozzarella, cheddar, parmesan, gouda.'], ['Fettuccine Alfredo', 1150, 'Pasta', 'pasta', 'Creamy parmesan sauce with grilled chicken.'], ['Arrabbiata Penne', 990, 'Pasta', 'pasta', 'Spicy tomato and garlic sauce.'], ['Garden Salad', 550, 'Salads', 'salad', 'Seasonal greens with balsamic.'], ['Tiramisu', 690, 'Desserts', 'dessert', 'Espresso-soaked ladyfingers and mascarpone.']] },
  { name: 'Tokyo Bento', cuisine: 'Japanese', image: 'sushi', fee: 199, eta: 45, rating: 4.4, featured: true, coords: { lat: 31.5102, lng: 74.3441 }, address: 'Liberty Market, Gulberg, Lahore',
    desc: 'Sushi rolls, ramen and bento boxes made fresh to order.',
    items: [['California Roll (8)', 1450, 'Sushi', 'sushi', 'Crab stick, avocado, cucumber, tobiko.'], ['Salmon Nigiri (4)', 1850, 'Sushi', 'sushi', 'Fresh salmon over seasoned rice.'], ['Dragon Roll (8)', 1950, 'Sushi', 'sushi', 'Prawn tempura topped with avocado.'], ['Chicken Ramen', 1350, 'Ramen', 'noodles', 'Rich broth, soft egg, chashu chicken.'], ['Spicy Miso Ramen', 1450, 'Ramen', 'noodles', 'Miso broth with chilli oil.'], ['Teriyaki Bento', 1600, 'Bento', 'sushi', 'Chicken teriyaki, rice, salad, gyoza.'], ['Yaki Udon', 1250, 'Noodles', 'noodles', 'Stir-fried udon with vegetables.'], ['Matcha Cheesecake', 750, 'Desserts', 'dessert', 'Creamy cheesecake with matcha.']] },
  { name: 'Sweet Tooth Patisserie', cuisine: 'Desserts', image: 'dessert', fee: 99, eta: 30, rating: 4.8, featured: false, coords: { lat: 31.4805, lng: 74.3239 }, address: 'Johar Town, Lahore',
    desc: 'Cakes, pastries and specialty coffee.',
    items: [['Chocolate Fudge Slice', 550, 'Cakes', 'dessert', 'Triple-layer chocolate fudge cake.'], ['Red Velvet Slice', 520, 'Cakes', 'dessert', 'Cream cheese frosting.'], ['Lotus Cheesecake', 690, 'Cakes', 'dessert', 'Biscoff base and spread.'], ['Molten Lava Cake', 600, 'Desserts', 'dessert', 'Served warm with a gooey centre.'], ['Brownie Box (4)', 850, 'Desserts', 'dessert', 'Fudgy walnut brownies.'], ['Cappuccino', 480, 'Coffee', 'coffee', 'Double shot, velvety foam.'], ['Spanish Latte', 560, 'Coffee', 'coffee', 'Sweetened condensed milk latte.'], ['Fruit Salad Cup', 420, 'Healthy', 'salad', 'Seasonal fresh fruit.']] },
];

export async function seedDatabase() {
  await Promise.all([User, Restaurant, MenuItem, Order, Payment, Notification, RiderLocation].map((m) => m.deleteMany({})));
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const customer = await User.create({ name: 'Ayesha Khan', email: 'customer@demo.com', phone: '0300-1234567', passwordHash, role: 'customer', addresses: [{ label: 'Home', address: 'House 12, Street 4, Gulberg II, Lahore' }] });
  const riders = await User.create([
    { name: 'Bilal Ahmed', email: 'rider@demo.com', phone: '0321-1111111', passwordHash, role: 'rider', rider: { isOnline: true, vehicleType: 'Motorbike', vehicleNumber: 'LEA-1234', location: { lat: 31.515, lng: 74.35 } } },
    { name: 'Usman Tariq', email: 'rider2@demo.com', phone: '0321-2222222', passwordHash, role: 'rider', rider: { isOnline: false, vehicleType: 'Motorbike', vehicleNumber: 'LEB-5678', location: { lat: 31.47, lng: 74.28 } } },
    { name: 'Hamza Ali', email: 'rider3@demo.com', phone: '0321-3333333', passwordHash, role: 'rider', rider: { isOnline: false, vehicleType: 'Bicycle', vehicleNumber: 'CYC-09', location: { lat: 31.55, lng: 74.34 } } },
  ]);
  const restaurants = [];
  for (const [i, d] of RESTAURANTS.entries()) {
    const manager = await User.create({ name: `${d.name} Manager`, email: i === 0 ? 'restaurant@demo.com' : `restaurant${i + 1}@demo.com`, phone: `0333-000000${i}`, passwordHash, role: 'restaurant' });
    const r = await Restaurant.create({
      name: d.name, description: d.desc, cuisine: d.cuisine, logo: IMG[d.image], coverImage: IMG[d.image], address: d.address, coordinates: d.coords,
      phone: `042-3570000${i}`, managerId: manager._id, menuCategories: [...new Set(d.items.map((x) => x[2]))], deliveryFee: d.fee,
      estimatedDeliveryTime: d.eta, rating: d.rating, isFeatured: d.featured, popularity: 50 - i * 7,
    });
    manager.restaurantId = r._id;
    await manager.save();
    const items = await MenuItem.create(d.items.map(([name, price, category, im, description], k) => ({ restaurantId: r._id, name, price, category, image: IMG[im], description, isAvailable: !(i === 0 && k === 3), preparationTime: 15 })));
    restaurants.push({ r, items });
  }
  // Sample orders in several states (delivered ones feed the revenue charts).
  let seq = 0;
  const mk = async (rIdx, picks, status, daysAgo, extra = {}) => {
    const { r, items } = restaurants[rIdx];
    const lines = picks.map(([k, q]) => ({ menuItemId: items[k]._id, name: items[k].name, price: items[k].price, quantity: q, image: items[k].image }));
    const totals = calcTotals(lines.reduce((s, l) => s + l.price * l.quantity, 0), r.deliveryFee);
    const at = new Date(Date.now() - daysAgo * 864e5);
    const o = await Order.create({
      orderNumber: `ZK-DEMO${String(++seq).padStart(3, "0")}`, customerId: customer._id, restaurantId: r._id, items: lines, ...totals,
      customerName: customer.name, customerPhone: customer.phone, deliveryAddress: customer.addresses[0].address,
      deliveryCoordinates: { lat: r.coordinates.lat + 0.018, lng: r.coordinates.lng + 0.016 }, paymentMethod: 'cod',
      paymentStatus: status === 'delivered' ? 'paid' : 'pending', orderStatus: status, statusHistory: [{ from: null, to: 'pending', role: 'customer', at }, ...(status !== 'pending' ? [{ from: 'pending', to: status, role: 'system', at }] : [])],
      estimatedDeliveryTime: new Date(at.getTime() + r.estimatedDeliveryTime * 60000), createdAt: at, updatedAt: at, ...extra,
    });
    await Payment.create({ orderId: o._id, paymentMethod: 'cod', amount: o.total, paymentStatus: o.paymentStatus, ...(o.paymentStatus === 'paid' && { paidAt: at }) });
  };
  for (let d = 1; d <= 6; d++) await mk(0, [[0, 1], [6, 2 + (d % 3)]], 'delivered', d, { riderId: riders[1]._id, riderAccepted: true });
  await mk(0, [[2, 2], [7, 1]], 'delivered', 0, { riderId: riders[1]._id, riderAccepted: true });
  await mk(1, [[0, 2], [4, 1]], 'delivered', 2, { riderId: riders[2]._id, riderAccepted: true });
  await mk(0, [[4, 1], [6, 2]], 'pending', 0);
  await mk(0, [[1, 1]], 'preparing', 0);
  await mk(2, [[0, 1]], 'cancelled', 3);
  return { customer, riders, restaurants: restaurants.map((x) => x.r) };
}

// `npm run seed` - seeds the database at MONGODB_URI
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await import('./config/env.js');
  const { connectDB, disconnectDB } = await import('./config/db.js');
  // Without MONGODB_URI this resets the built-in local database (stop the server first).
  console.log(`Seeding ${await connectDB(undefined, { persist: true })} ...`);
  await seedDatabase();
  console.log(`Seed complete. Demo password for all accounts: ${DEMO_PASSWORD}`);
  await disconnectDB();
}
