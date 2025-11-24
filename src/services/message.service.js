const Message = require('../models/message.model');
const { notifyCaerus, acknowledgeUser } = require('../utils/email.helper');

/**
 * Handle and process a user message
 */
const handleMessage = async (data) => {
  const { firstName, lastName, email, phone, subject, message } = data;

  // Save message to database
  const savedMessage = await Message.create({
    firstName,
    lastName,
    email,
    phone,
    subject,
    message,
  });

  // Notify the Caerus team
  await notifyCaerus({
    name: `${firstName} ${lastName}`,
    email,
    phone,
    subject,
    message,
  });

  // Send acknowledgment to user
  await acknowledgeUser({
    name: firstName,
    email,
  });

  return savedMessage.status;
};



const getAllMessages = async () => {
  return await Message.find().sort({ createdAt: -1 });
};

const getMessageById = async (id) => {
  return await Message.findById(id);
};

const deleteMessage = async (id) => {
  return await Message.findByIdAndDelete(id);
};

const markAsRead = async (id, isRead) => {
  return await Message.findByIdAndUpdate(id, { isRead }, { new: true });
};

module.exports = {
  handleMessage,
  getAllMessages,
  getMessageById,
  deleteMessage,
  markAsRead,
};



