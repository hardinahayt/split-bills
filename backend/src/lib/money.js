// All amounts here are whole paise.

// Leftover paise go one each to the first members, so the shares add up to the
// exact total: 10000 / 3 = 3334 + 3333 + 3333.
export function splitEqually(total, memberIds) {
  const baseShare = Math.floor(total / memberIds.length);
  const leftover = total % memberIds.length;

  return memberIds.map((userId, index) => ({
    userId,
    amount: index < leftover ? baseShare + 1 : baseShare,
  }));
}

// Returns a Map of userId -> balance. Positive = is owed money, negative = owes.
export function calculateBalances(memberIds, expenses, settlements = []) {
  const balances = new Map(memberIds.map((id) => [id, 0]));
  const add = (userId, amount) => balances.set(userId, balances.get(userId) + amount);

  for (const expense of expenses) {
    add(expense.paidBy, expense.amount);
    for (const share of expense.shares) {
      add(share.userId, -share.amount);
    }
  }

  for (const settlement of settlements) {
    add(settlement.from, settlement.amount);
    add(settlement.to, -settlement.amount);
  }

  return balances;
}

// Keeps matching the person who owes the most with the person who is owed the
// most. Each payment clears at least one of them, so n people need at most n - 1.
export function suggestPayments(balances) {
  const people = [...balances].map(([userId, balance]) => ({ userId, balance }));
  const payments = [];

  while (true) {
    people.sort((a, b) => a.balance - b.balance);
    const debtor = people[0];
    const creditor = people[people.length - 1];
    const amount = Math.min(-debtor.balance, creditor.balance);
    if (amount <= 0) return payments;

    payments.push({ from: debtor.userId, to: creditor.userId, amount });
    debtor.balance += amount;
    creditor.balance -= amount;
  }
}
