const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    completed: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Priority must be low, medium, or high',
      },
      default: 'medium',
    },
    dueDate: {
      type: Date,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
    },
    category: {
      type: String,
      enum: {
        values: ['work', 'personal', 'shopping', 'health', 'other'],
        message: 'Category must be work, personal, shopping, health, or other',
      },
      default: 'personal',
    },
  },
  {
    timestamps: true,
  }
);

// Compound and single-field indexes for query performance
taskSchema.index({ user: 1, completed: 1 });
taskSchema.index({ user: 1, priority: 1, category: 1 });
taskSchema.index({ dueDate: 1 });

// Pre-save hook: capitalize the first letter of the task title
taskSchema.pre('save', function (next) {
  if (this.title) {
    this.title = this.title.charAt(0).toUpperCase() + this.title.slice(1);
  }
  next();
});

const Task = mongoose.model('Task', taskSchema);
module.exports = Task;