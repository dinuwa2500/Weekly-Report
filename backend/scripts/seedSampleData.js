'use strict';

const path = require('path');
// Resolve and load environment variables from backend/.env
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Report = require('../src/models/Report');

const seed = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('Error: MONGO_URI is not defined in environment variables.');
    process.exit(1);
  }

  console.log('Connecting to database for seeding...');
  await mongoose.connect(mongoUri);
  console.log('Connected.');

  try {
    // 1. Clear existing report data to prevent duplicates / indexing conflicts
    console.log('Cleaning up existing collections...');
    await Report.deleteMany({});
    // Keep users and projects if they exist, or clean and recreate them
    await User.deleteMany({});
    await Project.deleteMany({});
    console.log('Collections cleared.');

    // 2. Create Projects
    console.log('Seeding projects...');
    const projectAlpha = await Project.create({ name: 'Project Alpha', description: 'Internal Core R&D Initiative', isActive: true });
    const projectBeta = await Project.create({ name: 'Project Beta', description: 'Client Deliverables Pipeline', isActive: true });
    const marketingWeb = await Project.create({ name: 'Marketing Web Site', description: 'Public Landing Page Refactoring', isActive: true });

    // 3. Create Users
    console.log('Seeding team members...');
    const manager = await User.create({
      name: 'Manager Dinuwa',
      email: 'manager@weekly.com',
      password: 'password123',
      role: 'manager',
    });

    const alice = await User.create({
      name: 'Alice Johnson',
      email: 'alice@weekly.com',
      password: 'password123',
      role: 'team_member',
    });

    const bob = await User.create({
      name: 'Bob Smith',
      email: 'bob@weekly.com',
      password: 'password123',
      role: 'team_member',
    });

    const charlie = await User.create({
      name: 'Charlie Brown',
      email: 'charlie@weekly.com',
      password: 'password123',
      role: 'team_member',
    });

    const diana = await User.create({
      name: 'Diana Prince',
      email: 'diana@weekly.com',
      password: 'password123',
      role: 'team_member',
    });

    console.log('Users created successfully.');

    // 4. Calculate current week's dates (Monday to Sunday)
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diffToMonday = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const startOfWeek = new Date(today.setDate(diffToMonday));
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    console.log(`Seeding reports for current week window: ${startOfWeek.toISOString().split('T')[0]} to ${endOfWeek.toISOString().split('T')[0]}`);

    // 5. Create Reports
    // Alice Johnson's Report
    await Report.create({
      user: alice._id,
      project: projectAlpha._id,
      weekStartDate: startOfWeek,
      weekEndDate: endOfWeek,
      tasksCompleted: [
        'Finished setting up frontend FSD folders layout structure',
        'Built reusable Axios API client wrapper interceptors',
        'Configured Tailwind context settings'
      ],
      tasksPlanned: [
        'Implement visual SVG metrics charts widget',
        'Write dashboard pages route mappings'
      ],
      blockers: [],
      hoursWorked: 42,
      moraleScore: 4, // 😊 Good
      notes: 'Had a highly productive week. Core frontend structure is complete.',
      links: ['https://github.com/weekly-report/frontend'],
      status: 'submitted',
    });

    // Bob Smith's Report (Burnout warning + Blocked by Charlie)
    await Report.create({
      user: bob._id,
      project: projectAlpha._id,
      weekStartDate: startOfWeek,
      weekEndDate: endOfWeek,
      tasksCompleted: [
        'Integrated express server backend infrastructure',
        'Set up MongoDB schemas and indexes for projects and reports',
        'Completed token-based auth endpoints'
      ],
      tasksPlanned: [
        'Perform load testing on reports fetching queries',
        'Add pagination parameters'
      ],
      blockers: [
        {
          description: 'Awaiting Charlie to finalize the DB fields migration to load relational schemas',
          blockedByUserId: charlie._id,
          category: 'Technical',
        }
      ],
      hoursWorked: 52, // 🚨 High Hours Burnout warning
      moraleScore: 2, // 😕 Struggling
      notes: 'Worked overtime to wrap up schema indexes. Currently blocked from connecting models.',
      links: ['https://github.com/weekly-report/backend'],
      status: 'submitted',
    });

    // Charlie Brown's Report (High Morale + Balanced Hours)
    await Report.create({
      user: charlie._id,
      project: projectBeta._id,
      weekStartDate: startOfWeek,
      weekEndDate: endOfWeek,
      tasksCompleted: [
        'Finalized database fields migration scripts',
        'Completed cross-team dependency lookup endpoints'
      ],
      tasksPlanned: [
        'Verify Mongoose sub-document schema validators',
        'Optimize populate queries'
      ],
      blockers: [],
      hoursWorked: 38,
      moraleScore: 5, // 😎 Smooth Sailing
      notes: 'Migration went smoothly. Bob can now unblock his index connections.',
      status: 'submitted',
    });

    // Diana Prince's Report (Underload warning + External blocker)
    await Report.create({
      user: diana._id,
      project: marketingWeb._id,
      weekStartDate: startOfWeek,
      weekEndDate: endOfWeek,
      tasksCompleted: [
        'Drafted landing page mockup wireframes',
        'Designed branding color palettes and typography'
      ],
      tasksPlanned: [
        'Write raw HTML structure for landing page layout',
        'Deploy public static landing to staging'
      ],
      blockers: [
        {
          description: 'Awaiting client approval on wireframe assets and color palettes',
          category: 'External',
        }
      ],
      hoursWorked: 15, // 📉 Low Hours warning
      moraleScore: 3, // 🙂 Neutral
      notes: 'Currently waiting on the client sign-offs before coding begins.',
      status: 'submitted',
    });

    console.log('----------------------------------------------------');
    console.log('SUCCESS: Sample dashboard data seeded successfully!');
    console.log('----------------------------------------------------');
    console.log('Summary of Seeded Data:');
    console.log('1. Manager User:');
    console.log('   - Email: manager@weekly.com');
    console.log('   - Password: password123');
    console.log('2. Team Member Users (Password for all: password123):');
    console.log('   - alice@weekly.com (Project Alpha)');
    console.log('   - bob@weekly.com (Project Alpha - Blocked by Charlie - 52 hrs)');
    console.log('   - charlie@weekly.com (Project Beta)');
    console.log('   - diana@weekly.com (Marketing Web - Blocked by Client approval - 15 hrs)');
    console.log('----------------------------------------------------');

  } catch (err) {
    console.error('Seeding database failed:', err);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
};

seed();
