export type Expense = {
  id: string;
  description: string;
  amount: bigint;
  paidBy: string;
  sharedBy: string[];
};

export type PersonBalance = {
  id: string;
  name: string;
  net: bigint;
};

export type TransferLeg = {
  from: string;
  to: string;
  amount: bigint;
};

export function computeNets(
  members: { id: string; name: string }[],
  expenses: Expense[],
): PersonBalance[] {
  const nets = new Map(members.map((member) => [member.id, 0n]));
  for (const expense of expenses) {
    if (expense.amount <= 0n) continue;
    const participants = expense.sharedBy.filter((id) => nets.has(id));
    if (participants.length === 0) continue;
    const share = expense.amount / BigInt(participants.length);
    let remainder = expense.amount - share * BigInt(participants.length);
    nets.set(expense.paidBy, (nets.get(expense.paidBy) ?? 0n) + expense.amount);
    for (const id of participants) {
      const extra = remainder > 0n ? 1n : 0n;
      remainder -= extra;
      nets.set(id, (nets.get(id) ?? 0n) - share - extra);
    }
  }
  return members.map((member) => ({
    id: member.id,
    name: member.name,
    net: nets.get(member.id) ?? 0n,
  }));
}

export function minimizeTransfers(balances: PersonBalance[]): TransferLeg[] {
  const debtors = balances
    .filter((item) => item.net < 0n)
    .map((item) => ({ id: item.id, amount: -item.net }))
    .sort((a, b) => (a.amount === b.amount ? 0 : a.amount > b.amount ? -1 : 1));
  const creditors = balances
    .filter((item) => item.net > 0n)
    .map((item) => ({ id: item.id, amount: item.net }))
    .sort((a, b) => (a.amount === b.amount ? 0 : a.amount > b.amount ? -1 : 1));

  const legs: TransferLeg[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = debtors[i].amount < creditors[j].amount ? debtors[i].amount : creditors[j].amount;
    if (pay > 0n) {
      legs.push({ from: debtors[i].id, to: creditors[j].id, amount: pay });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount === 0n) i += 1;
    if (creditors[j].amount === 0n) j += 1;
  }
  return legs;
}
