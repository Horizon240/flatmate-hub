const Bill = require('../models/Bill');
const Settlement = require('../models/Settlement');
const Household = require('../models/Household');
const simplifyDebt = require('../utils/simplifyDebt');
const asyncHandler = require('../utils/asyncHandler');

exports.getBalances = asyncHandler(async (req, res) => {
  const householdId = req.params.id || req.user.householdId;

  if (!householdId) {
    const err = new Error('No household found for this user');
    err.statusCode = 400;
    throw err;
  }

  const household = await Household.findById(householdId).populate('members', 'name email upiId');
  if (!household) {
    const err = new Error('Household not found');
    err.statusCode = 404;
    throw err;
  }

  const isMember = household.members.some((m) => m._id.equals(req.user._id));
  if (!isMember) {
    const err = new Error('Access denied — you are not a member of this household');
    err.statusCode = 403;
    throw err;
  }

  const [bills, confirmedSettlements, pendingSettlements] = await Promise.all([
    Bill.find({ householdId, status: 'active' }),
    Settlement.find({ householdId, status: 'confirmed' }),
    Settlement.find({ householdId, status: 'pending' })
      .populate('fromUser', 'name email')
      .populate('toUser', 'name email upiId'),
  ]);

  const { balances, transactions } = simplifyDebt(bills, confirmedSettlements);

  // Attach readable member info to balances and simplified transactions
  const memberMap = {};
  for (const m of household.members) {
    memberMap[m._id.toString()] = { id: m._id, name: m.name, email: m.email, upiId: m.upiId };
  }

  const enrichedBalances = household.members.map((m) => ({
    user: memberMap[m._id.toString()],
    netBalance: balances[m._id.toString()] || 0,
  }));

  const simplifiedPlan = transactions.map((t) => ({
    fromUser: memberMap[t.fromUser] || { id: t.fromUser },
    toUser: memberMap[t.toUser] || { id: t.toUser },
    amount: t.amount,
  }));

  res.json({
    success: true,
    balances: enrichedBalances,
    simplifiedPlan,
    pendingSettlements,
  });
});

exports.createSettlement = asyncHandler(async (req, res) => {
  if (!req.user.householdId) {
    const err = new Error('Join or create a household first');
    err.statusCode = 400;
    throw err;
  }

  const { toUser, amount } = req.body;

  if (toUser === req.user._id.toString()) {
    const err = new Error('You cannot record a settlement to yourself');
    err.statusCode = 400;
    throw err;
  }

  const settlement = await Settlement.create({
    householdId: req.user.householdId,
    fromUser: req.user._id,
    toUser,
    amount,
    status: 'pending',
  });

  await settlement.populate([
    { path: 'fromUser', select: 'name email' },
    { path: 'toUser', select: 'name email upiId' },
  ]);

  res.status(201).json({ success: true, settlement });
});

exports.confirmSettlement = asyncHandler(async (req, res) => {
  const settlement = await Settlement.findById(req.params.id);

  if (!settlement) {
    const err = new Error('Settlement record not found');
    err.statusCode = 404;
    throw err;
  }

  if (!settlement.toUser.equals(req.user._id)) {
    const err = new Error('Only the receiver can confirm this payment');
    err.statusCode = 403;
    throw err;
  }

  if (settlement.status === 'confirmed') {
    const err = new Error('This settlement is already confirmed');
    err.statusCode = 400;
    throw err;
  }

  settlement.status = 'confirmed';
  settlement.settledAt = new Date();
  await settlement.save();

  res.json({ success: true, settlement });
});