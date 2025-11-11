// transaction-service/helpers/certificate.pdfKit.js
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

async function generateWithPdfKit(user, investment, property) {
  const doc = new PDFDocument();

  const certificateDir = path.join(__dirname, '../certificates');
  if (!fs.existsSync(certificateDir)) fs.mkdirSync(certificateDir);

  const certificatePath = path.join(certificateDir, `${investment._id}.pdf`);
  const writeStream = fs.createWriteStream(certificatePath);
  doc.pipe(writeStream);

  // Title
  doc.fontSize(24).text('Investment Certificate', { align: 'center' });
  doc.moveDown();

  // Body
  doc.fontSize(16).text(`This certifies that ${user.firstName} ${user.lastName}`);
  doc.text(`has successfully invested in property ${property?.name || investment.investmentPropertyId || 'N/A'}`);
  doc.text(`Category: ${investment.category || 'N/A'}`);
  doc.text(`Units Bought: ${investment.unitsBought || 0}`);
  doc.text(`Amount: ₦${(investment.amountInvested || 0).toLocaleString()}`);
  doc.text(`Expected ROI: ₦${(investment.roi || 0).toLocaleString()}`);
  doc.text(`Date: ${new Date(investment.createdAt || Date.now()).toDateString()}`);

  doc.end();

  return new Promise((resolve, reject) => {
    writeStream.on('finish', () => {
      console.log(`📄 Certificate generated at: ${certificatePath}`);
      resolve(certificatePath);
    });
    writeStream.on('error', reject);
  });
}

module.exports = generateWithPdfKit;
