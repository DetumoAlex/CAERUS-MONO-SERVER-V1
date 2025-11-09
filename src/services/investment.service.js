const Investment = require('../models/investment.model');

async function updateReturnsAndStatus() {
  const investments = await Investment.find({ status: 'active' });

  for (const inv of investments) {
    const today = new Date();

    // Calculate monthly return
    const monthlyReturn = (inv.amountInvested * inv.roiPercentage) / 100 / 12;

    // Push this month's return if not already added
    const alreadyAdded = inv.monthlyReturns.some(r => 
      r.month.getMonth() === today.getMonth() &&
      r.month.getFullYear() === today.getFullYear()
    );

    if (!alreadyAdded) {
      inv.monthlyReturns.push({
        month: today,
        amount: monthlyReturn
      });
    }

    // Update yearly returns
    inv.yearlyReturns = inv.monthlyReturns.reduce((sum, r) => sum + r.amount, 0);

    // Update expected yearly return if not set
    if (!inv.expectedYearlyReturn) {
      inv.expectedYearlyReturn = (inv.amountInvested * inv.roiPercentage) / 100;
    }

    // Check if investment has ended
    if (new Date(inv.endDate) <= today) {
      inv.status = 'completed';
    }

    await inv.save();
  }
}

/**
 * @param {Object} payload
 * @returns {Object} updated investment
 */
async function updateInvestmentPayment(payload) {
  const {
    reference,
    paymentRef,
    investmentId,
    userId,
    amount,
    certificateUrl,
    paymentStatus = "confirmed",
  } = payload;

  const investment = await Investment.findById(investmentId);
  if (!investment) {
    throw new Error(`Investment not found: ${investmentId}`);
  }

  if (investment.paymentStatus === "confirmed") {
    console.log(`⚠️ Investment ${investmentId} already confirmed, skipping...`);
    return investment;
  }

  investment.paymentStatus = paymentStatus;
  investment.paymentRef = reference || paymentRef || investment.paymentRef;
  investment.paymentConfirmedAt = new Date();
  investment.activatedAt = new Date();
  if (certificateUrl) {
    investment.certificateUrl = certificateUrl;
  }

  await investment.save();

  console.log(`✅ Investment ${investmentId} updated successfully`);
  return investment;
}



module.exports = {
  updateReturnsAndStatus, updateInvestmentPayment
};
