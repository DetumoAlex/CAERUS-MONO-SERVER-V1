// transaction-service/helpers/certificate.helper.js
// const generateWithPuppeteer = require('./certificate.puppeteer');
const generateWithPdfKit = require('./certificate.pdfKit');

async function generatePdfCertificate(user, investment, property) {
  try {
    return await generateWithPdfKit(user, investment, property);
  } catch (err) {
    console.error("⚠️ PDFKit failed:", err.message);
    throw err;
  }
}

module.exports = generatePdfCertificate;
