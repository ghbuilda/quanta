import type { UserKeyringJson } from "@anomaorg/anoma-app-sdk";
import { createEphemeralPayAddress } from "./anoma/account";
import type { SplitMemberInput } from "./splitMath";
import type { Expense } from "./settleMath";

export type Mode = "preview" | "live";

export type SplitRecord = {
  id: string;
  name: string;
  note: string;
  createdAt: number;
  collectorPayAddress: string;
  collectorKeyring: UserKeyringJson;
  members: SplitMemberInput[];
  previewBalance: string;
  sample?: boolean;
  lastPayloadSummary?: {
    created: number;
    consumed: number;
    signed: boolean;
    fee: string;
    mode: Mode;
  };
};

export type GroupMember = {
  id: string;
  name: string;
  payAddress: string;
};

export type GroupRecord = {
  id: string;
  name: string;
  createdAt: number;
  members: GroupMember[];
  expenses: Array<Omit<Expense, "amount"> & { amount: string }>;
  settled: string[];
  sample?: boolean;
};

export type ActivityItem = {
  id: string;
  kind: "split" | "settle";
  title: string;
  amount: string;
  mode: Mode;
  at: number;
  detail: string;
};

const SPLITS_KEY = "quanta.splits.v1";
const GROUPS_KEY = "quanta.groups.v1";
const MODE_KEY = "quanta.mode.v1";
const PREVIEW_BAL_KEY = "quanta.previewBalance.v1";
const ACTIVITY_KEY = "quanta.activity.v1";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function readMode(): Mode {
  return localStorage.getItem(MODE_KEY) === "live" ? "live" : "preview";
}

export function writeMode(mode: Mode) {
  localStorage.setItem(MODE_KEY, mode);
}

export function readPreviewBalance(): string {
  return localStorage.getItem(PREVIEW_BAL_KEY) ?? "0";
}

export function writePreviewBalance(value: string) {
  localStorage.setItem(PREVIEW_BAL_KEY, value);
}

export function readSplits(): SplitRecord[] {
  return readJson<SplitRecord[]>(SPLITS_KEY, []);
}

export function writeSplits(splits: SplitRecord[]) {
  localStorage.setItem(SPLITS_KEY, JSON.stringify(splits));
}

export function readGroups(): GroupRecord[] {
  return readJson<GroupRecord[]>(GROUPS_KEY, []);
}

export function writeGroups(groups: GroupRecord[]) {
  localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
}

export function upsertSplit(split: SplitRecord) {
  const splits = readSplits().filter((item) => item.id !== split.id);
  writeSplits([split, ...splits]);
}

export function upsertGroup(group: GroupRecord) {
  const groups = readGroups().filter((item) => item.id !== group.id);
  writeGroups([group, ...groups]);
}

export function readActivity(): ActivityItem[] {
  return readJson<ActivityItem[]>(ACTIVITY_KEY, []);
}

export function pushActivity(item: ActivityItem) {
  const next = [item, ...readActivity()].slice(0, 20);
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next));
}

function sampleIsStale() {
  return readSplits().some((split) => split.id.startsWith("sample_") && split.collectorPayAddress === "sample");
}

export function renameOrganizerInGroups(youAddress: string, displayName: string) {
  const groups = readGroups();
  let changed = false;
  const next = groups.map((group) => ({
    ...group,
    members: group.members.map((member) => {
      if (member.payAddress === youAddress && (member.name === "You" || !member.name.trim())) {
        changed = true;
        return { ...member, name: displayName };
      }
      return member;
    }),
  }));
  if (changed) writeGroups(next);
}

export async function seedPreviewWorkspace(youAddress: string, displayName: string) {
  const seeded = localStorage.getItem("quanta.sample.v1") === "1";
  if (seeded && !sampleIsStale()) {
    renameOrganizerInGroups(youAddress, displayName);
    return;
  }
  if (!seeded && (readSplits().some((split) => !split.id.startsWith("sample_")) || readGroups().some((group) => !group.id.startsWith("sample_")) || readActivity().some((item) => !item.id.startsWith("sample_")))) {
    renameOrganizerInGroups(youAddress, displayName);
    return;
  }

  const [studio, maya, ken, rio, drop, ada, noor, alex, sam] = await Promise.all([
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
    createEphemeralPayAddress(),
  ]);

  const keptSplits = readSplits().filter((split) => !split.id.startsWith("sample_"));
  const keptGroups = readGroups().filter((group) => !group.id.startsWith("sample_"));
  writeSplits([
    {
      id: "sample_studio",
      name: "Studio payout",
      note: "March revenue",
      createdAt: Date.now() - 36e5,
      collectorPayAddress: studio.payAddress,
      collectorKeyring: studio.keyring,
      members: [
        { id: "m1", name: "Maya", payAddress: maya.payAddress, kind: "percent", value: "40" },
        { id: "m2", name: "Ken", payAddress: ken.payAddress, kind: "percent", value: "35" },
        { id: "m3", name: "Rio", payAddress: rio.payAddress, kind: "percent", value: "25" },
      ],
      previewBalance: "1250",
      sample: true,
    },
    {
      id: "sample_drop",
      name: "Newsletter drop",
      note: "Issue 18",
      createdAt: Date.now() - 864e5,
      collectorPayAddress: drop.payAddress,
      collectorKeyring: drop.keyring,
      members: [
        { id: "m4", name: "Ada", payAddress: ada.payAddress, kind: "percent", value: "50" },
        { id: "m5", name: "Noor", payAddress: noor.payAddress, kind: "percent", value: "50" },
      ],
      previewBalance: "840",
      sample: true,
    },
    ...keptSplits,
  ]);
  writeGroups([
    {
      id: "sample_lisbon",
      name: "Lisbon trip",
      createdAt: Date.now() - 72e5,
      members: [
        { id: "p1", name: displayName, payAddress: youAddress },
        { id: "p2", name: "Alex", payAddress: alex.payAddress },
        { id: "p3", name: "Sam", payAddress: sam.payAddress },
      ],
      expenses: [
        { id: "e1", description: "Dinner in Alfama", amount: "90", paidBy: "p1", sharedBy: ["p1", "p2", "p3"] },
        { id: "e2", description: "Airport taxi", amount: "36", paidBy: "p2", sharedBy: ["p1", "p2", "p3"] },
      ],
      settled: [],
      sample: true,
    },
    ...keptGroups,
  ]);
  localStorage.setItem(
    ACTIVITY_KEY,
    JSON.stringify([
      { id: "sample_a1", kind: "split", title: "Studio payout", amount: "1,250.00 USDT", mode: "preview", at: Date.now() - 36e5, detail: "Sample receipt. No funds moved." },
      { id: "sample_a2", kind: "settle", title: "Lisbon trip", amount: "30.00 USDT", mode: "preview", at: Date.now() - 72e5, detail: "Sample receipt. No funds moved." },
      { id: "sample_a3", kind: "split", title: "Newsletter drop", amount: "840.00 USDT", mode: "preview", at: Date.now() - 864e5, detail: "Sample receipt. No funds moved." },
    ]),
  );
  writePreviewBalance("1250");
  localStorage.setItem("quanta.sample.v1", "1");
}
