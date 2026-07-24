const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const sanitizeMiddleware = require('./middleware/sanitizeMiddleware');

// Load env vars
dotenv.config();

// Connect to Database
connectDB();

// Route imports
const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const productRoutes = require('./routes/productRoutes');
const stockUnitRoutes = require('./routes/stockUnitRoutes');
const saleRoutes = require('./routes/saleRoutes');
const installmentRoutes = require('./routes/installmentRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const auditRoutes = require('./routes/auditRoutes');

const app = express();

// 1. Basic Middleware
app.use(cors({
  origin: 'http://localhost:5173', 
  credentials: true // Required for cookies
}));
app.use(express.json());
app.use(cookieParser()); // Parse cookies
app.use(helmet());
app.use(morgan('dev'));

// 2. Security Middleware
app.use(sanitizeMiddleware);
app.use(hpp());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { message: 'Too many requests from this IP, please try again in 15 minutes.' }
});
app.use('/api/', limiter);

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/stockunits', stockUnitRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/installments', installmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/audit-logs', auditRoutes);

// Base route for testing
app.get('/', (req, res) => {
  res.send('API is running...');
});

// Error Handler Middleware (must be last)
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// Register Cron Jobs
const scheduleOverdueCheck = require('./jobs/markOverdue');
scheduleOverdueCheck();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});