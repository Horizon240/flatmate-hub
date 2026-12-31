const crypto = require('crypto');
const Household = require('../models/Household');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const generateInviteCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();

exports.createHousehold = asyncHandler(async (req, res) => {
  if (req.user.householdId) {
    const err = new Error('You already belong to a household');
    err.statusCode = 400;
    throw err;
  }

  const household = await Household.create({
    name: req.body.name,
    inviteCode: generateInviteCode(),
    adminId: req.user._id,
    members: [req.user._id],
  });

  await User.findByIdAndUpdate(req.user._id, { householdId: household._id });

  res.status(201).json({ success: true, household });
});

exports.joinHousehold = asyncHandler(async (req, res) => {
  if (req.user.householdId) {
    const err = new Error('You already belong to a household');
    err.statusCode = 400;
    throw err;
  }

  const code = req.body.inviteCode.trim().toUpperCase();
  const household = await Household.findOne({ inviteCode: code });

  if (!household) {
    const err = new Error('Invalid invite code — household not found');
    err.statusCode = 404;
    throw err;
  }

  if (!household.members.some((id) => id.equals(req.user._id))) {
    household.members.push(req.user._id);
    await household.save();
  }

  await User.findByIdAndUpdate(req.user._id, { householdId: household._id });

  res.json({ success: true, household });
});

exports.getHousehold = asyncHandler(async (req, res) => {
  const household = await Household.findById(req.params.id).populate(
    'members',
    'name email upiId'
  );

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

  res.json({ success: true, household });
});