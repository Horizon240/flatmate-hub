const express = require('express');
const { z } = require('zod');
const {
  createHousehold,
  joinHousehold,
  getHousehold,
} = require('../controllers/householdController');
const { getBalances } = require('../controllers/settlementController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const createSchema = z.object({
  name: z.string().min(2).max(80),
});

const joinSchema = z.object({
  inviteCode: z.string().length(6, 'Invite code must be 6 characters'),
});

router.use(protect);
router.post('/', validate(createSchema), createHousehold);
router.post('/join', validate(joinSchema), joinHousehold);
router.get('/:id/balances', getBalances);
router.get('/:id', getHousehold);

module.exports = router;