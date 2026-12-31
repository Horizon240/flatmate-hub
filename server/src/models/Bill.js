const mongoose = require('mongoose');

const splitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Split amount cannot be negative'],
    },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    householdId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Household',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Bill title is required'],
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: ['rent', 'utility', 'maid', 'grocery', 'other'],
      default: 'other',
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0.01, 'Total amount must be greater than 0'],
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    splitType: {
      type: String,
      enum: ['equal', 'exact', 'percentage'],
      default: 'equal',
    },
    splits: {
      type: [splitSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'At least one split participant is required',
      },
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'settled'],
      default: 'active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bill', billSchema);