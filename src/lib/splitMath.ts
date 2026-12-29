export type SplitMemberInput = {
  id: string;
  name: string;
  payAddress: string;
  kind: "percent" | "fixed";
  value: string;
};

export type AllocatedShare = {
  id: string;
  name: string;
  payAddress: string;
  amount: bigint;
};

export function allocateSplit(
  total: bigint,
  members: SplitMemberInput[],
  decimals: number,
  parseFixed: (value: string, decimals: number) => bigint,
): AllocatedShare[] {
  if (members.length === 0) throw new Error("Add at least one member.");
  if (total <= 0n) throw new Error("The collector balance is empty.");

  const kinds = new Set(members.map((m) => m.kind));
  if (kinds.size !== 1) {
    throw new Error("Use either percentages or fixed amounts, not both.");
  }

  if (members[0].kind === "fixed") {
    const shares = members.map((member) => ({
      id: member.id,
      name: member.name,
      payAddress: member.payAddress,
      amount: parseFixed(member.value, decimals),
    }));
    const sum = shares.reduce((acc, share) => acc + share.amount, 0n);
    if (sum !== total) {
      throw new Error("Fixed amounts must add up to the collector balance.");
    }
    if (shares.some((share) => share.amount <= 0n)) {
      throw new Error("Each member needs a positive amount.");
    }
    return shares;
  }

  const weights = members.map((member) => {
    const pct = Number(member.value);
    if (!Number.isFinite(pct) || pct <= 0) {
      throw new Error("Each member needs a percentage greater than zero.");
    }
    return pct;
  });
  const weightSum = weights.reduce((acc, n) => acc + n, 0);
  if (Math.abs(weightSum - 100) > 0.001) {
    throw new Error("Percentages must add up to 100.");
  }

  const scale = 1_000_000n;
  const scaled = weights.map((pct) => BigInt(Math.round(pct * 10_000)));
  const scaledSum = scaled.reduce((acc, n) => acc + n, 0n);
  const raw = scaled.map((weight) => (total * weight) / scaledSum);
  let remainder = total - raw.reduce((acc, n) => acc + n, 0n);
  const order = raw
    .map((amount, index) => ({
      index,
      frac: (total * scaled[index]) % scaledSum,
      amount,
    }))
    .sort((a, b) => (a.frac === b.frac ? a.index - b.index : a.frac > b.frac ? -1 : 1));

  const amounts = [...raw];
  for (const item of order) {
    if (remainder <= 0n) break;
    amounts[item.index] += 1n;
    remainder -= 1n;
  }

  void scale;
  return members.map((member, index) => ({
    id: member.id,
    name: member.name,
    payAddress: member.payAddress,
    amount: amounts[index],
  }));
}
