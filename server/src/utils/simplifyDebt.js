const simplifyDebt = (bills = [], confirmedSettlements = []) => {
  const netPaise = {};

  const add = (userId, paise) => {
    const id = userId.toString();
    netPaise[id] = (netPaise[id] || 0) + paise;
  };

  for (const bill of bills) {
    add(bill.paidBy, Math.round(bill.totalAmount * 100));
    for (const split of bill.splits) {
      add(split.userId, -Math.round(split.amount * 100));
    }
  }

  for (const s of confirmedSettlements) {
    const amountPaise = Math.round(s.amount * 100);
    add(s.fromUser, amountPaise);
    add(s.toUser, -amountPaise);
  }

  const creditors = [];
  const debtors = [];
  const balances = {};

  for (const [userId, paise] of Object.entries(netPaise)) {
    balances[userId] = Number((paise / 100).toFixed(2));
    if (paise > 0) creditors.push({ userId, amount: paise });
    if (paise < 0) debtors.push({ userId, amount: -paise });
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const transfer = Math.min(debtors[i].amount, creditors[j].amount);

    if (transfer > 0) {
      transactions.push({
        fromUser: debtors[i].userId,
        toUser: creditors[j].userId,
        amount: Number((transfer / 100).toFixed(2)),
      });
    }

    debtors[i].amount -= transfer;
    creditors[j].amount -= transfer;

    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return { balances, transactions };
};

module.exports = simplifyDebt;