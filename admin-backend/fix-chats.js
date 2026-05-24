const mongoose = require('mongoose');
require('dotenv').config();
const Historique = require('./models/Historique');

async function backfillChats() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find documents that have a chatSessionId (all chat records have one)
    const result = await Historique.updateMany(
      { 
        chatSessionId: { $exists: true },
        conversationType: { $exists: false }
      },
      { $set: { conversationType: "chat" } }
    );

    console.log(`✅ Updated ${result.modifiedCount} old chat records.`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

backfillChats();