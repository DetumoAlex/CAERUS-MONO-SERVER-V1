// utils/certificateGenerator.js
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generate PDF certificate for investment activation
 * @param {Object} investmentData - Investment details
 * @param {Object} userData - User details
 * @returns {Promise<Object>} - Certificate file details
 */
const generateCertificate = async (investmentData, userData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margin: 50
      });

      const fileName = `certificate_${investmentData._id}_${Date.now()}.pdf`;
      const filePath = path.join(__dirname, '../temp', fileName);

      // Ensure temp directory exists
      const tempDir = path.dirname(filePath);
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Certificate design
      // Background border
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
         .lineWidth(3)
         .stroke('#2c5282');

      doc.rect(40, 40, doc.page.width - 80, doc.page.height - 80)
         .lineWidth(1)
         .stroke('#4a5568');

      // Header
      doc.font('Helvetica-Bold')
         .fontSize(36)
         .fillColor('#2c5282')
         .text('INVESTMENT CERTIFICATE', 0, 100, { align: 'center' });

      // Decorative line
      doc.moveTo(200, 160)
         .lineTo(doc.page.width - 200, 160)
         .lineWidth(2)
         .stroke('#cbd5e0');

      // Certificate body
      doc.font('Helvetica')
         .fontSize(18)
         .fillColor('#2d3748')
         .text('This is to certify that', 0, 200, { align: 'center' });

      doc.font('Helvetica-Bold')
         .fontSize(28)
         .fillColor('#2c5282')
         .text(userData.name || userData.email, 0, 240, { align: 'center' });

      doc.font('Helvetica')
         .fontSize(18)
         .fillColor('#2d3748')
         .text('has successfully activated an investment of', 0, 290, { align: 'center' });

      doc.font('Helvetica-Bold')
         .fontSize(32)
         .fillColor('#38a169')
         .text(`$${investmentData.amount.toLocaleString()}`, 0, 330, { align: 'center' });

      doc.font('Helvetica')
         .fontSize(16)
         .fillColor('#2d3748')
         .text(`Investment ID: ${investmentData._id}`, 0, 380, { align: 'center' })
         .text(`Investment Plan: ${investmentData.plan || 'Standard Plan'}`, 0, 405, { align: 'center' })
         .text(`Activated on: ${new Date(investmentData.activatedAt).toLocaleDateString()}`, 0, 430, { align: 'center' });

      // Signature section
      doc.font('Helvetica-Bold')
         .fontSize(14)
         .fillColor('#2d3748')
         .text('Authorized Signature', 150, 500)
         .text('Company Seal', doc.page.width - 250, 500);

      // Signature lines
      doc.moveTo(150, 520)
         .lineTo(300, 520)
         .lineWidth(1)
         .stroke('#718096');

      doc.moveTo(doc.page.width - 250, 520)
         .lineTo(doc.page.width - 100, 520)
         .lineWidth(1)
         .stroke('#718096');

      // Footer
      doc.font('Helvetica')
         .fontSize(12)
         .fillColor('#718096')
         .text('This certificate is digitally generated and valid.', 0, doc.page.height - 80, { align: 'center' })
         .text(`Generated on: ${new Date().toLocaleString()}`, 0, doc.page.height - 60, { align: 'center' });

      doc.end();

      stream.on('finish', () => {
        console.log(`✅ Certificate generated: ${fileName}`);
        resolve({ filePath, fileName });
      });

      stream.on('error', (error) => {
        console.error('Error generating certificate:', error);
        reject(error);
      });

    } catch (error) {
      console.error('Error creating PDF document:', error);
      reject(error);
    }
  });
};

/**
 * Clean up temporary certificate file
 * @param {string} filePath - Path to the temporary file
 */
const cleanupTempFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('✅ Temporary certificate file cleaned up');
    }
  } catch (error) {
    console.error('❌ Error cleaning up temp file:', error);
  }
};

/**
 * Generate certificate and return file details
 * @param {Object} investmentData - Investment details
 * @param {Object} userData - User details
 * @returns {Promise<Object>} - Certificate generation result
 */
const createInvestmentCertificate = async (investmentData, userData) => {
  try {
    console.log('🔄 Generating investment certificate...');
    const certificateResult = await generateCertificate(investmentData, userData);
    
    return {
      success: true,
      filePath: certificateResult.filePath,
      fileName: certificateResult.fileName,
      message: 'Certificate generated successfully'
    };
  } catch (error) {
    console.error('❌ Error creating certificate:', error);
    return {
      success: false,
      error: error.message,
      message: 'Failed to generate certificate'
    };
  }
};

module.exports = {
  generateCertificate,
  cleanupTempFile,
  createInvestmentCertificate
};