const ResourceRequest = require('../models/ResourceRequest');
const CloudService = require('../models/CloudService');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');

async function getBudgetContext(requestEstimate = 0) {
  const now = new Date();
  const month = now.getUTCMonth() + 1;
  const year = now.getUTCFullYear();
  const [budget, actualByRequest, approvedRequests] = await Promise.all([
    Budget.findOne({ month, year }),
    Expense.aggregate([
      { $match: { billingMonth: month, billingYear: year } },
      { $group: { _id: '$resourceRequest', amount: { $sum: '$amount' } } }
    ]),
    ResourceRequest.find({ status: 'Approved' }).select('_id estimatedMonthlyCost')
  ]);
  const actualMap = new Map(actualByRequest.map(row => [String(row._id || ''), row.amount]));
  const unlinkedActual = actualMap.get('') || 0;
  const approvedCommitments = approvedRequests.reduce((sum, item) => {
    const actual = actualMap.get(String(item._id)) || 0;
    return sum + Math.max(item.estimatedMonthlyCost, actual);
  }, 0);
  const projectedBeforeApproval = unlinkedActual + approvedCommitments;
  const projectedAfterApproval = projectedBeforeApproval + requestEstimate;
  const budgetAmount = budget?.amount || 0;
  return {
    month,
    year,
    budgetAmount,
    actualSpending: actualByRequest.reduce((sum, row) => sum + row.amount, 0),
    approvedCommitments,
    projectedBeforeApproval,
    projectedAfterApproval,
    availableBeforeApproval: budgetAmount - projectedBeforeApproval,
    hasBudget: Boolean(budget),
    exceeded: !budget || projectedAfterApproval > budgetAmount
  };
}

exports.listRequests = async (req, res) => {
  const filter = req.user.role === 'Admin' ? {} : { requestedBy: req.user._id };
  if (['Pending', 'Approved', 'Rejected'].includes(req.query.status)) filter.status = req.query.status;
  const [items, budgetContext] = await Promise.all([
    ResourceRequest.find(filter)
      .populate('service', 'provider serviceName')
      .populate('requestedBy', 'name email department')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 }),
    req.user.role === 'Admin' ? getBudgetContext() : Promise.resolve(null)
  ]);
  res.json({ items, budgetContext });
};

exports.createRequest = async (req, res) => {
  const { service: serviceId, estimatedMonthlyCost, justification } = req.body;
  if (!serviceId || !justification || !Number.isFinite(Number(estimatedMonthlyCost)) || Number(estimatedMonthlyCost) <= 0)
    return res.status(400).json({ message: 'Choose a service, enter a positive monthly estimate, and explain the business need' });
  if (String(justification).trim().length < 8)
    return res.status(400).json({ message: 'Please provide at least 8 characters of business justification' });
  const service = await CloudService.findOne({ _id: serviceId, status: 'active' });
  if (!service) return res.status(400).json({ message: 'Choose an active cloud service' });
  const resourceRequest = await ResourceRequest.create({
    provider: service.provider,
    service: service._id,
    estimatedMonthlyCost: Number(estimatedMonthlyCost),
    department: req.user.department || 'Engineering',
    justification: String(justification).trim(),
    requestedBy: req.user._id
  });
  await resourceRequest.populate([
    { path: 'service', select: 'provider serviceName' },
    { path: 'requestedBy', select: 'name email department' }
  ]);
  res.status(201).json(resourceRequest);
};

exports.reviewRequest = async (req, res) => {
  const { status, reviewNote = '', budgetOverride = false } = req.body;
  if (!['Approved', 'Rejected'].includes(status))
    return res.status(400).json({ message: 'Status must be Approved or Rejected' });
  if (status === 'Rejected' && String(reviewNote).trim().length < 3)
    return res.status(400).json({ message: 'Add a short reason when rejecting a request' });

  const existing = await ResourceRequest.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: 'Resource request not found' });
  if (existing.status !== 'Pending') return res.status(409).json({ message: 'This request has already been reviewed' });

  const budgetSnapshot = status === 'Approved'
    ? await getBudgetContext(existing.estimatedMonthlyCost)
    : null;
  if (status === 'Approved' && budgetSnapshot.exceeded && budgetOverride !== true) {
    return res.status(409).json({
      message: budgetSnapshot.hasBudget
        ? 'This approval would exceed the available monthly budget. Confirm the override to continue.'
        : 'No budget is configured for this month. Confirm the approval override to continue.',
      budgetContext: budgetSnapshot,
      requiresOverride: true
    });
  }

  const update = {
    status,
    reviewNote: String(reviewNote).trim(),
    reviewedBy: req.user._id,
    reviewedAt: new Date(),
    ...(budgetSnapshot ? {
      budgetSnapshot: {
        month: budgetSnapshot.month,
        year: budgetSnapshot.year,
        budgetAmount: budgetSnapshot.budgetAmount,
        projectedBeforeApproval: budgetSnapshot.projectedBeforeApproval,
        projectedAfterApproval: budgetSnapshot.projectedAfterApproval,
        exceeded: budgetSnapshot.exceeded
      }
    } : {})
  };
  const resourceRequest = await ResourceRequest.findOneAndUpdate(
    { _id: existing._id, status: 'Pending' },
    { $set: update },
    { returnDocument: 'after', runValidators: true }
  )
    .populate('service', 'provider serviceName')
    .populate('requestedBy', 'name email department')
    .populate('reviewedBy', 'name');
  if (!resourceRequest) return res.status(409).json({ message: 'This request has already been reviewed' });
  res.json(resourceRequest);
};
