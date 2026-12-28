// HTTP only: read the request, check its shape, call the service, send the answer.
import { Router } from 'express';
import * as groupService from '../services/groupService.js';
import {
  parseExpenseAmount,
  parseId,
  parseIdList,
  parseSettlementAmount,
  parseText,
} from '../lib/validation.js';

export const groupsRouter = Router();

// GET /groups: the groups I am in.
groupsRouter.get('/', async (req, res) => {
  res.json(await groupService.listGroups(req.userId));
});

// POST /groups: create a group. The creator comes from the token, not from the body,
// so nobody can create a group in someone else's name.
groupsRouter.post('/', async (req, res) => {
  const group = await groupService.createGroup({
    creatorId: req.userId,
    name: parseText(req.body?.name, 'Group name', 60),
    memberIds: parseIdList(req.body?.memberIds, 'memberIds'),
  });
  res.status(201).json(group);
});

// Every route below is about one group, so check membership once, here.
groupsRouter.use('/:id', async (req, res, next) => {
  req.groupId = parseId(req.params.id, 'Group id');
  req.memberIds = await groupService.requireMembership(req.groupId, req.userId);
  next();
});

// GET /groups/:id: everything the group page shows.
groupsRouter.get('/:id', async (req, res) => {
  res.json(await groupService.getGroupDetails(req.groupId));
});

// POST /groups/:id/expenses: add an expense.
groupsRouter.post('/:id/expenses', async (req, res) => {
  const expense = await groupService.addExpense({
    groupId: req.groupId,
    memberIds: req.memberIds,
    description: parseText(req.body?.description, 'Description', 100),
    amount: parseExpenseAmount(req.body?.amount),
    paidBy: parseId(req.body?.paidBy, 'paidBy'),
  });
  res.status(201).json(expense);
});

// POST /groups/:id/settlements: record that one member paid another back.
groupsRouter.post('/:id/settlements', async (req, res) => {
  const settlement = await groupService.addSettlement({
    groupId: req.groupId,
    memberIds: req.memberIds,
    from: parseId(req.body?.from, 'from'),
    to: parseId(req.body?.to, 'to'),
    amount: parseSettlementAmount(req.body?.amount),
  });
  res.status(201).json(settlement);
});
