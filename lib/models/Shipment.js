import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  address: String,
  city: String,
  state: String,
  zipCode: String,
  country: { type: String, default: 'USA' },
}, { _id: false });

const dimensionsSchema = new mongoose.Schema({
  length: Number,
  width: Number,
  height: Number,
}, { _id: false });

const shipmentSchema = new mongoose.Schema({
  trackingNumber: { type: String, required: true, unique: true },
  shipperName: { type: String, required: true },
  shipperContact: String,
  carrierName: {
    type: String,
    enum: ['FedEx', 'UPS', 'DHL', 'XPO Logistics', 'Old Dominion', 'Saia', 'Estes Express'],
    required: true,
  },
  pickupLocation: locationSchema,
  deliveryLocation: locationSchema,
  status: {
    type: String,
    enum: ['Pending', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Delayed', 'Cancelled'],
    default: 'Pending',
  },
  priority: {
    type: String,
    enum: ['Standard', 'Express', 'Overnight'],
    default: 'Standard',
  },
  shipmentType: {
    type: String,
    enum: ['LTL', 'FTL', 'Parcel', 'Freight'],
  },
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

shipmentSchema.index({ trackingNumber: 1 });
shipmentSchema.index({ status: 1 });
shipmentSchema.index({ carrierName: 1 });
shipmentSchema.index({ shipperName: 'text', trackingNumber: 'text' });

export default mongoose.models.Shipment || mongoose.model('Shipment', shipmentSchema);
