import type { UserKeyringJson } from "@anomaorg/anoma-app-sdk";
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
