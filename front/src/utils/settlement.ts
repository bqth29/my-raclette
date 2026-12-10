export interface Balance {
  userId: string;
  paidCents: number;
  shareCents: number;
  /** > 0 : doit recevoir de l'argent, < 0 : doit en rembourser */
  balanceCents: number;
}

export interface Transfer {
  fromId: string;
  toId: string;
  amountCents: number;
}

export interface Settlement {
  totalCents: number;
  balances: Balance[];
  transfers: Transfer[];
}

/**
 * Répartit les dépenses à parts égales (comme Tricount) et propose des virements
 * qui équilibrent les comptes, en limitant leur nombre.
 * Les centimes qui ne se divisent pas sont répartis un par un sur les premiers participants.
 */
export function computeSettlement(userIds: string[], paidCents: Record<string, number>): Settlement {
  const n = userIds.length;
  const totalCents = userIds.reduce((sum, id) => sum + (paidCents[id] ?? 0), 0);
  const base = n > 0 ? Math.floor(totalCents / n) : 0;
  const remainder = n > 0 ? totalCents % n : 0;

  const balances: Balance[] = userIds.map((userId, i) => {
    const paid = paidCents[userId] ?? 0;
    const share = base + (i < remainder ? 1 : 0);
    return { userId, paidCents: paid, shareCents: share, balanceCents: paid - share };
  });

  const toList = (sign: 1 | -1) =>
    balances
      .filter((b) => b.balanceCents * sign > 0)
      .map((b) => ({ id: b.userId, amount: Math.abs(b.balanceCents) }))
      .sort((a, b) => b.amount - a.amount);

  const debtors = toList(-1);
  const creditors = toList(1);
  const transfers: Transfer[] = [];

  // Le plus gros débiteur rembourse le plus gros créditeur, et ainsi de suite.
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    transfers.push({ fromId: debtors[i].id, toId: creditors[j].id, amountCents: amount });
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return { totalCents, balances, transfers };
}
