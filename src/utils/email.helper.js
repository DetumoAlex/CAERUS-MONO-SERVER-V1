const fs = require('fs');
const path = require('path');
const ejs = require('ejs');
require('dotenv').config();
const nodemailer = require('nodemailer');

// Create Gmail transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Render and send an EJS email template.
 * 
 * @param {string} to - Recipient email
 * @param {Object} data - Data to inject into the EJS template
 * @param {string} templateName - Filename of the EJS template
 * @param {string} subject - Email subject line
 */
const sendEmailTemplate = async (to, data, templateName, subject) => {
  const templatePath = path.join(__dirname, '..', 'emails', templateName);
  console.log("Template path:", templatePath);
  const template = fs.readFileSync(templatePath, 'utf-8');
  const html = ejs.render(template, data); // render HTML with user data

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    html, // <-- rendered HTML body
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
};

// OTP email
const sendOtpEmail = async (to, fullName, otp, expiration) => {
  return await sendEmailTemplate(
    to,
    { fullName, otp, expiration },
    'otpEmail.ejs',
    'Your Caerus OTP'
  );
};

// Account verification success email
const sendSuccessEmail = async (to, fullName) => {
  return await sendEmailTemplate(
    to,
    { fullName },
    'welcomeEmail.ejs',
    'Your Caerus Account is Ready'
  );
};

// Resend OTP email
const sendResendOTPEmail = async (to, fullName, newOtp, expiration) => {
  return await sendEmailTemplate(
    to,
    { fullName, otp: newOtp, expiration },
    'resendOtp.ejs',
    'Your Caerus Resent OTP'
  );
};

const passwordResetEmail = async (to, fullName, otp, expiration) => {
  console.log({ fullName, otp, expiration });
  return await sendEmailTemplate(
    to,
    { fullName, otp, expiration },
    'passwordResetEmail.ejs',
    'Your Caerus Password Reset Link'
  );
};

const resetSuccessful = async (to, fullName) => {
  return await sendEmailTemplate(
    to,
    { fullName},
    'resetSuccessful.ejs',
    'Password reset successful'
  );
};

/**
 * Generate email HTML content using EJS template
 * @param {string} templateName - Name of the EJS template
 * @param {Object} templateData - Data to pass to template
 * @returns {Promise<string>} - Rendered HTML content
 */
const generateEmailHTML = async (templateName, templateData) => {
  try {
    const templatePath = path.join(__dirname, '../emails', `${templateName}.ejs`);
    const htmlContent = await ejs.renderFile(templatePath, templateData);
    return htmlContent;
  } catch (error) {
    console.error('❌ Error rendering email template:', error);
    // Fallback to inline HTML if template fails
    return generateFallbackHTML(templateData);
  }
};

/**
 * Fallback HTML generator if EJS template fails
 * @param {Object} data - Template data
 * @returns {string} - Fallback HTML content
 */
const generateFallbackHTML = (data) => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">🎉 Investment Activated!</h1>
      </div>
      
      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e9ecef;">
        <h2 style="color: #2c5282; margin-top: 0;">Congratulations ${data.userName}!</h2>
        
        <p style="font-size: 16px; line-height: 1.6; color: #495057;">
          Your investment has been successfully activated by our admin team. We're excited to have you on this journey!
        </p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #38a169; margin: 20px 0;">
          <h3 style="color: #2c5282; margin-top: 0;">Investment Details:</h3>
          <p><strong>Amount:</strong> $${data.investment.amount.toLocaleString()}</p>
          <p><strong>Plan:</strong> ${data.investment.plan || 'Standard Plan'}</p>
          <p><strong>Investment ID:</strong> ${data.investment._id}</p>
          <p><strong>Activation Date:</strong> ${new Date(data.investment.activatedAt).toLocaleDateString()}</p>
        </div>
        
        <p style="font-size: 16px; line-height: 1.6; color: #495057;">
          Please find your official investment certificate attached to this email. Keep this document safe for your records.
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.dashboardUrl || '#'}" style="background: #38a169; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
            View Dashboard
          </a>
        </div>
        
        <p style="font-size: 14px; color: #6c757d; border-top: 1px solid #dee2e6; padding-top: 20px; margin-top: 30px;">
          If you have any questions, please don't hesitate to contact our support team.
        </p>
      </div>
    </div>
  `;
};

/**
 * Send certificate email with attachment
 * @param {string} userEmail - Recipient email address
 * @param {string} userName - Recipient name
 * @param {Object} investmentData - Investment details
 * @param {string} certificatePath - Path to certificate PDF
 * @param {Object} options - Additional email options
 * @returns {Promise<Object>} - Email sending result
 */
const sendCertificateEmail = async (userEmail, userName, investmentData, certificatePath, options = {}) => {
  try {
    const transporter = createTransporter();
    
    // Prepare template data
    const templateData = {
      userName: userName || 'Valued Investor',
      userEmail: userEmail,
      investment: investmentData,
      dashboardUrl: options.dashboardUrl || process.env.DASHBOARD_URL || '#',
      companyName: options.companyName || 'Investment Platform',
      supportEmail: options.supportEmail || process.env.SUPPORT_EMAIL || process.env.EMAIL_USER
    };

    // Generate email HTML (using your EJS template or fallback)
    const htmlContent = await generateEmailHTML('certificate_email', templateData);

    const mailOptions = {
      from: `"${templateData.companyName}" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: options.subject || 'Investment Activation Certificate',
      html: htmlContent,
      attachments: [
        {
          filename: 'Investment_Certificate.pdf',
          path: certificatePath,
          contentType: 'application/pdf'
        }
      ]
    };

    console.log('🔄 Sending certificate email...');
    const result = await transporter.sendMail(mailOptions);
    
    console.log('✅ Certificate email sent successfully:', result.messageId);
    return {
      success: true,
      messageId: result.messageId,
      message: 'Certificate email sent successfully'
    };

  } catch (error) {
    console.error('❌ Error sending certificate email:', error);
    return {
      success: false,
      error: error.message,
      message: 'Failed to send certificate email'
    };
  }
};

/**
 * Send simple notification email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} templateName - EJS template name
 * @param {Object} templateData - Data for template
 * @returns {Promise<Object>} - Email sending result
 */
const sendNotificationEmail = async (to, subject, templateName, templateData) => {
  try {
    const transporter = createTransporter();
    const htmlContent = await generateEmailHTML(templateName, templateData);

    const mailOptions = {
      from: `"${templateData.companyName || 'Investment Platform'}" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: htmlContent
    };

    const result = await transporter.sendMail(mailOptions);
    
    console.log('✅ Notification email sent:', result.messageId);
    return {
      success: true,
      messageId: result.messageId
    };

  } catch (error) {
    console.error('❌ Error sending notification email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Verify email configuration
 * @returns {Promise<boolean>} - Configuration validity
 */
const verifyEmailConfig = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('✅ Email configuration verified');
    return true;
  } catch (error) {
    console.error('❌ Email configuration error:', error);
    return false;
  }
};

/**
 * Send investment payment confirmation email
 * @param {Object} user - user details { email, firstName, lastName }
 * @param {Object} investment - investment details
 */
const sendPaymentConfirmation = async (user, investment) => {
  try {
    console.log("📧 Email helper received:", { 
      user: { 
        email: user?.email, 
        firstName: user?.firstName, 
        lastName: user?.lastName 
      },
      investment: investment 
    });

    // Validate required parameters
    if (!user || !user.email) {
      throw new Error("User email is required");
    }

    if (!investment) {
      throw new Error("Investment data is required");
    }

    // Set defaults for missing data
    const emailUser = {
      email: user.email,
      firstName: user.firstName || "Valued Investor",
      lastName: user.lastName || "",
    };

    const emailInvestment = {
      investmentPropertyId: investment.investmentPropertyId || "Investment Property",
      amountInvested: investment.amountInvested || 0,
      category: investment.category || "N/A",
      reference: investment.reference || "N/A",
      transactionId: investment.transactionId || "N/A",
      unitsBought: investment.unitsBought || 1,
      paymentDate: investment.paymentDate || new Date(),
    };

    // 2️⃣ Load EJS template
    const templatePath = path.join(
      __dirname,
      "../emails/payment-confirmation.ejs"
    );

    // Check if template file exists
    if (!fs.existsSync(templatePath)) {
      console.error("❌ Email template not found at:", templatePath);
      throw new Error(`Email template not found: ${templatePath}`);
    }

    const template = fs.readFileSync(templatePath, "utf-8");

    // 3️⃣ Render template with user + investment data
    const html = ejs.render(template, {
      userName: emailUser.firstName,
      userEmail: emailUser.email,
      user: emailUser,
      investment: {
        ...emailInvestment,
        // Map the correct field names for your template
        _id: emailInvestment.investmentPropertyId,
        propertyName: emailInvestment.investmentPropertyId,
        unitsBought: emailInvestment.unitsBought || 1, // Add units calculation
        createdAt: new Date(), // Current date for payment confirmation
      },
      // Additional template variables for the Coerus template
      properties: [
        {
          name: emailInvestment.investmentPropertyId,
          units: emailInvestment.unitsBought || 1,
          amount: emailInvestment.amountInvested
        }
      ],
      dashboardUrl: process.env.DASHBOARD_URL || "https://app.coerus.com/dashboard"
    });

    // 4️⃣ Send email
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: emailUser.email,
      subject: "Investment Property Successfully Purchased - Congratulations! 🎉",
      html,
    };

    console.log("📧 Sending email to:", emailUser.email);
    const result = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent successfully:", result.messageId);
    
    return result;
  } catch (err) {
    console.error("❌ Email sending failed:", err.message);
    console.error("❌ Email stack trace:", err.stack);
    throw err;
  }
};

/**
 * Alternative function that accepts userId and fetches user data
 * This is for your investment service if you prefer to pass userId
 */
const sendPaymentConfirmationByUserId = async (userId, investment) => {
  try {
    const axios = require("axios");
    
    // Fetch user from auth-service
    const response = await axios.get(
      `${process.env.AUTH_SERVICE_URL}/users/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.SERVICE_JWT}`,
        },
      }
    );
    
    const user = response.data;
    
    // Use the main function
    return await exports.sendPaymentConfirmation(user, investment);
  } catch (err) {
    console.error("❌ Failed to fetch user and send email:", err.message);
    throw err;
  }
};

/**
 * Notify Caerus team about new contact submission
 */
const notifyCaerus = async ({ name, email, phone, subject, message }) => {
  try {
    // const transporter = createTransporter();

    const mailOptions = {
      from: `"Cearus Contact Form" <${process.env.EMAIL_USER}>`,
      to: process.env.ADMIN_EMAIL || 'admin@cearus.com',
      subject: `New Contact Form Submission: ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2c3e50;">New Contact Form Submission</h2>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
            <p><strong>Phone:</strong> ${phone}</p>
            <p><strong>Subject:</strong> ${subject}</p>
          </div>
          
          <div style="background-color: #fff; padding: 20px; border-left: 4px solid #3498db;">
            <h3 style="margin-top: 0;">Message:</h3>
            <p style="line-height: 1.6;">${message}</p>
          </div>
          
          <div style="margin-top: 30px; padding: 20px; background-color: #ecf0f1; border-radius: 5px;">
            <p style="margin: 0; font-size: 14px; color: #7f8c8d;">
              This message was sent via the Cearus contact form.
              Please respond to the customer within 24 hours.
            </p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Admin notification sent for contact from: ${email}`);
  } catch (error) {
    console.error('❌ Error sending admin notification:', error);
    throw error;
  }
};

/**
 * Send acknowledgment email to user
 */
const acknowledgeUser = async ({ name, email }) => {
  try {
    // const transporter = createTransporter();

    const mailOptions = {
      from: `"Cearus Real Estate" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'We received your message - Cearus Real Estate',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
            <h1 style="color: white; margin: 0;">Cearus Real Estate</h1>
          </div>
          
          <div style="padding: 40px; background-color: #ffffff;">
            <h2 style="color: #2c3e50;">Thank You for Contacting Us!</h2>
            
            <p>Hi ${name},</p>
            
            <p style="line-height: 1.6;">
              Thank you for reaching out to Cearus Real Estate. We've received your message 
              and one of our team members will get back to you shortly.
            </p>
            
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0; font-weight: bold; color: #3498db;">
                ⏱️ Expected Response Time: Within 24 hours
              </p>
            </div>
            
            <p style="line-height: 1.6;">
              In the meantime, feel free to explore our website to learn more about our properties 
              and services.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.WEBSITE_URL || 'https://cearus.com'}" 
                 style="background-color: #3498db; color: white; padding: 12px 30px; 
                        text-decoration: none; border-radius: 5px; display: inline-block;">
                Visit Our Website
              </a>
            </div>
            
            <p style="color: #7f8c8d; font-size: 14px; margin-top: 30px;">
              If you have any urgent inquiries, please call us at 
              <strong>${process.env.CONTACT_PHONE || '+234-XXX-XXX-XXXX'}</strong>
            </p>
          </div>
          
          <div style="background-color: #2c3e50; color: white; padding: 20px; text-align: center;">
            <p style="margin: 0; font-size: 14px;">
              © ${new Date().getFullYear()} Cearus Real Estate. All rights reserved.
            </p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Acknowledgment email sent to: ${email}`);
  } catch (error) {
    console.error('❌ Error sending acknowledgment email:', error);
    throw error;
  }
};

/**
 * Send reply email to contact submission
 */
const sendReplyEmail = async ({ name,email, replyMessage }) => {
  try {
    // const transporter = createTransporter();

    const mailOptions = {
      from: `"Cearus Real Estate" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Response to Your Inquiry - Cearus Real Estate',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; text-align: center;">
            <h1 style="color: white; margin: 0;">Cearus Real Estate</h1>
          </div>
          
          <div style="padding: 40px; background-color: #ffffff;">
            <h2 style="color: #2c3e50;">Response to Your Inquiry</h2>
            
            <p>Hi ${name},</p>
            
            <p style="line-height: 1.6;">
              Thank you for your patience. Here's our response to your inquiry:
            </p>
            
            <div style="background-color: #f8f9fa; padding: 20px; border-left: 4px solid #3498db; margin: 20px 0;">
              <p style="line-height: 1.8; white-space: pre-wrap;">${replyMessage}</p>
            </div>
            
            <p style="line-height: 1.6;">
              If you have any additional questions, please don't hesitate to reach out.
            </p>
            
            <div style="background-color: #e8f4f8; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0; font-size: 14px;">
                📞 <strong>Phone:</strong> ${process.env.CONTACT_PHONE || '+234-XXX-XXX-XXXX'}<br>
                📧 <strong>Email:</strong> ${process.env.ADMIN_EMAIL || 'support@cearus.com'}
              </p>
            </div>
          </div>
          
          <div style="background-color: #2c3e50; color: white; padding: 20px; text-align: center;">
            <p style="margin: 0; font-size: 14px;">
              © ${new Date().getFullYear()} Cearus Real Estate. All rights reserved.
            </p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Reply email sent to: ${email}`);
  } catch (error) {
    console.error('❌ Error sending reply email:', error);
    throw error;
  }
};

module.exports = {
  sendOtpEmail,
  sendSuccessEmail,
  sendResendOTPEmail,
  passwordResetEmail,
  resetSuccessful,
  sendCertificateEmail,
  sendNotificationEmail,
  generateEmailHTML,
  verifyEmailConfig,
  sendPaymentConfirmation,
  sendPaymentConfirmationByUserId,
  notifyCaerus,
  acknowledgeUser,
  sendReplyEmail
};
