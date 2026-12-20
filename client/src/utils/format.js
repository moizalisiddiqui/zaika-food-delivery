export const pkr = (n) => `Rs. ${Math.round(n || 0).toLocaleString('en-PK')}`;
export const dateTime = (d) => new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
export const time = (d) => new Date(d).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' });
export const STATUS = {
  pending: ['Order Placed', 'bg-amber-100 text-amber-800'], confirmed: ['Confirmed', 'bg-sky-100 text-sky-800'],
  preparing: ['Preparing', 'bg-indigo-100 text-indigo-800'], ready_for_pickup: ['Ready for Pickup', 'bg-violet-100 text-violet-800'],
  rider_assigned: ['Rider Assigned', 'bg-cyan-100 text-cyan-800'], picked_up: ['Picked Up', 'bg-teal-100 text-teal-800'],
  on_the_way: ['On the Way', 'bg-blue-100 text-blue-800'], delivered: ['Delivered', 'bg-emerald-100 text-emerald-800'],
  rejected: ['Rejected', 'bg-red-100 text-red-700'], cancelled: ['Cancelled', 'bg-stone-200 text-stone-700'],
  paid: ['Paid', 'bg-emerald-100 text-emerald-800'], failed: ['Payment Failed', 'bg-red-100 text-red-700'], refunded: ['Refunded', 'bg-stone-200 text-stone-700'],
};
export const PAY_LABEL = { pending: 'Unpaid', paid: 'Paid', failed: 'Failed', cancelled: 'Cancelled', refunded: 'Refunded' };
export const TIMELINE = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'picked_up', 'on_the_way', 'delivered'];
