const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { parse } = require('csv-parse/sync');
const crypto = require('crypto');
const CloudService = require('../models/CloudService');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const Alert = require('../models/Alert');
const User = require('../models/User');
const ResourceRequest = require('../models/ResourceRequest');
const { recalculateAlert } = require('../utils/alerts');

const departmentExpenseFilter = user => user.role === 'Admin'
  ? {}
  : { department: user.department || 'Engineering' };

exports.getServices = async (req, res) => {
  const { search, provider, status } = req.query;
  const filter = {};
  if (provider) filter.provider = provider;
  if (status) filter.status = status;
  if (search) filter.serviceName = { $regex: search, $options: 'i' };
  res.json(await CloudService.find(filter).sort({ provider: 1, serviceName: 1 }));
};
exports.createService = async (req, res) => {
  try { res.status(201).json(await CloudService.create(req.body)); }
  catch (error) { res.status(400).json({ message: error.code === 11000 ? 'This provider/service already exists' : error.message }); }
};
exports.updateService = async (req, res) => {
  try { res.json(await CloudService.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })); }
  catch (error) { res.status(400).json({ message: error.message }); }
};

exports.getExpenses = async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const filter = departmentExpenseFilter(req.user);
  if (req.query.provider) filter.provider = req.query.provider;
  if (req.query.service) filter.service = req.query.service;
  if (req.query.month) filter.billingMonth = Number(req.query.month);
  if (req.query.year) filter.billingYear = Number(req.query.year);
  if (req.query.startDate || req.query.endDate) {
    filter.expenseDate = {};
    if (req.query.startDate) filter.expenseDate.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.expenseDate.$lte = new Date(`${req.query.endDate}T23:59:59.999Z`);
  }
  if (req.query.search) filter.description = { $regex: req.query.search, $options: 'i' };
  const [items, total] = await Promise.all([
    Expense.find(filter).populate('service', 'serviceName provider').populate('createdBy', 'name email department').populate('resourceRequest', 'status estimatedMonthlyCost department').sort({ expenseDate: -1 }).skip((page - 1) * limit).limit(limit),
    Expense.countDocuments(filter)
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
};
async function getApprovedRequest(requestId, user, service) {
  if (!requestId) return null;
  const request = await ResourceRequest.findOne({ _id: requestId, status: 'Approved' });
  if (!request) throw new Error('Expenses can only be linked to an approved resource request');
  if (user.role !== 'Admin' && String(request.requestedBy) !== String(user._id))
    throw new Error('You can only link expenses to your own approved requests');
  if (String(request.service) !== String(service._id))
    throw new Error('The selected service does not match the approved resource request');
  return request;
}
exports.createExpense = async (req, res) => {
  const service = await CloudService.findOne({ _id: req.body.service, status: 'active' });
  if (!service) return res.status(400).json({ message: 'Only active cloud services can be selected' });
  if (!Number.isFinite(Number(req.body.amount)) || Number(req.body.amount) <= 0) return res.status(400).json({ message: 'Amount must be greater than zero' });
  const date = new Date(req.body.expenseDate);
  if (Number.isNaN(date.getTime())) return res.status(400).json({ message: 'Valid expense date is required' });
  let resourceRequest;
  try {
    resourceRequest = await getApprovedRequest(req.body.resourceRequest, req.user, service);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
  const department = resourceRequest?.department || (
    req.user.role === 'Admin' && req.body.department
      ? String(req.body.department).trim()
      : req.user.department || 'Engineering'
  );
  if (!department || department.length > 80) return res.status(400).json({ message: 'Department must be between 1 and 80 characters' });
  const expense = await Expense.create({
    provider: service.provider, service: service._id, amount: Number(req.body.amount), currency: 'INR',
    expenseDate: date, billingMonth: date.getUTCMonth() + 1, billingYear: date.getUTCFullYear(),
    billingPeriod: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`,
    description: req.body.description || '', department, resourceRequest: resourceRequest?._id || null,
    createdBy: req.user._id, source: 'Manual'
  });
  await recalculateAlert(expense.billingMonth, expense.billingYear);
  res.status(201).json(expense);
};
exports.updateExpense = async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  if (req.user.role !== 'Admin' && (expense.source !== 'Manual' || String(expense.createdBy) !== String(req.user._id)))
    return res.status(403).json({ message: 'You can only edit your own manually created expenses' });
  if (req.body.amount !== undefined && (!Number.isFinite(Number(req.body.amount)) || Number(req.body.amount) <= 0))
    return res.status(400).json({ message: 'Amount must be greater than zero' });
  const serviceChanged = Boolean(req.body.service);
  if (serviceChanged) {
    const service = await CloudService.findOne({ _id: req.body.service, status: 'active' });
    if (!service) return res.status(400).json({ message: 'Only active cloud services can be selected' });
    expense.provider = service.provider;
    expense.service = service._id;
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'resourceRequest') || (serviceChanged && expense.resourceRequest)) {
    let resourceRequest;
    try {
      const requestId = Object.prototype.hasOwnProperty.call(req.body, 'resourceRequest')
        ? req.body.resourceRequest
        : expense.resourceRequest;
      resourceRequest = await getApprovedRequest(requestId, req.user, await CloudService.findById(expense.service));
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
    expense.resourceRequest = resourceRequest?._id || null;
    expense.department = resourceRequest?.department || (
      req.user.role === 'Admin' && req.body.department
        ? String(req.body.department).trim()
        : req.user.department || 'Engineering'
    );
  } else if (req.user.role === 'Admin' && req.body.department && !expense.resourceRequest) {
    expense.department = String(req.body.department).trim();
  }
  const oldMonth = expense.billingMonth, oldYear = expense.billingYear;
  const date = req.body.expenseDate ? new Date(req.body.expenseDate) : expense.expenseDate;
  Object.assign(expense, {
    ...(req.body.service && { service: req.body.service }),
    ...(req.body.amount && { amount: Number(req.body.amount) }),
    ...(req.body.description !== undefined && { description: req.body.description }),
    expenseDate: date,
    billingMonth: date.getUTCMonth() + 1,
    billingYear: date.getUTCFullYear(),
    billingPeriod: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
  });
  await expense.save();
  await recalculateAlert(oldMonth, oldYear);
  if (oldMonth !== expense.billingMonth || oldYear !== expense.billingYear)
    await recalculateAlert(expense.billingMonth, expense.billingYear);
  res.json(expense);
};
exports.deleteExpense = async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  await expense.deleteOne();
  await recalculateAlert(expense.billingMonth, expense.billingYear);
  res.json({ message: 'Expense deleted' });
};

exports.getBudgets = async (req, res) => {
  const budgets = await Budget.find().sort({ year: -1, month: -1 });
  const result = [];
  for (const budget of budgets) {
    const [spending] = await Expense.aggregate([
      { $match: { billingMonth: budget.month, billingYear: budget.year } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const total = spending?.total || 0;
    result.push({ ...budget.toObject(), spending: total, remaining: budget.amount - total, utilization: (total / budget.amount) * 100 });
  }
  res.json(result);
};
exports.upsertBudget = async (req, res) => {
  const { month, year, amount } = req.body;
  if (!month || !year || Number(amount) <= 0) return res.status(400).json({ message: 'Month, year and a positive budget amount are required' });
  const budget = req.params.id
    ? await Budget.findByIdAndUpdate(req.params.id, { amount: Number(amount), updatedBy: req.user._id }, { new: true, runValidators: true })
    : await Budget.findOneAndUpdate({ month, year }, { amount: Number(amount), updatedBy: req.user._id }, { upsert: true, new: true, runValidators: true });
  await recalculateAlert(budget.month, budget.year);
  res.status(req.params.id ? 200 : 201).json(budget);
};
exports.getAlerts = async (req, res) => res.json(await Alert.find().sort({ year: -1, month: -1 }));
exports.updateAlert = async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) return res.status(404).json({ message: 'Alert not found' });
  if (typeof req.body.acknowledged === 'boolean') alert.acknowledged = req.body.acknowledged;
  if (req.body.status && ['Active', 'Resolved'].includes(req.body.status)) {
    alert.status = req.body.status;
    alert.resolvedAt = req.body.status === 'Resolved' ? new Date() : null;
  }
  await alert.save();
  res.json(alert);
};

exports.getDashboard = async (req, res) => {
  const month = Number(req.query.month) || new Date().getUTCMonth() + 1;
  const year = Number(req.query.year) || new Date().getUTCFullYear();
  const match = { ...departmentExpenseFilter(req.user), billingMonth: month, billingYear: year };
  const budget = await Budget.findOne({ month, year });
  const [spendingRows, providerRows, serviceRows, recent, alert, monthlyTrend] = await Promise.all([
    Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: match }, { $group: { _id: '$provider', amount: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: match }, { $group: { _id: '$service', amount: { $sum: '$amount' } } }]),
    Expense.find(match).populate('service', 'serviceName').populate('createdBy', 'name').sort({ expenseDate: -1 }).limit(6),
    Alert.findOne({ month, year }),
    Expense.aggregate([
      { $match: { billingYear: year } },
      { $group: { _id: '$billingMonth', amount: { $sum: '$amount' } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  const serviceIds = serviceRows.map(row => row._id);
  const services = await CloudService.find({ _id: { $in: serviceIds } });
  const namedServices = serviceRows.map(row => ({ name: services.find(s => String(s._id) === String(row._id))?.serviceName || 'Unknown', amount: row.amount }));
  const spending = spendingRows[0]?.total || 0;
  const budgetAmount = budget?.amount || 0;
  let roleDashboard;
  if (req.user.role === 'Admin') {
    const [pendingRequests, approvedRequests, departmentRows, budgetExceededAlerts] = await Promise.all([
      ResourceRequest.countDocuments({ status: 'Pending' }),
      ResourceRequest.aggregate([
        { $match: { status: 'Approved' } },
        { $group: { _id: null, count: { $sum: 1 }, estimate: { $sum: '$estimatedMonthlyCost' } } }
      ]),
      Expense.aggregate([
        { $match: match },
        { $group: { _id: { $ifNull: ['$department', 'Unassigned'] }, amount: { $sum: '$amount' } } },
        { $sort: { amount: -1 } }
      ]),
      Alert.countDocuments({ month, year, level: 'Exceeded', status: 'Active' })
    ]);
    roleDashboard = {
      pendingRequests,
      approvedResources: approvedRequests[0]?.count || 0,
      approvedMonthlyEstimate: approvedRequests[0]?.estimate || 0,
      departmentSpending: departmentRows.map(row => ({ department: row._id, amount: row.amount })),
      budgetExceededAlerts
    };
  } else {
    const [myRequests, myRequestCount, myPendingRequestCount, myApprovedResources, departmentExpenses, departmentExpenseTotal] = await Promise.all([
      ResourceRequest.find({ requestedBy: req.user._id }).populate('service', 'provider serviceName').sort({ createdAt: -1 }).limit(6),
      ResourceRequest.countDocuments({ requestedBy: req.user._id }),
      ResourceRequest.countDocuments({ requestedBy: req.user._id, status: 'Pending' }),
      ResourceRequest.find({ requestedBy: req.user._id, status: 'Approved' }).populate('service', 'provider serviceName').sort({ reviewedAt: -1 }),
      Expense.find(match).populate('service', 'serviceName provider').populate('resourceRequest', 'estimatedMonthlyCost status').sort({ expenseDate: -1 }).limit(6),
      Expense.aggregate([
        { $match: match },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);
    roleDashboard = {
      myRequests,
      myRequestCount,
      myPendingRequestCount,
      myApprovedResources,
      estimatedMonthlyCost: myApprovedResources.reduce((sum, item) => sum + item.estimatedMonthlyCost, 0),
      departmentExpenseHistory: departmentExpenses,
      departmentMonthlyExpenseTotal: departmentExpenseTotal[0]?.total || 0
    };
  }
  res.json({
    month, year, totalSpending: spending, monthlyBudget: budgetAmount,
    remainingBudget: budgetAmount - spending, utilization: budgetAmount ? (spending / budgetAmount) * 100 : 0,
    providerSpending: providerRows.map(r => ({ name: r._id, amount: r.amount })),
    serviceSpending: namedServices,
    recentExpenses: recent,
    alert,
    monthlyTrend: Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      name: new Date(year, index, 1).toLocaleString('en-IN', { month: 'short' }),
      amount: monthlyTrend.find(row => row._id === index + 1)?.amount || 0
    })),
    activeAlerts: await Alert.find({ status: 'Active' }).sort({ year: -1, month: -1 }).limit(5),
    roleDashboard
  });
};

exports.getReports = async (req, res) => {
  const month = req.query.month ? Number(req.query.month) : null;
  const year = req.query.year ? Number(req.query.year) : new Date().getUTCFullYear();
  const match = { ...departmentExpenseFilter(req.user), billingYear: year, ...(month ? { billingMonth: month } : {}) };
  if (req.query.provider) match.provider = req.query.provider;
  if (req.query.service) match.service = req.query.service;
  if (req.query.startDate || req.query.endDate) {
    match.expenseDate = {};
    if (req.query.startDate) match.expenseDate.$gte = new Date(req.query.startDate);
    if (req.query.endDate) match.expenseDate.$lte = new Date(`${req.query.endDate}T23:59:59.999Z`);
  }
  const [expenses, provider, monthly, budgets] = await Promise.all([
    Expense.find(match).populate('service', 'serviceName provider').populate('createdBy', 'name').sort({ expenseDate: -1 }),
    Expense.aggregate([{ $match: match }, { $group: { _id: '$provider', amount: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: { ...departmentExpenseFilter(req.user), billingYear: year } }, { $group: { _id: '$billingMonth', amount: { $sum: '$amount' } } }, { $sort: { _id: 1 } }]),
    Budget.find({ year }).sort({ month: 1 })
  ]);
  res.json({ expenses, provider: provider.map(r => ({ name: r._id, amount: r.amount })), monthly: monthly.map(r => ({ month: r._id, amount: r.amount })), budgets });
};

exports.getUsers = async (req, res) => res.json(await User.find().sort({ createdAt: -1 }).select('-password'));
exports.createUser = async (req, res) => {
  const { name, email, password, role = 'Developer', department = 'Engineering', active = true } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  if (!['Admin', 'Developer'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
  try {
    const user = await User.create({ name, email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 12), role, department: String(department).trim(), active });
    res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, active: user.active });
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Email already exists' : error.message });
  }
};
exports.updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const removingAdmin = user.role === 'Admin' &&
    ((req.body.active === false) || (req.body.role && req.body.role !== 'Admin'));
  if (removingAdmin) {
    const activeAdmins = await User.countDocuments({ role: 'Admin', active: true });
    if (activeAdmins <= 1) return res.status(400).json({ message: 'Cannot deactivate the last active admin' });
  }
  if (req.body.password) {
    if (req.body.password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    user.password = await bcrypt.hash(req.body.password, 12);
  }
  if (req.body.name) user.name = req.body.name;
  if (req.body.email) user.email = req.body.email.toLowerCase().trim();
  if (req.body.role) user.role = req.body.role;
  if (req.body.department !== undefined) user.department = String(req.body.department).trim();
  if (typeof req.body.active === 'boolean') user.active = req.body.active;
  await user.save();
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, active: user.active });
};
exports.updateProfile = async (req, res) => {
  if (req.body.password) {
    if (req.body.password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (!req.body.currentPassword) return res.status(400).json({ message: 'Current password is required' });
    const withPassword = await User.findById(req.user._id).select('+password');
    if (!(await bcrypt.compare(req.body.currentPassword, withPassword.password)))
      return res.status(400).json({ message: 'Current password is incorrect' });
    req.user.password = await bcrypt.hash(req.body.password, 12);
  }
  if (req.body.name) req.user.name = req.body.name;
  await req.user.save();
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, department: req.user.department });
};

const importSessions = new Map();

exports.previewImport = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'CSV file is required' });
  if (req.file.size > 2 * 1024 * 1024) return res.status(400).json({ message: 'CSV file exceeds the 2 MB limit' });
  const hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
  let rows;
  try {
    rows = parse(req.file.buffer.toString('utf8'), { columns: true, skip_empty_lines: true, trim: true });
  } catch (error) {
    return res.status(400).json({ message: `Invalid CSV: ${error.message}` });
  }
  const required = ['provider', 'serviceName', 'amount', 'expenseDate', 'description'];
  if (rows.length === 0) return res.status(400).json({ message: 'CSV has no data rows' });
  const firstKeys = Object.keys(rows[0]);
  if (required.some(key => !firstKeys.includes(key)))
    return res.status(400).json({ message: 'CSV must contain provider, serviceName, amount, expenseDate and description columns' });
  const services = await CloudService.find({ status: 'active' });
  const validServices = new Map(services.map(s => [`${s.provider}|${s.serviceName.toLowerCase()}`, s]));
  const preview = rows.map((row, index) => {
    const errors = [];
    const provider = String(row.provider || '').trim();
    const serviceName = String(row.serviceName || '').trim();
    const amount = Number(row.amount);
    const date = new Date(row.expenseDate);
    if (!provider || !serviceName || !row.amount || !row.expenseDate) errors.push('Required fields cannot be empty');
    if (!['AWS', 'Azure', 'GCP'].includes(provider)) errors.push('Invalid provider');
    if (!Number.isFinite(amount) || amount <= 0) errors.push('Amount must be positive');
    if (Number.isNaN(date.getTime()) || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.expenseDate)))
      errors.push('expenseDate must be a valid YYYY-MM-DD date');
    const service = validServices.get(`${provider}|${serviceName.toLowerCase()}`);
    if (!service) errors.push('Provider and service must match an active cloud service');
    return { row: index + 1, provider, serviceName, amount, expenseDate: row.expenseDate, description: row.description || '', valid: errors.length === 0, errors };
  });
  const failed = preview.filter(row => !row.valid);
  const duplicate = [...importSessions.values()].some(session => session.hash === hash);
  const previouslyImported = await Expense.exists({ importFileHash: hash });
  const duplicateFile = duplicate || Boolean(previouslyImported);
  const importId = crypto.randomUUID();
  importSessions.set(importId, { hash, rows: preview, expiresAt: Date.now() + 30 * 60 * 1000 });
  res.json({ importId, duplicate: duplicateFile, importedCount: preview.length - failed.length, failedCount: failed.length, rows: preview, failedRows: failed });
};

exports.confirmImport = async (req, res) => {
  const session = importSessions.get(req.body.importId);
  if (!session) return res.status(400).json({ message: 'Import preview expired or not found. Upload the CSV again.' });
  if (Date.now() > session.expiresAt) {
    importSessions.delete(req.body.importId);
    return res.status(400).json({ message: 'Import preview expired. Upload the CSV again.' });
  }
  const failed = session.rows.filter(row => !row.valid);
  if (failed.length) return res.status(400).json({ message: 'Fix all row validation errors before importing', failedRows: failed });
  if (await Expense.exists({ importFileHash: session.hash }))
    return res.status(409).json({ message: 'This CSV file has already been imported' });
  const services = await CloudService.find({ status: 'active' });
  const serviceMap = new Map(services.map(s => [`${s.provider}|${s.serviceName.toLowerCase()}`, s]));
  const sessionDb = await mongoose.startSession();
  const inserted = [];
  try {
    await sessionDb.withTransaction(async () => {
      for (const row of session.rows) {
        const date = new Date(row.expenseDate);
        const service = serviceMap.get(`${row.provider}|${row.serviceName.toLowerCase()}`);
        inserted.push(await Expense.create([{
          provider: row.provider, service: service._id, amount: row.amount, currency: 'INR',
          expenseDate: date, billingMonth: date.getUTCMonth() + 1, billingYear: date.getUTCFullYear(),
            billingPeriod: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`,
            description: row.description, department: 'Unassigned', createdBy: req.user._id, source: 'CSV',
            importBatchId: req.body.importId, importFileHash: session.hash
        }], { session: sessionDb }));
      }
    });
  } catch (error) {
    return res.status(500).json({ message: `Import rolled back: ${error.message}` });
  } finally {
    await sessionDb.endSession();
  }
  const months = new Map();
  for (const row of session.rows) {
    const date = new Date(row.expenseDate);
    months.set(`${date.getUTCMonth() + 1}-${date.getUTCFullYear()}`, true);
  }
  for (const key of months.keys()) {
    const [month, year] = key.split('-').map(Number);
    await recalculateAlert(month, year);
  }
  importSessions.delete(req.body.importId);
  res.json({ message: 'CSV import completed', importedRows: inserted.length, failedRows: [] });
};
