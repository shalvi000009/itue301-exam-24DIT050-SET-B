const EventEmitter = require("events");

// Custom EventEmitter class for appointment lifecycle events.
class AppointmentEmitter extends EventEmitter {}

// Export one shared instance so emitters and listeners use the same event bus.
const appointmentEvents = new AppointmentEmitter();

module.exports = appointmentEvents;
