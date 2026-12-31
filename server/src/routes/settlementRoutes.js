const express = require('express');
const { z } = require('zod');
const {
  createSettlement,
  confirmSettlement,
} = require('../controllers/settlementController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const createSettlementSchema = z.object({
  toUser: z.string().min(1, 'Recipient user ID is required'),
  amount: z.number().positive('Amount must be greater than 0'),
});

router.use(protect);
router.post('/', validate(createSettlementSchema), createSettlement);
router.patch('/:id/confirm', confirmSettlement);

module.exports = router;