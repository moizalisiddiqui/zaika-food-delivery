import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Protected from './components/Protected.jsx';
import Home from './pages/Home.jsx';
import RestaurantPage from './pages/RestaurantPage.jsx';
import Checkout from './pages/Checkout.jsx';
import Payment from './pages/Payment.jsx';
import Tracking from './pages/Tracking.jsx';
import Profile from './pages/Profile.jsx';
import { Login, Register } from './pages/Auth.jsx';
import RestaurantDashboard from './pages/restaurant/Dashboard.jsx';
import RiderDashboard from './pages/rider/Dashboard.jsx';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/restaurants/:id" element={<RestaurantPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/checkout" element={<Protected role="customer"><Checkout /></Protected>} />
          <Route path="/orders/:id/pay" element={<Protected role="customer"><Payment /></Protected>} />
          <Route path="/orders/:id" element={<Protected><Tracking /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/restaurant/*" element={<Protected role="restaurant"><RestaurantDashboard /></Protected>} />
          <Route path="/rider" element={<Protected role="rider"><RiderDashboard /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-stone-200 bg-white py-8 text-center text-sm text-stone-500">
        <p className="font-semibold text-ink">Zaika</p>
        <p>Food Delivery Management & Real-Time Order Tracking - university prototype. Payments are simulated.</p>
      </footer>
    </div>
  );
}
