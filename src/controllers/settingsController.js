const prisma = require('../lib/prisma');

const getOrCreateDefaultSettings = async () => {
  let settings = await prisma.storeSettings.findUnique({ where: { key: 'default' } });
  if (!settings) {
    settings = await prisma.storeSettings.create({
      data: {
        key: 'default',
        deliveryCharge: 50,
        freeDeliveryThreshold: 499
      }
    });
  }
  return settings;
};

exports.getOrCreateDefaultSettings = getOrCreateDefaultSettings;

// GET /api/settings
exports.getSettings = async (req, res) => {
  try {
    const settings = await getOrCreateDefaultSettings();
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Error fetching store settings:', error);
    res.status(500).json({ success: false, message: 'Server error fetching settings', error: error.message });
  }
};

// PUT /api/settings
exports.updateSettings = async (req, res) => {
  try {
    const { deliveryCharge, freeDeliveryThreshold } = req.body;
    const parsedCharge = Number(deliveryCharge);
    const parsedThreshold = Number(freeDeliveryThreshold);

    if (!Number.isFinite(parsedCharge) || parsedCharge < 0) {
      return res.status(400).json({ success: false, message: 'Delivery charge must be a non-negative number' });
    }
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0) {
      return res.status(400).json({ success: false, message: 'Free delivery limit must be a non-negative number' });
    }

    const updated = await prisma.storeSettings.upsert({
      where: { key: 'default' },
      update: {
        deliveryCharge: parsedCharge,
        freeDeliveryThreshold: parsedThreshold
      },
      create: {
        key: 'default',
        deliveryCharge: parsedCharge,
        freeDeliveryThreshold: parsedThreshold
      }
    });

    res.json({
      success: true,
      message: 'Delivery settings updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating store settings:', error);
    res.status(500).json({ success: false, message: 'Server error updating settings', error: error.message });
  }
};
