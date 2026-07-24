const generateSchedule = (remainingAmount, durationMonths) => {
  const schedule = [];
  
  // Force parameters to be safe numbers
  const months = parseInt(durationMonths, 10) || 1;
  const safeRemaining = Math.max(0, Number(remainingAmount) || 0);
  
  const monthlyAmount = parseFloat((safeRemaining / months).toFixed(2));
  
  // Fix floating point rounding issues so the total matches exactly
  const totalScheduled = parseFloat((monthlyAmount * months).toFixed(2));
  const roundingError = parseFloat((safeRemaining - totalScheduled).toFixed(2));

  const today = new Date();

  for (let i = 1; i <= months; i++) {
    // Set due date to the same day next month
    const dueDate = new Date(today.getFullYear(), today.getMonth() + i, today.getDate());
    
    // Add the rounding error to the very last month to ensure the math is perfect
    const amountForThisMonth = i === months ? monthlyAmount + roundingError : monthlyAmount;

    schedule.push({
      dueDate,
      amountDue: amountForThisMonth,
      status: 'pending',
    });
  }

  return schedule;
};

module.exports = generateSchedule;