const Bill = require('../models/Bill');
const Household = require('../models/Household');
const asyncHandler = require('../utils/asyncHandler');

exports.createBill = asyncHandler(async (req, res) => {
  if (!req.user.householdId) {
    const err = new Error('Join or create a household before adding bills');
    err.statusCode = 400;
    throw err;
  }

  const { title, category, totalAmount, splitType, splits, receiptUrl, date } = req.body;
  const paidBy = req.body.paidBy || req.user._id;

  // Validate that splits sum up to totalAmount (within 1 paisa tolerance)
  const totalPaise = Math.round(totalAmount * 100);
  const splitSumPaise = splits.reduce((sum, s) => sum + Math.round(s.amount * 100), 0);

  if (Math.abs(totalPaise - splitSumPaise) > 1) {
    const err = new Error(
      `Split amounts (₹${(splitSumPaise / 100).toFixed(2)}) must equal totalAmount (₹${totalAmount.toFixed(2)})`
    );
    err.statusCode = 400;
    throw err;
  }

  const bill = await Bill.create({
    householdId: req.user.householdId,
    title,
    category,
    totalAmount,
    paidBy,
    splitType,
    splits,
    receiptUrl: receiptUrl || '',
    date: date ? new Date(date) : Date.now(),
  });

  await bill.populate([
    { path: 'paidBy', select: 'name email' },
    { path: 'splits.userId', select: 'name email' },
  ]);

  res.status(201).json({ success: true, bill });
});

exports.getBills = asyncHandler(async (req, res) => {
  if (!req.user.householdId) {
    return res.json({ success: true, bills: [] });
  }

  const bills = await Bill.find({ householdId: req.user.householdId })
    .populate('paidBy', 'name email')
    .populate('splits.userId', 'name email')
    .sort({ date: -1, createdAt: -1 });

  res.json({ success: true, count: bills.length, bills });
});

exports.deleteBill = asyncHandler(async (req, res) => {
  const bill = await Bill.findById(req.params.id);

  if (!bill) {
    const err = new Error('Bill not found');
    err.statusCode = 404;
    throw err;
  }

  const household = await Household.findById(bill.householdId);
  const isOwner = bill.paidBy.equals(req.user._id);
  const isAdmin = household && household.adminId.equals(req.user._id);

  if (!isOwner && !isAdmin) {
    const err = new Error('Only the bill creator or household admin can delete this bill');
    err.statusCode = 403;
    throw err;
  }

  await bill.deleteOne();
  res.json({ success: true, message: 'Bill deleted successfully' });
});