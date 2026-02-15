import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Inline schemas to avoid import issues with relative paths
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
}, { timestamps: true });

const locationSchema = new mongoose.Schema({
  address: String, city: String, state: String, zipCode: String,
  country: { type: String, default: 'USA' },
}, { _id: false });

const dimensionsSchema = new mongoose.Schema({
  length: Number, width: Number, height: Number,
}, { _id: false });

const shipmentSchema = new mongoose.Schema({
  trackingNumber: { type: String, required: true, unique: true },
  shipperName: { type: String, required: true },
  shipperContact: String,
  carrierName: String,
  pickupLocation: locationSchema,
  deliveryLocation: locationSchema,
  status: String,
  priority: String,
  shipmentType: String,
  weight: Number,
  dimensions: dimensionsSchema,
  rate: Number,
  estimatedDelivery: Date,
  actualDelivery: Date,
  isFlagged: { type: Boolean, default: false },
  flagReason: String,
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Shipment = mongoose.model('Shipment', shipmentSchema);

// --- Seed data ---
const carriers = ['FedEx', 'UPS', 'DHL', 'XPO Logistics', 'Old Dominion', 'Saia', 'Estes Express'];
const statuses = ['Pending', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Delayed', 'Cancelled'];
const priorities = ['Standard', 'Express', 'Overnight'];
const shipmentTypes = ['LTL', 'FTL', 'Parcel', 'Freight'];

const cities = [
  { city: 'New York', state: 'NY', zipCode: '10001' },
  { city: 'Los Angeles', state: 'CA', zipCode: '90001' },
  { city: 'Chicago', state: 'IL', zipCode: '60601' },
  { city: 'Houston', state: 'TX', zipCode: '77001' },
  { city: 'Phoenix', state: 'AZ', zipCode: '85001' },
  { city: 'Philadelphia', state: 'PA', zipCode: '19101' },
  { city: 'San Antonio', state: 'TX', zipCode: '78201' },
  { city: 'San Diego', state: 'CA', zipCode: '92101' },
  { city: 'Dallas', state: 'TX', zipCode: '75201' },
  { city: 'San Jose', state: 'CA', zipCode: '95101' },
  { city: 'Austin', state: 'TX', zipCode: '73301' },
  { city: 'Jacksonville', state: 'FL', zipCode: '32099' },
  { city: 'Fort Worth', state: 'TX', zipCode: '76101' },
  { city: 'Columbus', state: 'OH', zipCode: '43004' },
  { city: 'Charlotte', state: 'NC', zipCode: '28201' },
  { city: 'Indianapolis', state: 'IN', zipCode: '46201' },
  { city: 'Seattle', state: 'WA', zipCode: '98101' },
  { city: 'Denver', state: 'CO', zipCode: '80201' },
  { city: 'Nashville', state: 'TN', zipCode: '37201' },
  { city: 'Atlanta', state: 'GA', zipCode: '30301' },
  { city: 'Miami', state: 'FL', zipCode: '33101' },
  { city: 'Portland', state: 'OR', zipCode: '97201' },
  { city: 'Las Vegas', state: 'NV', zipCode: '89101' },
  { city: 'Memphis', state: 'TN', zipCode: '38101' },
  { city: 'Baltimore', state: 'MD', zipCode: '21201' },
];

const shippers = [
  'Acme Industries', 'Global Trade Co.', 'Pacific Supplies', 'Eastern Logistics',
  'MidWest Manufacturing', 'SunBelt Distributors', 'Northern Textiles',
  'TechParts Inc.', 'FreshGoods LLC', 'Atlas Freight Co.',
  'Summit Materials', 'Coastal Imports', 'Prairie Foods',
  'Metro Electronics', 'Valley Produce',
];

const streetAddresses = [
  '123 Main St', '456 Oak Ave', '789 Industrial Blvd', '321 Commerce Dr',
  '555 Warehouse Rd', '100 Shipping Lane', '250 Logistics Way',
  '800 Distribution Pkwy', '1500 Trade Center', '77 Freight Ave',
];

const flagReasons = [
  'Damaged packaging reported', 'Address verification needed', 'Customs hold',
  'Weight discrepancy', 'Missing documentation', 'Customer complaint',
  'Delivery attempt failed', 'Insurance claim pending',
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randFloat(min, max) { return +(Math.random() * (max - min) + min).toFixed(2); }

function randomDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysAgo));
  d.setHours(rand(6, 20), rand(0, 59), 0, 0);
  return d;
}

function weightedStatus() {
  const r = Math.random();
  if (r < 0.40) return 'Delivered';
  if (r < 0.70) return 'In Transit';
  if (r < 0.85) return 'Pending';
  if (r < 0.95) return 'Out for Delivery';
  return 'Delayed';
}

function rateForType(type) {
  switch (type) {
    case 'Parcel': return randFloat(50, 500);
    case 'LTL': return randFloat(200, 2000);
    case 'FTL': return randFloat(1500, 6000);
    case 'Freight': return randFloat(2000, 8000);
    default: return randFloat(100, 3000);
  }
}

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Set MONGODB_URI environment variable');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  // Clear
  await User.deleteMany({});
  await Shipment.deleteMany({});
  console.log('Cleared existing data');

  // Users
  const adminPass = await bcrypt.hash('admin123', 10);
  const employeePass = await bcrypt.hash('employee123', 10);

  const admin = await User.create({
    email: 'admin@tms.com', password: adminPass,
    name: 'Admin User', role: 'admin',
  });

  await User.create({
    email: 'employee@tms.com', password: employeePass,
    name: 'John Employee', role: 'employee',
  });

  console.log('Created users: admin@tms.com / employee@tms.com');

  // Shipments
  const shipments = [];
  const usedTrackingNumbers = new Set();

  for (let i = 0; i < 75; i++) {
    let trackingNumber;
    do {
      trackingNumber = `TMS-2025-${String(rand(10000, 99999))}`;
    } while (usedTrackingNumbers.has(trackingNumber));
    usedTrackingNumbers.add(trackingNumber);

    const status = weightedStatus();
    const shipmentType = pick(shipmentTypes);
    const createdAt = randomDate(30);
    const estimatedDelivery = new Date(createdAt);
    estimatedDelivery.setDate(estimatedDelivery.getDate() + rand(1, 7));

    let actualDelivery = null;
    if (status === 'Delivered') {
      actualDelivery = new Date(estimatedDelivery);
      actualDelivery.setDate(actualDelivery.getDate() + rand(-1, 2));
    }

    const pickupCity = pick(cities);
    let deliveryCity = pick(cities);
    while (deliveryCity.city === pickupCity.city) deliveryCity = pick(cities);

    const shouldFlag = i < 8; // flag first ~8 shipments

    shipments.push({
      trackingNumber,
      shipperName: pick(shippers),
      shipperContact: `contact${i}@${pick(shippers).toLowerCase().replace(/[^a-z]/g, '')}.com`,
      carrierName: pick(carriers),
      pickupLocation: {
        address: pick(streetAddresses),
        ...pickupCity,
        country: 'USA',
      },
      deliveryLocation: {
        address: pick(streetAddresses),
        ...deliveryCity,
        country: 'USA',
      },
      status,
      priority: pick(priorities),
      shipmentType,
      weight: randFloat(5, 5000),
      dimensions: {
        length: rand(10, 120),
        width: rand(10, 80),
        height: rand(5, 60),
      },
      rate: rateForType(shipmentType),
      estimatedDelivery,
      actualDelivery,
      isFlagged: shouldFlag,
      flagReason: shouldFlag ? pick(flagReasons) : '',
      notes: i % 5 === 0 ? 'Handle with care - fragile contents' : '',
      createdBy: admin._id,
      createdAt,
      updatedAt: createdAt,
    });
  }

  await Shipment.insertMany(shipments);
  console.log(`Created ${shipments.length} shipments`);

  await mongoose.disconnect();
  console.log('Done!');
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
