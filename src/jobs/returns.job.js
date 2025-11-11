// src/jobs/returns.job.js
const cron = require('node-cron');
const InvestmentService = require('../services/investment.service');

// Run daily at midnight
cron.schedule('0 0 * * *', async () => {
  console.log(`[CRON] Updating returns and status... ${new Date().toISOString()}`);

  try {
    await InvestmentService.updateReturnsAndStatus();
    console.log('[CRON] Investment returns/status update completed ✅');
  } catch (err) {
    console.error('[CRON] Failed to update returns/status ❌', err);
  }
});
