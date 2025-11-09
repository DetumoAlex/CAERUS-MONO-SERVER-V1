const Investment = require("../models/investment.model");
const { getPropertyById } = require("../services/property.service");
const { createInvestmentCertificate, cleanupTempFile} = require("../utils/certificateGenerator")
const {sendCertificateEmail} = require("../utils/email.helper");
const axios = require("axios");
const jwt = require("jsonwebtoken");

require("dotenv").config();
function generateServiceToken() {
  return jwt.sign(
    { service: "transaction-service" },
    process.env.SERVICE_SECRET,
    { expiresIn: "5m" }
  );
}

const token = generateServiceToken();
console.log("Service Token:", token);

exports.startInvestment = async (req, res) => {
  try {
    const userId = req.user.id; // from JWT
    const { propertyId, amount, category, email } = req.body;

    // 1️⃣ Validate inputs
    if (!propertyId || !amount || !category || !email) {
      return res.status(400).json({
        message: "propertyId, amount, category, and email are required",
      });
    }

    // 2️⃣ Fetch property from property-service
    const property = await getPropertyById(propertyId);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    // 3️⃣ Validate category
    if (!["gold", "platinum", "diamond"].includes(category)) {
      return res.status(400).json({ message: "Invalid investment category" });
    }

    // 4️⃣ Get price per unit
    const pricePerUnit = property.categoryDetails?.[category]?.pricePerUnit;
    if (!pricePerUnit) {
      return res.status(400).json({
        message: `Price per unit for category "${category}" not available`,
      });
    }

    // 5️⃣ Ensure amount is multiple of price per unit
    if (amount % pricePerUnit !== 0) {
      return res.status(400).json({
        message: `Amount must be a multiple of price per unit: ₦${pricePerUnit.toLocaleString()}`,
      });
    }

    // 6️⃣ Calculate investment details
    const unitsBought = Math.floor(amount / pricePerUnit);
    const amountInvested = unitsBought * pricePerUnit;
    const yearlyReturns = (amountInvested * property.profitability) / 100;
    const monthlyReturns = yearlyReturns / 12;

    // 7️⃣ Create pending investment
    const newInvestment = new Investment({
      userId,
      investmentPropertyId: property._id,
      amountInvested,
      category,
      pricePerUnit,
      unitsBought,
      yearlyReturns,
      monthlyReturns,
      expectedYearlyReturn: yearlyReturns,
      status: "pending",
      paymentStatus: "pending",
      startDate: new Date(),
    });
    await newInvestment.save();

    // 8️⃣ Initialize Paystack transaction
    const paystackRes = await axios.post(
      `${process.env.PAYSTACK_BASE_URL}/transaction/initialize`,
      {
        email,
        amount: amountInvested * 100, // kobo
        metadata: {
          investmentId: newInvestment._id.toString(),
          userId,
          category
        },
        callback_url: `${process.env.FRONTEND_BASE_URL}/payment-success`
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const { authorization_url, reference } = paystackRes.data.data;

    // 9️⃣ Save Paystack reference to investment
    newInvestment.paymentRef = reference;
    await newInvestment.save();

    // 🔟 Return investment + payment link + reference
    return res.status(201).json({
      message: "Investment created. Proceed to payment.",
      investment: newInvestment,
      paymentLink: authorization_url,
      paymentRef: reference
    });

  } catch (error) {
    console.error("Error in startInvestment:", error.response?.data || error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.response?.data || error.message
    });
  }
};

exports.paymentStatusUpdate = async (req, res) => {
  try {
    console.log("🔍 Payment status update request:", JSON.stringify(req.body, null, 2));
    console.log("🔍 Headers:", JSON.stringify(req.headers, null, 2));

    const { 
      reference, 
      paymentRef, 
      investmentId, 
      userId, 
      amount, 
      certificateUrl,
      paymentStatus = "confirmed" 
    } = req.body;

    // Use reference or paymentRef (webhook might send either)
    const paymentReference = reference || paymentRef;

    // Validate required fields
    if (!investmentId) {
      console.error("❌ Missing investmentId");
      return res.status(400).json({ message: "Missing investmentId" });
    }

    if (!paymentReference) {
      console.error("❌ Missing payment reference");
      return res.status(400).json({ message: "Missing payment reference (reference or paymentRef)" });
    }

    console.log(`🔍 Looking for investment: ${investmentId} with paymentRef: ${paymentReference}`);

    // Find investment by ID first, then verify paymentRef
    const investment = await Investment.findById(investmentId);

    if (!investment) {
      console.error("❌ Investment not found:", investmentId);
      return res.status(404).json({ message: 'Investment not found' });
    }

    console.log("✅ Investment found:", {
      id: investment._id,
      currentStatus: investment.status,
      currentPaymentStatus: investment.paymentStatus,
      paymentRef: investment.paymentRef
    });

    // Check if payment is already confirmed and investment active
    if (investment.paymentStatus === "confirmed" && investment.status === "active") {
      console.log("⚠️ Investment already fully processed");
      return res.status(200).json({ 
        message: "Investment already active and payment confirmed", 
        investment: {
          id: investment._id,
          status: investment.status,
          paymentStatus: investment.paymentStatus
        }
      });
    }

    // Validate payment reference matches (if investment already has one)
    if (investment.paymentRef && investment.paymentRef !== paymentReference) {
      console.warn("⚠️ Payment reference mismatch:", {
        stored: investment.paymentRef,
        received: paymentReference
      });
      // Don't fail, just log warning and update
    }

    // Validate amount if provided
    if (amount && investment.amountInvested !== amount) {
      console.warn(`⚠️ Amount mismatch: expected ${investment.amountInvested}, got ${amount}`);
      // Don't fail, just log warning
    }

    // Validate userId if provided
    if (userId && investment.userId !== userId) {
      console.warn("⚠️ UserId mismatch:", {
        stored: investment.userId,
        received: userId
      });
      // Don't fail, just log warning
    }

    // Update payment status and activate investment
    const updateData = {
      paymentRef: paymentReference,
      paymentStatus: 'confirmed',
      paymentConfirmedAt: new Date(),
      // status: 'active', // Activate the investment on Admin request
      activatedAt: new Date()
    };

    // Add certificate URL if provided
    if (certificateUrl) {
      updateData.certificateUrl = certificateUrl;
    }

    // Update the investment
    Object.assign(investment, updateData);
    await investment.save();

    console.log(`✅ Investment ${investmentId} payment confirmed`);
    console.log("✅ Updated investment:", {
      id: investment._id,
      status: investment.status,
      paymentStatus: investment.paymentStatus,
      activatedAt: investment.activatedAt,
      paymentConfirmedAt: investment.paymentConfirmedAt
    });

    res.json({ 
      message: "Payment confirmed", 
      investment: {
        id: investment._id,
        status: investment.status,
        paymentStatus: investment.paymentStatus,
        activatedAt: investment.activatedAt,
        paymentConfirmedAt: investment.paymentConfirmedAt,
        certificateUrl: investment.certificateUrl
      }
    });

  } catch (err) {
    console.error('❌ Error in paymentStatusUpdate:', err.message);
    console.error('❌ Stack trace:', err.stack);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Admin activates investment manually
// exports.activateInvestment = async (req, res) => {
//   try {
//     const { investmentId } = req.params;

//     const investment = await Investment.findById(investmentId);
//     if (!investment) {
//       return res.status(404).json({ message: "Investment not found" });
//     }

//     if (investment.status === "active") {
//       return res.status(200).json({ message: "Investment already active" });
//     }

//     investment.status = "active";
//     investment.activatedAt = new Date();
//     await investment.save();

//     console.log(`✅ Investment ${investmentId} activated by admin`);
//     res.json({ message: "Investment activated", investment });
//   } catch (err) {
//     console.error("Error activating investment:", err.message);
//     res.status(500).json({ message: "Server error" });
//   }
// };

/**
 * Activate investment and send certificate
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.activateInvestment = async (req, res) => {
  try {
    const { investmentId } = req.params;

    // Find investment
    const investment = await Investment.findById(investmentId);
    if (!investment) {
      return res.status(404).json({ 
        success: false,
        message: "Investment not found" 
      });
    }

    // Check if already active
    if (investment.status === "active") {
      return res.status(200).json({ 
        success: true,
        message: "Investment already active",
        investment
      });
    }

    // Update investment status
    investment.status = "active";
    investment.activatedAt = new Date();
    await investment.save();

    console.log(`🔄 Processing investment activation for ID: ${investmentId}`);

    // Generate certificate
    const certificateResult = await createInvestmentCertificate(investment, user);
    
    if (!certificateResult.success) {
      console.error('❌ Certificate generation failed:', certificateResult.error);
      return res.status(200).json({
        success: true,
        message: "Investment activated but certificate generation failed",
        investment,
        certificateError: certificateResult.message
      });
    }

    // Send certificate email
    const emailResult = await sendCertificateEmail(
      user.email,
      user.name || user.firstName || 'Valued Investor',
      investment,
      certificateResult.filePath,
      {
        dashboardUrl: `${process.env.CLIENT_URL}/dashboard` || '#',
        companyName: process.env.COMPANY_NAME || 'Investment Platform',
        supportEmail: process.env.SUPPORT_EMAIL
      }
    );

    // Clean up temporary file after a delay
    setTimeout(() => {
      cleanupTempFile(certificateResult.filePath);
    }, 10000); // Clean up after 10 seconds

    if (!emailResult.success) {
      console.error('❌ Email sending failed:', emailResult.error);
      return res.status(200).json({
        success: true,
        message: "Investment activated and certificate generated but email failed",
        investment,
        certificateGenerated: true,
        emailError: emailResult.message
      });
    }

    console.log(`✅ Investment ${investmentId} activated successfully with certificate sent`);
    
    res.json({ 
      success: true,
      message: "Investment activated and certificate sent successfully", 
      investment,
      certificateGenerated: true,
      emailSent: true,
      emailId: emailResult.messageId
    });

  } catch (error) {
    console.error("❌ Error activating investment:", error.message);
    res.status(500).json({ 
      success: false,
      message: "Server error", 
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

exports.verifyInvestment = async (req, res) => {
  try {
    const { investmentId, expectedCategory, expectedAmount, expectedUserId } = req.body;

    const investment = await Investment.findById(investmentId);
    if (!investment) {
      return res.status(404).json({ message: 'Investment not found' });
    }

    const errors = [];

    if (expectedCategory && investment.category.toLowerCase() !== expectedCategory.toLowerCase()) {
      errors.push(`Category mismatch: expected ${expectedCategory}, got ${investment.category}`);
    }

    if (expectedAmount && investment.amountInvested !== expectedAmount) {
      errors.push(`Amount mismatch: expected ${expectedAmount}, got ${investment.amountInvested}`);
    }

    if (expectedUserId && investment.userId !== expectedUserId) {
      errors.push(`UserId mismatch: expected ${expectedUserId}, got ${investment.userId}`);
    }

    if (errors.length > 0) {
      return res.status(400).json({ message: 'Validation failed', errors });
    }

    res.json({ message: 'Investment verified successfully', investment });
  } catch (err) {
    console.error('Error verifying investment:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all investments (Admin)
exports.getAllInvestments = async (req, res) => {
  try {
    const { status, propertyId, startDate, endDate } = req.query;

    let filter = {};

    if (status) filter.status = status;
    if (propertyId) filter.investmentPropertyId = propertyId;
    if (startDate && endDate) {
      filter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const investments = await Investment.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: investments.length,
      data: investments
    });
  } catch (error) {
    console.error("Error in getAllInvestments:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Get investments for logged-in user
exports.getUserInvestments = async (req, res) => {
  try {
    const userId = req.user.id; // Extracted from JWT

    const investments = await Investment.find({ userId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: investments.length,
      data: investments
    });
  } catch (error) {
    console.error("Error in getUserInvestments:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Get single investment by ID
exports.getSingleInvestment = async (req, res) => {
  try {
    const { id } = req.params;

    const investment = await Investment.findById(id);

    if (!investment) {
      return res.status(404).json({ success: false, message: "Investment not found" });
    }

    // Optional: ensure only owner or admin can view
    if (req.user.role !== 'admin' && investment.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    res.status(200).json({ success: true, data: investment });
  } catch (error) {
    console.error("Error in getSingleInvestment:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Update investment status
exports.updateInvestmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['pending', 'active', 'completed', 'cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const investment = await Investment.findById(id);
    if (!investment) {
      return res.status(404).json({ success: false, message: "Investment not found" });
    }

    investment.status = status;

    // If investment is being activated, set startDate
    if (status === 'active' && !investment.startDate) {
      investment.startDate = new Date();
    }

    // If investment is completed, set endDate
    if (status === 'completed' && !investment.endDate) {
      investment.endDate = new Date();
    }

    await investment.save();

    res.status(200).json({
      success: true,
      message: `Investment status updated to ${status}`,
      data: investment
    });

  } catch (error) {
    console.error("Error in updateInvestmentStatus:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
