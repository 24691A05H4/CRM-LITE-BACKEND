import express from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import {
  getLeads,
  createLead,
  getLeadById,
  updateLead,
  updateLeadStatus,
  deleteLead,
  getLeadStats,
  getMonthlyStats,
  searchLeads,
} from '../controllers/leadController.js';

const router = express.Router();

const leadValidation = [
  body('name').trim().notEmpty().withMessage('Contact Name is required').isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('company').trim().notEmpty().withMessage('Company Name is required'),
  body('email').trim().isEmail().withMessage('Please enter a valid email address'),
  body('status').optional().isIn(['New', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Won', 'Lost']).withMessage('Invalid status'),
  body('source').optional().isIn(['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Email Campaign', 'Other']).withMessage('Invalid source'),
  body('value').optional().isNumeric().withMessage('Value must be a numeric amount'),
  body('followUpDate').optional().custom((val) => {
    if (!val) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      throw new Error('Follow-up date must be in YYYY-MM-DD format');
    }
    return true;
  }),
];

const statusValidation = [
  body('status').isIn(['New', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Won', 'Lost']).withMessage('Invalid status'),
];

// Apply protection middleware to all endpoints
router.use(protect);

router.get('/', getLeads);
router.post('/', validate(leadValidation), createLead);
router.get('/search', searchLeads);
router.get('/stats/summary', getLeadStats);
router.get('/stats/monthly', getMonthlyStats);

router.get('/:id', getLeadById);
router.put('/:id', validate(leadValidation), updateLead);
router.patch('/:id/status', validate(statusValidation), updateLeadStatus);
router.delete('/:id', deleteLead);

export default router;
