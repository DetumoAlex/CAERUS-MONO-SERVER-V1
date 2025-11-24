const express = require('express');
const router = express.Router();
const {
  submitContactForm,
  getAllContacts,
  getContactById,
  updateContactStatus,
  replyToContact,
  deleteContact,
  getContactStats,
} = require('../controllers/contact.controller');
const { authMiddleware, authorizeAdmin } = require('../middlewares/auth.middleware');
const { 
  validateContactSubmission, 
  validateContactUpdate, 
  validateContactReply 
} = require('../validations/contact.validation');

// PUBLIC ROUTES
router.post('/', validateContactSubmission, submitContactForm);

// ADMIN ROUTES (require authentication)
router.use(authMiddleware, authorizeAdmin);

router.get('/', getAllContacts);
router.get('/stats', getContactStats);
router.get('/:id', getContactById);
router.patch('/:id/status', validateContactUpdate, updateContactStatus);
router.post('/:id/reply', validateContactReply, replyToContact);
router.delete('/:id', deleteContact);

module.exports = router;
