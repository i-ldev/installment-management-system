const cron = require('node-cron');
const InstallmentPlan = require('../models/InstallmentPlan');
const Notification = require('../models/Notification');

// Run every day at 1:00 AM
// Cron format: Minute(0) Hour(1) DayOfMonth(*) Month(*) DayOfWeek(*)
const scheduleOverdueCheck = () => {
  cron.schedule('0 1 * * *', async () => {
    console.log('Running daily overdue check...');
    
    const today = new Date();

    try {
      // 1. Find plans where a schedule entry is pending and dueDate is in the past
      const overduePlans = await InstallmentPlan.find({
        status: 'active',
        'schedule.status': 'pending',
        'schedule.dueDate': { $lt: today }
      }).populate({
        path: 'saleId',
        select: 'customerId' // We need the customer ID to send a notification
      });

      let updatedCount = 0;

      for (const plan of overduePlans) {
        let isModified = false;
        
        // 2. Loop through schedule and mark overdue
        plan.schedule.forEach((entry) => {
          if (entry.status === 'pending' && entry.dueDate < today) {
            entry.status = 'overdue';
            isModified = true;
          }
        });

        if (isModified) {
          await plan.save();
          updatedCount++;

          // 3. Create a notification for the staff
          if (plan.saleId && plan.saleId.customerId) {
            await Notification.create({
              customerId: plan.saleId.customerId,
              type: 'overdue',
              message: `Customer has an overdue installment payment.`,
            });
          }
        }
      }

      console.log(`Overdue check complete. ${updatedCount} plans updated.`);
    } catch (error) {
      console.error('Error running overdue check:', error);
    }
  });
  console.log('Overdue cron job scheduled.');
};

module.exports = scheduleOverdueCheck;