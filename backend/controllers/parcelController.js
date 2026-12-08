const crypto = require('crypto');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');

const ALLOWED_NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const generateTrackingId = () => {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SP-${timePart}-${randomPart}`;
};

const calculateParcelCharge = (weightKg, serviceType) => {
  const baseCharge = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(total);
};

const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const [originHub, customer] = await Promise.all([
      Hub.findById(originHubId),
      Customer.findById(req.user.id).select('email'),
    ]);

    if (!originHub || !originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is currently non-operational.',
      });
    }

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated customer account not found.',
      });
    }

    const numericWeight = Number(weightKg);
    const charge = calculateParcelCharge(numericWeight, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge,
      status: 'booked',
    });

    // Emit event asynchronously after DB persistence without delaying HTTP 201 response
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer.email,
    });

    return res.status(201).json({
      success: true,
      trackingId: parcel.trackingId,
      parcel,
    });
  } catch (error) {
    return next(error);
  }
};

const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (error) {
    return next(error);
  }
};

const getAllParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (error) {
    return next(error);
  }
};

const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the parcel owner can cancel this parcel.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Parcel cannot be cancelled when status is "${parcel.status}". Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      parcel,
    });
  } catch (error) {
    return next(error);
  }
};

const updateParcelStatus = async (req, res, next) => {
  try {
    const { status: requestedStatus } = req.body || {};
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.status === 'cancelled' || parcel.status === 'delivered') {
      return res.status(400).json({
        success: false,
        message: `Cannot update a parcel that is already ${parcel.status}.`,
      });
    }

    const expectedNextStatus = ALLOWED_NEXT_STATUS[parcel.status];
    if (!requestedStatus || requestedStatus !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}". Next allowed status is "${expectedNextStatus}".`,
      });
    }

    parcel.status = expectedNextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to "${parcel.status}".`,
      parcel,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
};
