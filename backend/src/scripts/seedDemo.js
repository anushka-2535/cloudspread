require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const connectDB = require('../config/db');
const User = require('../models/User');
const CloudService = require('../models/CloudService');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const { recalculateAlert } = require('../utils/alerts');

const monthlyTotals = [70000, 72000, 76000, 82000, 78000, 88000, 74000, 92000, 96000, 89000, 84000, 2800];
const serviceDefinitions = [
  ['AWS', 'EC2', 'Application compute instances'],
  ['AWS', 'S3', 'Object storage and backups'],
  ['AWS', 'RDS', 'Managed relational database'],
  ['Azure', 'Virtual Machines', 'Production application servers'],
  ['Azure', 'Blob Storage', 'Document and media storage'],
  ['GCP', 'Compute Engine', 'Analytics and batch compute'],
  ['GCP', 'Cloud Storage', 'Data lake and archive storage']
];

async function seedDemo() {
  await connectDB();
  const admin = await User.findOne({ role: 'Admin', active: true }).sort({ createdAt: 1 });
  if (!admin) throw new Error('Create an active Admin first with npm run seed');

  const services = new Map();
  for (const [provider, serviceName, description] of serviceDefinitions) {
    const service = await CloudService.findOneAndUpdate(
      { provider, serviceName },
      { $setOnInsert: { description, status: 'active' } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    services.set(`${provider}:${serviceName}`, service);
  }

  const year = new Date().getUTCFullYear();
  const serviceMix = [
    ['AWS', 'EC2', 0.42, 'Compute workloads', 'Engineering'],
    ['AWS', 'S3', 0.18, 'Storage and backups', 'Finance'],
    ['Azure', 'Virtual Machines', 0.24, 'Production application hosting', 'Product'],
    ['GCP', 'Compute Engine', 0.16, 'Analytics workloads', 'Data & Analytics']
  ];

  for (let month = 1; month <= 12; month += 1) {
    const budgetAmount = month === 12 ? 5000 : 100000;
    await Budget.updateOne(
      { month, year },
      { $setOnInsert: { month, year, amount: budgetAmount, updatedBy: admin._id } },
      { upsert: true }
    );

    for (let index = 0; index < serviceMix.length; index += 1) {
      const [provider, serviceName, share, description, department] = serviceMix[index];
      const amount = Math.round(monthlyTotals[month - 1] * share);
      const day = [5, 10, 15, 20][index];
      const date = new Date(Date.UTC(year, month - 1, day));
      const demoKey = `sample-${year}-${String(month).padStart(2, '0')}-${provider.toLowerCase()}-${serviceName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      await Expense.findOneAndUpdate(
        { demoKey },
        {
          $set: {
            provider,
            service: services.get(`${provider}:${serviceName}`)._id,
            amount,
            currency: 'INR',
            expenseDate: date,
            billingMonth: month,
            billingYear: year,
            billingPeriod: `${year}-${String(month).padStart(2, '0')}`,
            description,
            department,
            createdBy: admin._id,
            source: 'Manual',
            isDemo: true
          }
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
    }
    await recalculateAlert(month, year);
  }

  console.log(`Showcase records ready for ${year}: 7 services and 48 expense records across 12 months.`);
}

seedDemo()
  .catch(error => {
    console.error('Showcase data seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
