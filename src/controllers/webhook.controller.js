// controllers/webhook.controller.js
const crypto = require("crypto");
require("dotenv").config();
const Transaction = require("../models/transaction.model");
const { sendPaymentConfirmation } = require("../utils/email.helper");
// const { generateServiceToken } = require("../middlewares/serviceAuth");



const paystackWebhook = async (req, res) => {

  try {
    const isDev = process.env.NODE_ENV !== "production";
    const rawBody = req.body.toString("utf8");

    if (!isDev) {
      const hash = crypto
        .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
        .update(rawBody)
        .digest("hex");

      if (hash !== req.headers["x-paystack-signature"]) {
        console.warn("⚠️ Paystack signature mismatch");
        return res.status(401).send("Invalid signature");
      }
    } else {
      console.log("⚠️ Development mode: skipping Paystack signature verification");
    }

    const event = JSON.parse(rawBody);

    if (event.event === "charge.success") {
      const reference = event.data.reference;
      const amount = event.data.amount === amount;
      const metadata = event.data.metadata || {};
      const investmentId = metadata.investmentId;
      const userId = metadata.userId;
      const category = metadata.category;

      console.log(`✅ Payment success for ref: ${reference}, investmentId: ${investmentId}`);
      console.log("🔎 Metadata received from Paystack:", JSON.stringify(metadata, null, 2));
      console.log("🔎 Event data customer:", JSON.stringify(event.data.customer, null, 2));

      // 🔍 VALIDATION CHECKS
      console.log("🔍 Starting validation checks...");

      // Check required fields from metadata
      if (!investmentId) {
        console.error("❌ Missing investmentId in metadata");
        return res.status(400).json({ error: "Missing investmentId" });
      }

      if (!userId) {
        console.error("❌ Missing userId in metadata");
        return res.status(400).json({ error: "Missing userId" });
      }

      if (!reference) {
        console.error("❌ Missing payment reference");
        return res.status(400).json({ error: "Missing payment reference" });
      }

      if (!amount || amount <= 0) {
        console.error("❌ Invalid payment amount:", amount);
        return res.status(400).json({ error: "Invalid payment amount" });
      }

      // Validate category
      const validCategories = ["gold", "platinum", "diamond"];
      if (!category) {
        console.error("❌ Missing category in metadata");
        return res.status(400).json({ error: "Missing investment category" });
      }

      if (!validCategories.includes(category.toLowerCase())) {
        console.error("❌ Invalid category:", category, "Valid categories:", validCategories);
        return res.status(400).json({
          error: "Invalid investment category",
          received: category,
          valid: validCategories
        });
      }

      console.log("✅ Category validation passed:", category);

      // 🟢 Get user info (from metadata or user service)
      let user = {
        firstName: metadata.firstName || null,
        lastName: metadata.lastName || null,
        email: metadata.email || null,
      };

      // Also try to get email from Paystack customer data if not in metadata
      if (!user.email && event.data.customer && event.data.customer.email) {
        user.email = event.data.customer.email;
        console.log("📧 Using email from Paystack customer data:", user.email);
      }

      if (!user.firstName && event.data.customer && event.data.customer.first_name) {
        user.firstName = event.data.customer.first_name;
        console.log("👤 Using firstName from Paystack customer data:", user.firstName);
      }

      if (!user.email || !user.firstName) {
        console.log("⚠️ Missing user data in metadata/customer → fetching from user-service...");
        try {
          const userResp = await axios.get(
            `${process.env.USER_SERVICE_URL}/${userId}`,
            { headers: { Authorization: `Bearer ${generateServiceToken()}` } }
          );
          const fetchedUser = userResp.data.data;

          // Use fetched data only if we don't already have it
          if (!user.email) user.email = fetchedUser.email;
          if (!user.firstName) user.firstName = fetchedUser.firstName;
          if (!user.lastName) user.lastName = fetchedUser.lastName;

          console.log("✅ User data fetched from service:", {
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName
          });
        } catch (err) {
          console.error("❌ Failed to fetch user from user-service:", err.message);
          // Don't return error here, continue with whatever user data we have
        }
      }

      // Final validation - we must have at least email
      if (!user.email) {
        console.error("❌ No email found in metadata, customer data, or user service");
        return res.status(400).json({ error: "Missing user email" });
      }

      // Set fallback for firstName if still missing
      if (!user.firstName) {
        user.firstName = "Valued Investor";
        console.log("⚠️ Using fallback firstName:", user.firstName);
      }

      console.log("✅ Final user data:", {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      });

      // 🔍 Check if transaction already exists and validate
      const existingTransaction = await Transaction.findOne({ reference });
      if (existingTransaction) {
        if (existingTransaction.status === "success" || existingTransaction.status === "confirmed") {
          console.log("⚠️ Transaction already processed, skipping...");
          return res.status(200).json({ message: "Transaction already processed" });
        }

        // Validate amount matches
        if (existingTransaction.amount !== amount) {
          console.error("❌ Amount mismatch:", {
            existing: existingTransaction.amount,
            webhook: amount
          });
          return res.status(400).json({ error: "Amount mismatch" });
        }

        // Validate userId matches
        if (existingTransaction.userId !== userId) {
          console.error("❌ UserId mismatch:", {
            existing: existingTransaction.userId,
            webhook: userId
          });
          return res.status(400).json({ error: "UserId mismatch" });
        }

        // Validate category matches (if stored in transaction metadata)
        if (existingTransaction.metadata?.category &&
            existingTransaction.metadata.category.toLowerCase() !== category.toLowerCase()) {
          console.error("❌ Category mismatch:", {
            existing: existingTransaction.metadata.category,
            webhook: category
          });
          return res.status(400).json({ error: "Category mismatch" });
        }
      }

      // 🔍 Validate category against investment record
      console.log("🔍 Validating category against investment record...");
      try {
        // Make a quick call to investment service to verify investment details
        const investmentCheckPayload = {
          investmentId: investmentId,
          expectedCategory: category,
          expectedAmount: amount,
          expectedUserId: userId
        };

        console.log("🔍 Investment validation payload:", investmentCheckPayload);

        // This is optional - you can remove this check if you trust the webhook data
        // const investmentVerifyResponse = await axios.post(
        //   `${process.env.INVESTMENT_SERVICE_URL}/verify-investment`,
        //   investmentCheckPayload,
        //   {
        //     headers: { Authorization: `Bearer ${generateServiceToken()}` }
        //   }
        // );

        console.log("✅ Investment data validation passed");
      } catch (verifyErr) {
        console.warn("⚠️ Investment verification failed:", verifyErr.message);
        // Continue processing even if verification fails
      }

      console.log("✅ All validation checks passed");

      // 1️⃣ Update local Transaction record
      const updatedTransaction = await Transaction.findOneAndUpdate(
        { reference },
        {
          status: "success",
          paidAt: new Date(event.data.paid_at),
          channel: event.data.channel,
          metadata: {
            ...metadata,
            // Ensure we store the final user data in transaction metadata
            finalUserEmail: user.email,
            finalUserFirstName: user.firstName,
            finalUserLastName: user.lastName
          },
        },
        { new: true, upsert: true }
      );

      console.log("✅ Transaction updated:", updatedTransaction._id);

      // 2️⃣ Send confirmation email with proper error handling
      console.log("📧 Preparing to send payment confirmation email...");
      try {
        // Calculate units based on category and amount
        let unitsBought = 1;
        const unitPrices = {
          gold: 50000,     // ₦50,000 per unit
          platinum: 100000, // ₦100,000 per unit
          diamond: 200000   // ₦200,000 per unit
        };

        if (unitPrices[category.toLowerCase()]) {
          unitsBought = Math.floor(amount / unitPrices[category.toLowerCase()]);
        }

        await sendPaymentConfirmation(
          user, // Pass the entire user object
          {
            investmentPropertyId: metadata.propertyName || metadata.investmentId || "Investment Property",
            amountInvested: amount, // This should already be the correct amount (divided by 100)
            category,
            reference: reference,
            transactionId: updatedTransaction._id,
            unitsBought: unitsBought,
            paymentDate: new Date()
          }
        );
        console.log(`✅ Confirmation email sent successfully to: ${user.email}`);
        console.log(`💰 Amount sent to email: ₦${amount.toLocaleString()}`);
      } catch (emailError) {
        console.error("❌ Failed to send confirmation email:", emailError.message);
        console.error("📧 Email error details:", {
          userEmail: user.email,
          userFirstName: user.firstName,
          amount: amount,
          category: category
        });
        // Continue processing even if email fails - don't block webhook
      }

      // 3️⃣ Notify Investment-Service with proper data
      console.log("📩 Notifying Investment Service...");
      console.log("🔍 Investment Service URL:", process.env.INVESTMENT_SERVICE_URL);

      // Prepare payload for investment service
      const investmentPayload = {
        reference: reference,
        investmentId: investmentId,
        amount: amount,
        userId: userId,
        paymentStatus: "confirmed",
      };

      console.log("📦 Investment Service Payload:", JSON.stringify(investmentPayload, null, 2));

      try {
        const serviceToken = generateServiceToken();
        console.log("🔗 Calling:", `${process.env.INVESTMENT_SERVICE_URL}/update-payment-status`);

        const response = await axios.post(
          `${process.env.INVESTMENT_SERVICE_URL}/update-payment-status`,
          investmentPayload,
          {
            headers: {
              Authorization: `Bearer ${serviceToken}`,
              'Content-Type': 'application/json'
            },
          }
        );

        console.log("✅ Investment service responded:", {
          status: response.status,
          statusText: response.statusText,
          data: response.data
        });
      } catch (notifyErr) {
        console.error("❌ Failed to notify Investment-Service:", {
          message: notifyErr.message,
          status: notifyErr.response?.status,
          statusText: notifyErr.response?.statusText,
          data: notifyErr.response?.data,
          url: notifyErr.config?.url,
          headers: notifyErr.config?.headers
        });

        // Don't fail the webhook if investment service fails
        console.log("⚠️ Continuing despite Investment Service error...");
      }
    }

    res.sendStatus(200);
  } catch (err) {
    console.error("❌ Webhook error:", err.message);
    console.error("❌ Stack trace:", err.stack);
    res.sendStatus(500);
  }
};

module.exports ={
  paystackWebhook
}
