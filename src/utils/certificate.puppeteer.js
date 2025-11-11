// transaction-service/helpers/certificate.puppeteer.js
const puppeteer = require('puppeteer');
const ejs = require('ejs');
const path = require('path');
const fs = require('fs');

async function generateWithPuppeteer(user, investment, property) {
  const templatePath = path.join(__dirname, '../emails/templates/certificate.ejs');
  const html = await ejs.renderFile(templatePath, { user, investment, property });

  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });

  const certificateDir = path.join(__dirname, '../certificates');
  if (!fs.existsSync(certificateDir)) fs.mkdirSync(certificateDir);

  const certificatePath = path.join(certificateDir, `certificate-${investment._id}.pdf`);
  await page.pdf({ path: certificatePath, format: 'A4' });

  await browser.close();
  return certificatePath; //return path for email helper
}

module.exports = generateWithPuppeteer;
