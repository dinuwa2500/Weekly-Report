const mongoose = require('mongoose');


const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  // Event Listeners for MongoDB connection lifecycle
  mongoose.connection.on('connected', async () => {
    console.log('MongoDB connection successfully established.');
    try {
      const Project = require('../models/Project');
      const count = await Project.countDocuments();
      if (count === 0) {
        await Project.create([
          { name: 'Project Alpha', description: 'Internal Core R&D Initiative' },
          { name: 'Project Beta', description: 'Client Deliverables Pipeline' },
          { name: 'Marketing Web Site', description: 'Public Landing Page Refactoring' }
        ]);
        console.log('Database seeded with initial active projects.');
      }

      // Self-healing database migration for legacy report blockers
      const rawCollection = mongoose.connection.db.collection('reports');
      const rawReports = await rawCollection.find({}).toArray();
      let migratedCount = 0;
      for (const r of rawReports) {
        let needsMigration = false;
        if (r.blockers && r.blockers.length > 0) {
          const normalized = r.blockers.map((b) => {
            if (typeof b === 'string') {
              needsMigration = true;
              return { description: b, category: 'Technical' };
            }
            return b;
          });
          if (needsMigration) {
            await rawCollection.updateOne(
              { _id: r._id },
              { $set: { blockers: normalized } }
            );
            migratedCount++;
          }
        }
      }
      if (migratedCount > 0) {
        console.log(`Successfully migrated ${migratedCount} legacy reports to structured blockers format.`);
      }
    } catch (err) {
      console.error('Failed to seed projects or migrate blockers:', err.message);
    }
  });

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB connection disconnected. Attempting to reconnect...');
  });

  // Handle process termination events to gracefully close DB connection
  const graceClose = async (signal) => {
    try {
      await mongoose.connection.close();
      console.log(`MongoDB connection closed gracefully due to application termination (${signal}).`);
      process.exit(0);
    } catch (err) {
      console.error(`Error closing MongoDB connection gracefully: ${err.message}`);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => graceClose('SIGINT'));
  process.on('SIGTERM', () => graceClose('SIGTERM'));

  try {
    await mongoose.connect(mongoUri, {
      autoIndex: true, // Build indexes. In large prod apps, this can be set to false and run out-of-band.
    });
  } catch (error) {
    console.error(`Initial MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
