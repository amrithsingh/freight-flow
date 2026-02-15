import jwt from 'jsonwebtoken';
import { User, Shipment } from './models/index.js';

function generateTrackingNumber() {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `TMS-2025-${num}`;
}

function getUser(context) {
  if (!context.user) {
    throw new Error('Authentication required');
  }
  return context.user;
}

function requireAdmin(context) {
  const user = getUser(context);
  if (user.role !== 'admin') {
    throw new Error('Admin access required');
  }
  return user;
}

export const resolvers = {
  Query: {
    shipments: async (_, args) => {
      const {
        status, carrierName, priority, isFlagged,
        search, page = 1, limit = 20,
        sortBy = 'createdAt', sortOrder = 'desc'
      } = args;

      const filter = {};
      if (status) filter.status = status;
      if (carrierName) filter.carrierName = carrierName;
      if (priority) filter.priority = priority;
      if (isFlagged !== undefined && isFlagged !== null) filter.isFlagged = isFlagged;
      if (search) {
        filter.$or = [
          { trackingNumber: { $regex: search, $options: 'i' } },
          { shipperName: { $regex: search, $options: 'i' } },
        ];
      }

      const skip = (page - 1) * limit;
      const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

      const [shipments, totalCount] = await Promise.all([
        Shipment.find(filter).sort(sort).skip(skip).limit(limit),
        Shipment.countDocuments(filter),
      ]);

      const totalPages = Math.ceil(totalCount / limit);

      return {
        shipments,
        totalCount,
        pageInfo: {
          currentPage: page,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    },

    shipment: async (_, { id }) => {
      return Shipment.findById(id);
    },

    me: async (_, __, context) => {
      return context.user || null;
    },

    dashboardStats: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [totalShipments, inTransit, deliveredToday, flagged] = await Promise.all([
        Shipment.countDocuments(),
        Shipment.countDocuments({ status: 'In Transit' }),
        Shipment.countDocuments({
          status: 'Delivered',
          actualDelivery: { $gte: today, $lt: tomorrow },
        }),
        Shipment.countDocuments({ isFlagged: true }),
      ]);

      return { totalShipments, inTransit, deliveredToday, flagged };
    },
  },

  Mutation: {
    login: async (_, { email, password }) => {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) throw new Error('Invalid email or password');

      const valid = await user.comparePassword(password);
      if (!valid) throw new Error('Invalid email or password');

      const token = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      return { token, user };
    },

    createShipment: async (_, { input }, context) => {
      requireAdmin(context);

      let trackingNumber;
      let exists = true;
      while (exists) {
        trackingNumber = generateTrackingNumber();
        exists = await Shipment.findOne({ trackingNumber });
      }

      const shipment = new Shipment({
        ...input,
        trackingNumber,
        createdBy: context.user._id,
      });

      return shipment.save();
    },

    updateShipment: async (_, { id, input }, context) => {
      requireAdmin(context);

      const shipment = await Shipment.findByIdAndUpdate(
        id,
        { $set: input },
        { new: true, runValidators: true }
      );

      if (!shipment) throw new Error('Shipment not found');
      return shipment;
    },

    deleteShipment: async (_, { id }, context) => {
      requireAdmin(context);

      const shipment = await Shipment.findByIdAndDelete(id);
      if (!shipment) throw new Error('Shipment not found');

      return { success: true, message: 'Shipment deleted successfully' };
    },

    toggleFlag: async (_, { id, reason }, context) => {
      getUser(context);

      const shipment = await Shipment.findById(id);
      if (!shipment) throw new Error('Shipment not found');

      shipment.isFlagged = !shipment.isFlagged;
      shipment.flagReason = shipment.isFlagged ? (reason || '') : '';

      return shipment.save();
    },
  },

  Shipment: {
    id: (parent) => parent._id.toString(),
    estimatedDelivery: (parent) => parent.estimatedDelivery?.toISOString() || null,
    actualDelivery: (parent) => parent.actualDelivery?.toISOString() || null,
    createdAt: (parent) => parent.createdAt?.toISOString() || null,
    updatedAt: (parent) => parent.updatedAt?.toISOString() || null,
  },

  User: {
    id: (parent) => parent._id.toString(),
    createdAt: (parent) => parent.createdAt?.toISOString() || null,
  },
};
