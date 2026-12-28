// Group rules and database access.
import { pool, withTransaction } from '../db/pool.js';
import { HttpError } from '../lib/httpError.js';
import { calculateBalances, splitEqually, suggestPayments } from '../lib/money.js';

// My groups, newest first, each with its members and my balance.
// The inner SELECT packs the members of each group into one list.
export async function listGroups(userId) {
  const { rows } = await pool.query(
    `SELECT g.id, g.name, g.created_at AS "createdAt",
            (SELECT json_agg(json_build_object('id', u.id, 'name', u.name) ORDER BY u.name)
               FROM group_members gm
               JOIN users u ON u.id = gm.user_id
              WHERE gm.group_id = g.id) AS members
       FROM groups g
       JOIN group_members me ON me.group_id = g.id AND me.user_id = $1
      ORDER BY g.created_at DESC`,
    [userId],
  );

  // Add my balance in each group, worked out the same way as on the group page.
  return Promise.all(
    rows.map(async (group) => {
      const { balances } = await loadLedger(pool, group.id, group.members.map((m) => m.id));
      return { ...group, balance: balances.get(userId) };
    }),
  );
}

// Creates the group and adds its members.
export async function createGroup({ creatorId, name, memberIds }) {
  // The Set adds the creator and removes duplicates.
  const uniqueIds = [...new Set([creatorId, ...memberIds])];
  if (uniqueIds.length < 2) {
    throw new HttpError(400, 'A group needs at least 2 members.');
  }

  const { rows: members } = await pool.query(
    'SELECT id, name FROM users WHERE id = ANY($1) ORDER BY name',
    [uniqueIds],
  );
  // We got back fewer users than we asked for, so at least one id is wrong.
  if (members.length !== uniqueIds.length) {
    throw new HttpError(400, 'One or more of the selected members do not exist.');
  }

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO groups (name, created_by) VALUES ($1, $2)
       RETURNING id, name, created_at AS "createdAt"`,
      [name, creatorId],
    );
    // unnest turns the list of ids into rows, so one query adds all the members.
    const group = rows[0];
    await client.query(
      'INSERT INTO group_members (group_id, user_id) SELECT $1, unnest($2::uuid[])',
      [group.id, uniqueIds],
    );
    return { ...group, members };
  });
}

// Returns the ids of the group's members, or throws if the user is not one of them.
export async function requireMembership(groupId, userId) {
  const { rows } = await pool.query(
    'SELECT user_id FROM group_members WHERE group_id = $1 ORDER BY user_id',
    [groupId],
  );
  if (rows.length === 0) {
    throw new HttpError(404, 'Group not found.');
  }
  const memberIds = rows.map((row) => row.user_id);
  if (!memberIds.includes(userId)) {
    throw new HttpError(403, 'You are not a member of this group.');
  }
  return memberIds;
}

// Saves an expense together with what each member owes for it.
export async function addExpense({ groupId, memberIds, description, amount, paidBy }) {
  if (!memberIds.includes(paidBy)) {
    throw new HttpError(400, 'paidBy must be a member of the group.');
  }
  const shares = splitEqually(amount, memberIds);

  // An expense without its shares would break the balances, so save both or neither.
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO expenses (group_id, description, amount, paid_by) VALUES ($1, $2, $3, $4)
       RETURNING id, description, amount, paid_by AS "paidBy", created_at AS "createdAt"`,
      [groupId, description, amount, paidBy],
    );
    const expense = rows[0];
    await client.query(
      `INSERT INTO expense_shares (expense_id, user_id, amount)
       SELECT $1, * FROM unnest($2::uuid[], $3::bigint[])`,
      [expense.id, shares.map((share) => share.userId), shares.map((share) => share.amount)],
    );
    return { ...expense, shares };
  });
}

// Everything the group page needs, in one answer.
export async function getGroupDetails(groupId) {
  const { rows: groups } = await pool.query(
    'SELECT id, name, created_at AS "createdAt" FROM groups WHERE id = $1',
    [groupId],
  );
  const { rows: members } = await pool.query(
    `SELECT u.id, u.name
       FROM group_members gm JOIN users u ON u.id = gm.user_id
      WHERE gm.group_id = $1 ORDER BY u.name`,
    [groupId],
  );
  const { expenses, settlements, balances } = await loadLedger(pool, groupId, members.map((m) => m.id));

  return {
    ...groups[0],
    members: members.map((member) => ({ ...member, balance: balances.get(member.id) })),
    expenses,
    settlements,
    suggestedPayments: suggestPayments(balances),
  };
}

// Records that `from` gave money to `to`.
export async function addSettlement({ groupId, memberIds, from, to, amount }) {
  if (!memberIds.includes(from) || !memberIds.includes(to)) {
    throw new HttpError(400, 'Both people must be members of the group.');
  }
  if (from === to) {
    throw new HttpError(400, 'A member cannot pay themselves.');
  }

  return withTransaction(async (client) => {
    // Lock the group row, so two payments sent at the same moment are checked one
    // after the other. Otherwise both could pass the check and pay a debt twice.
    await client.query('SELECT id FROM groups WHERE id = $1 FOR UPDATE', [groupId]);

    const { balances } = await loadLedger(client, groupId, memberIds);
    // Not more than the payer owes, and not more than the receiver should get.
    const mostAllowed = Math.min(-balances.get(from), balances.get(to));
    if (mostAllowed <= 0) {
      throw new HttpError(400, 'There is nothing to settle in this direction.');
    }
    if (amount > mostAllowed) {
      const limit = (mostAllowed / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });
      throw new HttpError(400, `This payment can be at most ₹${limit}.`);
    }

    const { rows } = await client.query(
      `INSERT INTO settlements (group_id, from_user, to_user, amount) VALUES ($1, $2, $3, $4)
       RETURNING id, from_user AS "from", to_user AS "to", amount, created_at AS "createdAt"`,
      [groupId, from, to, amount],
    );
    return rows[0];
  });
}

// Loads everything that affects balances and works the balances out from it.
// `db` is the pool, or the client of a running transaction.
async function loadLedger(db, groupId, memberIds) {
  const { rows: expenses } = await db.query(
    `SELECT e.id, e.description, e.amount, e.paid_by AS "paidBy", e.created_at AS "createdAt",
            (SELECT json_agg(json_build_object('userId', s.user_id, 'amount', s.amount) ORDER BY s.user_id)
               FROM expense_shares s
              WHERE s.expense_id = e.id) AS shares
       FROM expenses e
      WHERE e.group_id = $1
      ORDER BY e.created_at DESC, e.id`,
    [groupId],
  );
  const { rows: settlements } = await db.query(
    `SELECT id, from_user AS "from", to_user AS "to", amount, created_at AS "createdAt"
       FROM settlements
      WHERE group_id = $1
      ORDER BY created_at DESC, id`,
    [groupId],
  );
  return { expenses, settlements, balances: calculateBalances(memberIds, expenses, settlements) };
}
