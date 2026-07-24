const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const User = require('./models/User');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
const StockUnit = require('./models/StockUnit');
const Sale = require('./models/Sale');
const InstallmentPlan = require('./models/InstallmentPlan');
const Payment = require('./models/Payment');
const generateSchedule = require('./utils/generateSchedule');

dotenv.config();
connectDB();

const seedData = async () => {
  try {
    console.log('🗑️  Clearing old data...');
    await Promise.all([
      User.deleteMany({}),
      Customer.deleteMany({}),
      Product.deleteMany({}),
      StockUnit.deleteMany({}),
      Sale.deleteMany({}),
      InstallmentPlan.deleteMany({}),
      Payment.deleteMany({})
    ]);

    console.log('👤 Creating Admin User...');
    const admin = await User.create({
      name: 'Shop Owner',
      email: 'admin@shop.com',
      passwordHash: 'password123',
      role: 'admin'
    });

    console.log('👥 Creating Customers...');
    const customers = await Customer.insertMany([
      { name: 'Ali Raza', phone: '0300-1234567', cnic: '35202-1234567-1', address: 'Gulberg, Lahore' },
      { name: 'Bilal Khan', phone: '0301-9876543', cnic: '35202-9876543-2', address: 'DHA, Karachi' },
      { name: 'Usman Tariq', phone: '0302-5555555', cnic: '35202-5555555-3', address: 'F-8, Islamabad' },
      { name: 'Hamza Sheikh', phone: '0303-1112222', cnic: '35202-1112222-4', address: 'Saddar, Rawalpindi' },
      { name: 'Zain Malik', phone: '0304-4445555', cnic: '35202-4445555-5', address: 'Model Town, Lahore' },
      { name: 'Faisal Awan', phone: '0305-7778888', cnic: '35202-7778888-6', address: 'Bahria, Karachi' },
    ]);

    console.log('📱 Creating Products...');
    const products = await Product.insertMany([
      {
        name: 'Samsung Galaxy A54', brand: 'Samsung', category: 'Smartphone', condition: 'new',
        variants: [{ color: 'Black', storage: '128GB', price: 75000, costPrice: 65000 }],
        supplier: { name: 'Tech Distributors', quantity: 15, invoiceNumber: 'INV-001' }
      },
      {
        name: 'iPhone 13', brand: 'Apple', category: 'Smartphone', condition: 'new',
        variants: [{ color: 'Blue', storage: '256GB', price: 250000, costPrice: 220000 }],
        supplier: { name: 'Apple Reseller', quantity: 10, invoiceNumber: 'INV-002' }
      },
      {
        name: 'Infinix Hot 30', brand: 'Infinix', category: 'Smartphone', condition: 'new',
        variants: [{ color: 'White', storage: '64GB', price: 35000, costPrice: 28000 }],
        supplier: { name: 'Mobile World', quantity: 20, invoiceNumber: 'INV-003' }
      }
    ]);

    console.log('📦 Creating Stock Units (IMEIs)...');
    const stockUnitsData = [];
    products.forEach((product, pIndex) => {
      for (let i = 0; i < 10; i++) {
        stockUnitsData.push({
          productId: product._id,
          variantIndex: 0,
          imei: `1000000000${pIndex}${i}`,
          status: 'in-stock'
        });
      }
    });
    const stockUnits = await StockUnit.insertMany(stockUnitsData);

    // Helper function to create a sale
    const createSaleRecord = async (custIdx, prodIdx, saleType, date, dp, months, payMonths, customFirstDueDate = null) => {
      try {
        console.log(`Creating sale for ${customers[custIdx].name} (${saleType})...`);
        const customer = customers[custIdx];
        const product = products[prodIdx];
        const stockUnit = stockUnits.find(u => u.productId.equals(product._id) && u.status === 'in-stock');
        
        if (!stockUnit) {
          console.log('  -> Skipped (No stock available for this product)');
          return;
        }

        stockUnit.status = 'sold';
        await stockUnit.save();

        const unitPrice = product.variants[0].price;
        const totalAmount = unitPrice;

        const sale = await Sale.create({
          customerId: customer._id,
          userId: admin._id,
          saleType,
          totalAmount,
          items: [{ stockUnitId: stockUnit._id, unitPrice }],
          saleDate: date
        });

        if (saleType === 'installment') {
          const remainingAmount = totalAmount - dp;
          const schedule = generateSchedule(remainingAmount, months);
          
          const baseDate = new Date(date);
          let firstDueDate;
          if (customFirstDueDate) {
            firstDueDate = new Date(customFirstDueDate);
          } else {
            firstDueDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, baseDate.getDate());
          }

          schedule.forEach((entry, i) => {
            const dueDate = new Date(firstDueDate.getFullYear(), firstDueDate.getMonth() + i, firstDueDate.getDate());
            entry.dueDate = dueDate;
            entry.status = 'pending';
            entry.paidAmount = 0;
          });

          const plan = await InstallmentPlan.create({
            saleId: sale._id,
            downPayment: dp,
            totalAmount,
            remainingBalance: remainingAmount,
            durationMonths: months,
            monthlyAmount: schedule[0]?.amountDue || 0,
            finalDueDate: schedule[schedule.length - 1]?.dueDate,
            schedule
          });

          // Simulate payments
          let paidSoFar = dp;
          for (let i = 0; i < payMonths; i++) {
            if (i < schedule.length) {
              const amountToPay = schedule[i].amountDue;
              await Payment.create({
                planId: plan._id,
                amountPaid: amountToPay,
                method: 'cash',
                receivedBy: admin._id,
                paymentDate: schedule[i].dueDate
              });
              schedule[i].status = 'paid';
              schedule[i].paidAmount = amountToPay;
              paidSoFar += amountToPay;
            }
          }

          plan.schedule = schedule;
          plan.remainingBalance = totalAmount - paidSoFar;
          if (plan.remainingBalance <= 0) {
            plan.remainingBalance = 0;
            plan.status = 'completed';
          }
          await plan.save();
        }
        console.log('  -> Success!');
      } catch (err) {
        console.error('  -> Error creating sale:', err.message);
      }
    };

    console.log('💰 Generating Sales History...');

    // 1. 6 Months Ago - Fully Paid Installment (Completed - Green)
    await createSaleRecord(0, 1, 'installment', new Date(new Date().setMonth(new Date().getMonth() - 6)), 50000, 6, 6);
    
    // 2. 5 Months Ago - Fully Paid Cash Sale (Green)
    await createSaleRecord(1, 2, 'cash', new Date(new Date().setMonth(new Date().getMonth() - 5)), 0, 0, 0);

    // 3. 4 Months Ago - Installment, up to date (Normal - White)
    await createSaleRecord(2, 0, 'installment', new Date(new Date().setMonth(new Date().getMonth() - 4)), 10000, 6, 4);

    // 4. 3 Months Ago - Cash Sale (Green)
    await createSaleRecord(3, 1, 'cash', new Date(new Date().setMonth(new Date().getMonth() - 3)), 0, 0, 0);

    // 5. OVERDUE Client 1 (Sale 2 months ago, 0 months paid. Month 1 was due 1 month ago -> RED)
    await createSaleRecord(4, 0, 'installment', new Date(new Date().setMonth(new Date().getMonth() - 2)), 5000, 3, 0);

    // 6. OVERDUE Client 2 (Sale 3 months ago, 0 months paid. Month 1 was due 2 months ago -> RED, Higher Priority)
    await createSaleRecord(5, 1, 'installment', new Date(new Date().setMonth(new Date().getMonth() - 3)), 10000, 3, 0);

    // 7. 1 Month Ago - Cash Sale (Green)
    await createSaleRecord(0, 2, 'cash', new Date(new Date().setMonth(new Date().getMonth() - 1)), 0, 0, 0);

    // 8. 15 Days Ago - Installment, up to date (Normal - White)
    await createSaleRecord(1, 1, 'installment', new Date(new Date().setDate(new Date().getDate() - 15)), 100000, 3, 0);

    // 9. 5 Days Ago - Installment, up to date (Normal - White)
    await createSaleRecord(2, 0, 'installment', new Date(new Date().setDate(new Date().getDate() - 5)), 5000, 3, 0);

    // 10. Yesterday - Installment, up to date (Normal - White)
    await createSaleRecord(3, 2, 'installment', new Date(new Date().setDate(new Date().getDate() - 1)), 5000, 3, 0);

    // 11. Today - Cash Sale (Green)
    await createSaleRecord(4, 1, 'cash', new Date(), 0, 0, 0);

    // 12. UPCOMING Client 1 (Today, Due in 1 Day -> YELLOW)
    const upcoming1Date = new Date(new Date().setDate(new Date().getDate() + 1));
    await createSaleRecord(5, 0, 'installment', new Date(), 5000, 3, 0, upcoming1Date);

    // 13. UPCOMING Client 2 (Today, Due in 3 Days -> YELLOW)
    const upcoming3Date = new Date(new Date().setDate(new Date().getDate() + 3));
    await createSaleRecord(0, 2, 'installment', new Date(), 5000, 3, 0, upcoming3Date);

    console.log('✅ Data Seeded Successfully!');
    console.log('➡️  Login with: admin@shop.com / password123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
};

seedData();