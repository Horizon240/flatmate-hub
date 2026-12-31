const express = require('express');
const { z } = require('zod');
const { createBill, getBills, deleteBill } = require('../controllers/billController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const createBillSchema = z.object({
  title: z.string().min(2).max(100),
  category: z.enum(['rent', 'utility', 'maid', 'grocery', 'other']).optional(),
  totalAmount: z.number().positive('Total amount must be greater than 0'),
  paidBy: z.string().optional(),
  splitType: z.enum(['equal', 'exact', 'percentage']).default('equal'),
  splits: z
    .array(
      z.object({
        userId: z.string().min(1),
        amount: z.number().nonnegative(),
      })
    )
    .min(1, 'At least one split participant is required'),
  receiptUrl: z.string().url().optional().or(z.literal('')),
  date: z.string().optional(),
});

router.use(protect);
router.get('/', getBills);
router.post('/', validate(createBillSchema), createBill);
router.delete('/:id', deleteBill);

module.exports = router;