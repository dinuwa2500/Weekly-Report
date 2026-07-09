const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    weekStartDate: {
      type: Date,
      required: [true, 'Week start date is required'],
    },
    weekEndDate: {
      type: Date,
      required: [true, 'Week end date is required'],
      validate: {
        validator: function (value) {
          return value >= this.weekStartDate;
        },
        message: 'Week end date must be greater than or equal to week start date',
      },
    },
    tasksCompleted: {
      type: [String],
      required: [true, 'Tasks completed array is required'],
      validate: {
        validator: function (arr) {
          return Array.isArray(arr) && arr.length > 0;
        },
        message: 'Tasks completed array must contain at least one task',
      },
    },
    tasksPlanned: {
      type: [String],
      required: [true, 'Tasks planned array is required'],
    },
    blockers: [
      {
        description: {
          type: String,
          required: [true, 'Blocker description is required'],
        },
        blockedByUserId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        category: {
          type: String,
          enum: {
            values: ['Technical', 'Design', 'Product', 'External', 'Other'],
            message: '{VALUE} is not a valid blocker category',
          },
          default: 'Technical',
        },
      }
    ],
    hoursWorked: {
      type: Number,
      min: [0, 'Hours worked cannot be negative'],
      max: [168, 'Hours worked cannot exceed weekly limit (168 hours)'],
    },
    notes: {
      type: String,
      trim: true,
    },
    links: {
      type: [String],
      validate: {
        validator: function (links) {
          if (!links || links.length === 0) return true;
          // Simple URL syntax validation
          const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
          return links.every((link) => urlRegex.test(link));
        },
        message: 'Please provide valid URLs in the links array',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['submitted', 'pending', 'late'],
        message: '{VALUE} is not a valid status. Role must be: submitted, pending, or late',
      },
      default: 'submitted',
    },
    moraleScore: {
      type: Number,
      min: [1, 'Morale score must be at least 1'],
      max: [5, 'Morale score cannot exceed 5'],
      default: 3,
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt fields
  }
);

// Prevent duplicate reports: One user cannot submit multiple reports for the same project in the same week
reportSchema.index({ user: 1, project: 1, weekStartDate: 1 }, { unique: true });

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;
