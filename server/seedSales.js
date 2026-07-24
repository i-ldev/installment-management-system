const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const Sale = require('./models/Sale');
const User = require('./models/User');
const Customer = require('./models/Customer');

dotenv.config();
connectDB();

const runSeed = async () => {
  try {
    const user = await User.findOne();
    const customer = await Customer.findOne();

    if (!user || !customer) {
      console.log('Please create at least 1 User and 1 Customer first!');
      process.exit(1);
    }

    const salesData = [];
    const today = new Date();

    // Generate 5 sales per month for the last 6 months
    for (let i = 0; i < 6; i++) {
      const salesCount = Math.floor(Math.random() * 4) + 2; // 2 to 5 sales
      for (let j = 0; j < salesCount; j++) {
        const saleDate = new Date(today.getFullYear(), today.getMonth() - i, Math.floor(Math.random() * 28) + 1);
        const totalAmount = Math.floor(Math.random() * 1500) + 500; // $500 - $2000
        
        salesData.push({
          customerId: customer._id,
          userId: user._id,
          saleType: 'cash',
          totalAmount,
          saleDate,
          items: [], // Empty items just for chart testing
        });
      }
    }

    await Sale.insertMany(salesData);
    console.log(`Successfully inserted ${salesData.length} fake sales across 6 months!`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

runSeed();