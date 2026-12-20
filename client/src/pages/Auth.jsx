import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Field } from '../components/ui.jsx';
import { Logo } from '../components/Navbar.jsx';

const SIDE = 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1000&q=70';
const Shell = ({ title, sub, children }) => (
  <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
    <div className="flex items-center justify-center p-6"><div className="w-full max-w-md"><Logo /><h1 className="mt-8 text-3xl font-extrabold">{title}</h1><p className="mt-1 text-stone-500">{sub}</p><div className="mt-8">{children}</div></div></div>
    <div className="hidden bg-cover bg-center lg:block" style={{ backgroundImage: `url(${SIDE})` }} />
  </div>
);
const Password = ({ value, onChange, autoComplete }) => {
  const [show, setShow] = useState(false);
  return <div className="relative"><input className="input pr-10" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} />
    <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400" aria-label="Toggle password">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>;
};

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const u = await login(f.email, f.password); toast(`Welcome back, ${u.name.split(' ')[0]}!`); nav(loc.state?.from || HOME_BY_ROLE[u.role], { replace: true }); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  const demo = (email) => setF({ email, password: 'Demo@1234' });
  return (
    <Shell title="Welcome back" sub="Sign in to order, manage your restaurant or deliver.">
      <form onSubmit={submit} className="space-y-4">
        {err && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <Field label="Email"><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Password"><Password value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></Field>
        <Button className="w-full" loading={busy}>Sign in</Button>
      </form>
      <div className="mt-6 rounded-xl bg-stone-100 p-4 text-sm"><p className="mb-2 font-semibold">Demo accounts (password Demo@1234)</p>
        <div className="flex flex-wrap gap-2">{[['Customer', 'customer@demo.com'], ['Restaurant', 'restaurant@demo.com'], ['Rider', 'rider@demo.com']].map(([l, e]) => <button key={e} type="button" onClick={() => demo(e)} className="rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-stone-200 hover:ring-brand-500">{l}</button>)}</div></div>
      <p className="mt-6 text-center text-sm text-stone-500">New to Zaika? <Link to="/register" className="font-semibold text-brand-600">Create an account</Link></p>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', address: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const validate = () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    if (!/^\+?[0-9\s-]{10,15}$/.test(f.phone)) e.phone = 'Enter a valid phone, e.g. 0300-1234567';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) e.password = 'At least 8 characters with a letter and a number';
    if (f.confirm !== f.password) e.confirm = 'Passwords do not match';
    if (f.address.trim().length < 5) e.address = 'Enter your delivery address';
    setErrors(e); return !Object.keys(e).length;
  };
  const submit = async (e) => {
    e.preventDefault(); if (!validate()) return; setBusy(true);
    try { const { confirm, ...data } = f; await register(data); toast('Account created - welcome to Zaika!'); nav('/'); }
    catch (e2) { setErrors({ form: e2.message }); } finally { setBusy(false); }
  };
  return (
    <Shell title="Create your account" sub="Order from the best restaurants in your city.">
      <form onSubmit={submit} className="space-y-3.5" noValidate>
        {errors.form && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errors.form}</p>}
        <Field label="Full name" error={errors.name}><input className="input" value={f.name} onChange={set('name')} /></Field>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Email" error={errors.email}><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="Phone" error={errors.phone}><input className="input" value={f.phone} onChange={set('phone')} placeholder="0300-1234567" /></Field>
          <Field label="Password" error={errors.password}><Password value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
          <Field label="Confirm password" error={errors.confirm}><Password value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
        </div>
        <Field label="Delivery address" error={errors.address}><input className="input" value={f.address} onChange={set('address')} /></Field>
        <Button className="w-full" loading={busy}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-500">Already have an account? <Link to="/login" className="font-semibold text-brand-600">Sign in</Link></p>
    </Shell>
  );
}
