require('dotenv').config();
const mongoose = require('mongoose');

// Connect once before the whole suite, and clean up after.
// Using a dedicated MONGO_URI_TEST keeps the test run isolated from
// real chat data.
before(async function beforeAll() {
  this.timeout(10000);
  await mongoose.connect(process.env.MONGO_URI_TEST);
});

after(async function afterAll() {
  await mongoose.connection.close();
});
