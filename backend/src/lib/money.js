// All amounts here are whole paise.

// Splits an amount equally, without losing a single paisa.
// Example with 10000 paise and 3 people: everyone gets 3333, which is 9999 in total.
// 1 paisa is left over, so the first person gets 3334. Now it adds up to 10000 again.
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
  // Everyone starts at zero.
  const balances = new Map(memberIds.map((id) => [id, 0]));
  const add = (userId, amount) => balances.set(userId, balances.get(userId) + amount);

  for (const expense of expenses) {
    // The payer gets credit for the full amount, then everyone (the payer too) is
    // charged their own share. ₹900 for 3 people: payer +900 - 300 = +600, others -300.
    add(expense.paidBy, expense.amount);
    for (const share of expense.shares) {
      add(share.userId, -share.amount);
    }
  }

  for (const settlement of settlements) {
    // Paying someone back moves the payer up towards zero and the receiver down.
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
    // After sorting, the biggest debt is first and the biggest credit is last.
    people.sort((a, b) => a.balance - b.balance);
    const debtor = people[0];
    const creditor = people[people.length - 1];
    // Pay as much as possible, but not more than one owes or the other should get.
    const amount = Math.min(-debtor.balance, creditor.balance);
    // Nobody owes anything any more, so we are done.
    if (amount <= 0) return payments;

    payments.push({ from: debtor.userId, to: creditor.userId, amount });
    debtor.balance += amount;
    creditor.balance -= amount;
  }
}
