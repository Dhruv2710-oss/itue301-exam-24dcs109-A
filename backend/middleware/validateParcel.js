const mongoose = require('mongoose');

const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid originHubId is required.',
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Destination city is required.',
    });
  }

  const numericWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    !Number.isFinite(numericWeight) ||
    numericWeight < 0.1 ||
    numericWeight > 30
  ) {
    return res.status(400).json({
      success: false,
      message: 'Weight (weightKg) must be a number between 0.1 and 30 kg.',
    });
  }

  if (serviceType !== undefined && !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'Service type must be either standard or express.',
    });
  }

  return next();
};

module.exports = validateParcel;
