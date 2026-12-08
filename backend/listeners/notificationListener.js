const parcelEvents = require('../events/parcelEvents');

const registerNotificationListeners = () => {
  if (parcelEvents.listenerCount('parcel-booked') > 0) {
    return;
  }

  parcelEvents.on('error', (error) => {
    console.error(`[NOTIFY] EventEmitter error | ${new Date().toISOString()} | ${error.message}`);
  });

  parcelEvents.on('parcel-booked', (payload = {}) => {
    try {
      const { trackingId, destinationCity, customerEmail } = payload;
      const startTimestamp = new Date().toISOString();

      console.log(
        `[NOTIFY] start | ${startTimestamp} | trackingId=${trackingId} | destinationCity=${destinationCity} | customerEmail=${customerEmail}`
      );

      // Simulate asynchronous SMS notification dispatch with a 2-second delay
      setTimeout(() => {
        try {
          const doneTimestamp = new Date().toISOString();
          console.log(
            `[NOTIFY] done | ${doneTimestamp} | trackingId=${trackingId} | destinationCity=${destinationCity} | SMS sent to ${customerEmail}`
          );
        } catch (asyncError) {
          console.error(
            `[NOTIFY] error | ${new Date().toISOString()} | ${asyncError.message}`
          );
        }
      }, 2000);
    } catch (error) {
      console.error(`[NOTIFY] error | ${new Date().toISOString()} | ${error.message}`);
    }
  });
};

registerNotificationListeners();

module.exports = registerNotificationListeners;
