import dotenv from "dotenv";
dotenv.config();

import express from 'express';
import session from 'express-session';
import cors from 'cors';
import { ObjectId } from 'mongodb'; // for future use if needed

const app = express();
const PORT = process.env.PORT || 3001;

// CORS middleware
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

// Session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || "fallbackSecret123",
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24*60*60*1000, // 1 day
    httpOnly: true,
    sameSite: "lax",
    secure: false
  }
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Dummy data storage (in-memory)
let users = [];

// SIGNUP
app.post('/signup', (req, res) => {
  const { name, email, password } = req.body;
  const id = Date.now().toString(); // simple unique id
  const user = { name, email, password, id, bookings: [] };
  users.push(user);
  req.session.user = user;
  res.status(200).json({ message: "User registered successfully", user: req.session.user });
});

// LOGIN
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  req.session.user = user;
  res.json({ message: "Logged in successfully", user: req.session.user });
});

// CURRENT USER
app.get('/current-user', (req, res) => {
  if (req.session.user) res.json({ user: req.session.user });
  else res.json({ user: { name: "Guest", guest: true } });
});

// LOGOUT
app.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: "Logout failed" });
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out successfully" });
  });
});

// PROFILE
app.get('/profile', (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  res.json({ user: req.session.user });
});

// BOOKING CREATE
app.post('/booking-create', (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  const { CIdate, COdate, GuestNum, RoomNum, RoomName } = req.body;
  req.session.user.bookings.push({ id: Date.now().toString(), CIdate, COdate, GuestNum, RoomNum, RoomName, createdAt: new Date() });
  res.json({ message: "Booking received successfully!", bookings: req.session.user.bookings });
});

// DELETE BOOKING
app.delete("/delete-booking/:id", (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  const { id } = req.params;
  req.session.user.bookings = req.session.user.bookings.filter(b => b.id !== id);
  res.json({ message: "Booking deleted successfully", bookings: req.session.user.bookings });
});

// GUEST LOGIN
app.post('/guest-login', (req, res) => {
  req.session.user = { guest: true, name: "Guest", bookings: [] };
  res.json({ user: req.session.user });
});

// Home route
app.get('/', (req, res) => {
  res.send('Backend server is running! Welcome to Hotel Booking System API.');
});

// Start server
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
