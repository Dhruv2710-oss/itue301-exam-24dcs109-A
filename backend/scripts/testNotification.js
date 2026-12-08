const BASE_URL = 'http://localhost:5000/api/v1';

const TEST_CUSTOMER = {
  name: 'Notification Test Customer',
  email: 'notify.test@swiftparcel.local',
  password: 'password123',
  phone: '9876543210',
};

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json();
  return { status: response.status, data };
};

const runNotificationTest = async () => {
  // 1. Ensure test customer exists and log in to get valid JWT
  const regRes = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(TEST_CUSTOMER),
  });
  if (regRes.status !== 201 && regRes.status !== 409) {
    throw new Error(`Unexpected register status ${regRes.status}: ${regRes.data.message}`);
  }

  const loginRes = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: TEST_CUSTOMER.email,
      password: TEST_CUSTOMER.password,
    }),
  });
  if (loginRes.status !== 200 || !loginRes.data.token) {
    throw new Error(`Login failed: ${loginRes.data.message}`);
  }
  const token = loginRes.data.token;

  // 2. Fetch an operational hub
  const hubsRes = await apiRequest('/hubs');
  const operationalHub = (hubsRes.data.hubs || []).find((h) => h.isOperational);
  if (!operationalHub) {
    throw new Error('No operational hub found in MongoDB. Run `npm run seed` first.');
  }

  // 3. Book parcel and measure API response timing
  const requestSentAt = new Date();
  const hrStart = process.hrtime.bigint();

  const bookRes = await apiRequest('/parcels', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      originHubId: operationalHub._id,
      destinationCity: 'Ahmedabad',
      weightKg: 2,
      serviceType: 'express',
    }),
  });

  const hrEnd = process.hrtime.bigint();
  const responseReceivedAt = new Date();
  const apiElapsedMs = Number(hrEnd - hrStart) / 1_000_000;

  if (bookRes.status !== 201) {
    throw new Error(`Parcel booking failed (${bookRes.status}): ${bookRes.data.message}`);
  }

  console.log(`Booking HTTP Status: ${bookRes.status}`);
  console.log(`Tracking ID:         ${bookRes.data.trackingId}`);
  console.log(`Request Sent At:     ${requestSentAt.toISOString()}`);
  console.log(`HTTP 201 Received:   ${responseReceivedAt.toISOString()} (${apiElapsedMs.toFixed(2)} ms)`);

  // 4. Confirm parcel is persisted in MongoDB
  const myRes = await apiRequest('/parcels/my', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const savedParcel = (myRes.data.parcels || []).find(
    (p) => p.trackingId === bookRes.data.trackingId
  );
  if (!savedParcel) {
    throw new Error('Booked parcel was not found in GET /api/v1/parcels/my.');
  }
  console.log(`MongoDB Verified:    Parcel _id=${savedParcel._id} saved with charge=₹${savedParcel.charge}`);
  console.log('Waiting 2.5s to allow backend async [NOTIFY] done log to complete...');
  await new Promise((resolve) => setTimeout(resolve, 2500));
  console.log('Done. Compare HTTP 201 Received timestamp above with backend [NOTIFY] start and [NOTIFY] done logs.');
};

runNotificationTest().catch((error) => {
  console.error('Notification test failed:', error.message);
  process.exit(1);
});
