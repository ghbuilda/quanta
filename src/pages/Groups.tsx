import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { isValidPayAddress } from "@anomaorg/anoma-app-sdk";
import {
  AddressLine,
  AmountField,
  Avatar,
  Banner,
  CopyButton,
  EmptyState,
} from "../components/ui";
import { createEphemeralPayAddress } from "../lib/anoma/account";
import { friendlyError } from "../lib/errors";
import { encodeFragment } from "../lib/links";
import { formatToken, parseUnits, uid } from "../lib/money";
import { computeNets, minimizeTransfers } from "../lib/settleMath";
import { readGroups, upsertGroup, type GroupMember, type GroupRecord } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";

export function Groups() {
  const groups = readGroups();
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Group settle-up</h1>
          <p className="muted">Trips, dinners, and shared flats, settled without a public tally.</p>
        </div>
        <Link to="/app/groups/new" className="btn btn-primary">
          New group
        </Link>
      </div>
      {groups.length === 0 ? (
        <EmptyState
          title="No groups yet"
          body="Create a group and share a private link with the people involved."
          action={
            <Link to="/app/groups/new" className="btn btn-primary">
              Create a group
            </Link>
          }
        />
      ) : (
        <div className="list">
          {groups.map((group) => (
            <Link key={group.id} to={`/app/groups/${group.id}`} className="list-item">
              <div className="person">
                <Avatar name={group.name} />
                <div>
                  <strong>{group.name}</strong>
                  <div className="muted">{group.members.length} members</div>
                </div>
              </div>
              <span className="muted">Open</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function GroupEditor() {
  const navigate = useNavigate();
  const { account } = useQuanta();
  const [name, setName] = useState("Lisbon trip");
  const [members, setMembers] = useState<GroupMember[]>([
    { id: uid("p"), name: "You", payAddress: "" },
    { id: uid("p"), name: "Alex", payAddress: "" },
    { id: uid("p"), name: "Sam", payAddress: "" },
  ]);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    try {
      if (!account) throw new Error("Create an account first.");
      const nextMembers = [...members];
      nextMembers[0] = { ...nextMembers[0], payAddress: account.payAddress, name: nextMembers[0].name || "You" };
      for (let i = 1; i < nextMembers.length; i += 1) {
        if (!nextMembers[i].payAddress) {
          const created = await createEphemeralPayAddress();
          nextMembers[i] = { ...nextMembers[i], payAddress: created.payAddress };
        }
        if (!isValidPayAddress(nextMembers[i].payAddress)) {
          throw new Error("Each member needs a valid Pay Address.");
        }
      }
      const group: GroupRecord = {
        id: uid("group"),
        name,
        createdAt: Date.now(),
        members: nextMembers,
        expenses: [],
        settled: [],
      };
      upsertGroup(group);
      navigate(`/app/groups/${group.id}`);
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>New group</h1>
          <p className="muted">Members can join with a Pay Address. Empty seats get a receiving address for Preview.</p>
        </div>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="card">
        <div className="field">
          <label>Group name</label>
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        {members.map((member, index) => (
          <div className="list-item" key={member.id} style={{ marginBottom: 8 }}>
            <div className="person" style={{ flex: 1 }}>
              <Avatar name={member.name || "Member"} />
              <input
                value={member.name}
                onChange={(event) =>
                  setMembers((current) =>
                    current.map((item) => (item.id === member.id ? { ...item, name: event.target.value } : item)),
                  )
                }
              />
            </div>
            <input
              placeholder={index === 0 ? "Your Pay Address is added automatically" : "Pay Address"}
              value={member.payAddress}
              onChange={(event) =>
                setMembers((current) =>
                  current.map((item) =>
                    item.id === member.id ? { ...item, payAddress: event.target.value } : item,
                  ),
                )
              }
            />
          </div>
        ))}
        <div className="row">
          <button
            className="btn btn-ghost"
            onClick={() => setMembers((current) => [...current, { id: uid("p"), name: "", payAddress: "" }])}
          >
            Add member
          </button>
          <button className="btn btn-primary" onClick={() => void save()}>
            Save group
          </button>
        </div>
      </div>
    </div>
  );
}

export function GroupDetail() {
  const { id } = useParams();
  const { token } = useQuanta();
  const [group, setGroup] = useState(() => readGroups().find((item) => item.id === id) ?? null);
  const [description, setDescription] = useState("Dinner");
  const [amount, setAmount] = useState("90");
  const [paidBy, setPaidBy] = useState(group?.members[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [shareLinks, setShareLinks] = useState<Record<string, string>>({});
  const [groupLink, setGroupLink] = useState<string | null>(null);

  const expenses = useMemo(() => {
    if (!group || !token) return [];
    return group.expenses.map((expense) => ({
      ...expense,
      amount: parseUnits(expense.amount, token.decimals),
    }));
  }, [group, token]);

  const nets = useMemo(() => (group ? computeNets(group.members, expenses) : []), [group, expenses]);
  const legs = useMemo(() => minimizeTransfers(nets), [nets]);

  if (!group) {
    return (
      <EmptyState
        title="Group not found"
        body="This group is not saved on this device."
        action={
          <Link to="/app/groups" className="btn btn-ghost">
            Back to groups
          </Link>
        }
      />
    );
  }

  function persist(next: GroupRecord) {
    upsertGroup(next);
    setGroup(next);
  }

  function addExpense() {
    try {
      if (!group) throw new Error("Group not found.");
      if (!token) throw new Error("Network details are still loading.");
      parseUnits(amount, token.decimals);
      persist({
        ...group,
        expenses: [
          ...group.expenses,
          {
            id: uid("e"),
            description,
            amount: amount.replace(/,/g, ""),
            paidBy: paidBy || group.members[0].id,
            sharedBy: group.members.map((member) => member.id),
          },
        ],
      });
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  async function makeGroupLink() {
    if (!group) return;
    const fragment = await encodeFragment(group);
    const url = `${window.location.origin}/settle/${group.id}#d=${fragment}`;
    setGroupLink(url);
  }

  async function makePersonalLinks() {
    if (!group) return;
    const next: Record<string, string> = {};
    for (const member of group.members) {
      const outgoing = legs.filter((leg) => leg.from === member.id);
      const fragment = await encodeFragment({
        groupId: group.id,
        groupName: group.name,
        member,
        outgoing: outgoing.map((leg) => ({
          ...leg,
          amount: leg.amount.toString(),
          toName: group.members.find((item) => item.id === leg.to)?.name,
          toAddress: group.members.find((item) => item.id === leg.to)?.payAddress,
        })),
      });
      next[member.id] = `${window.location.origin}/settle/${group.id}?person=${member.id}#d=${fragment}`;
    }
    setShareLinks(next);
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{group.name}</h1>
          <p className="muted">Expenses stay in this browser and in the encrypted link you share.</p>
        </div>
        <div className="row">
          <button className="btn btn-ghost" onClick={() => void makeGroupLink()}>
            Create group link
          </button>
          <button className="btn btn-primary" onClick={() => void makePersonalLinks()}>
            Create settle-up links
          </button>
        </div>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      {groupLink ? (
        <div className="card stack" style={{ marginBottom: 16 }}>
          <div className="muted">Group link</div>
          <div className="addr">{groupLink}</div>
          <CopyButton value={groupLink} label="Copy group link" />
        </div>
      ) : null}
      <div className="grid-2">
        <div className="card">
          <h3>Members</h3>
          <div className="list">
            {group.members.map((member) => (
              <div className="list-item" key={member.id}>
                <div className="person">
                  <Avatar name={member.name} />
                  <strong>{member.name}</strong>
                </div>
                <AddressLine value={member.payAddress} />
              </div>
            ))}
          </div>
        </div>
        <div className="card stack">
          <h3>Add an expense</h3>
          <div className="field">
            <label>What was it</label>
            <input value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <AmountField
            label="Amount"
            value={amount}
            onChange={setAmount}
            suffix={token?.symbol ?? "USDT"}
          />
          <div className="field">
            <label>Paid by</label>
            <select value={paidBy} onChange={(event) => setPaidBy(event.target.value)}>
              {group.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary" onClick={addExpense}>
            Record expense
          </button>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Expenses</h3>
        {group.expenses.length === 0 ? (
          <p className="muted">No expenses yet. Add the first shared cost to see who owes whom.</p>
        ) : (
          <div className="list">
            {group.expenses.map((expense) => (
              <div className="list-item" key={expense.id}>
                <div className="person">
                  <Avatar name={group.members.find((member) => member.id === expense.paidBy)?.name ?? "Paid"} />
                  <div>
                    <strong>{expense.description}</strong>
                    <div className="muted">
                      Paid by {group.members.find((member) => member.id === expense.paidBy)?.name}
                    </div>
                  </div>
                </div>
                <span className="mono">
                  {token ? formatToken(parseUnits(expense.amount, token.decimals), token.decimals, token.symbol) : expense.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Who owes whom</h3>
        {legs.length === 0 ? (
          <p className="muted">Everyone is settled, or there are no expenses yet.</p>
        ) : (
          <div className="list">
            {legs.map((leg, index) => {
              const from = group.members.find((member) => member.id === leg.from);
              const to = group.members.find((member) => member.id === leg.to);
              return (
                <div className="list-item" key={`${leg.from}-${leg.to}-${index}`}>
                  <div className="person">
                    <Avatar name={from?.name ?? "Member"} />
                    <span>
                      {from?.name} pays {to?.name}
                    </span>
                  </div>
                  <span className="mono">
                    {token ? formatToken(leg.amount, token.decimals, token.symbol) : leg.amount.toString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {Object.keys(shareLinks).length > 0 ? (
          <div className="stack" style={{ marginTop: 16 }}>
            {group.members.map((member) =>
              shareLinks[member.id] ? (
                <div className="list-item" key={member.id}>
                  <div className="person">
                    <Avatar name={member.name} />
                    <div>
                      <strong>{member.name}</strong>
                      <div className="addr">{shareLinks[member.id]}</div>
                    </div>
                  </div>
                  <div className="row">
                    <CopyButton value={shareLinks[member.id]} />
                    <a className="btn btn-ghost btn-small" href={shareLinks[member.id]}>
                      Open
                    </a>
                  </div>
                </div>
              ) : null,
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
