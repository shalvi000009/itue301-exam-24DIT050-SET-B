const appointmentEvents = require("../events/appointmentEvents");

// Listen once for newly booked appointments and simulate sending an SMS reminder.
appointmentEvents.on("appointment-booked", async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};

    console.log(
      `[REMINDER] start ${new Date().toISOString()} | ${appointmentNo} | ${doctorName} | ${date} ${timeSlot}`
    );

    // Simulate a 2-second external SMS gateway call without blocking the HTTP response.
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done ${new Date().toISOString()} | ${appointmentNo}`
    );
  } catch (error) {
    // Catch all errors so background reminder failures never crash the server.
    console.error("[REMINDER] error:", error.message);
  }
});
