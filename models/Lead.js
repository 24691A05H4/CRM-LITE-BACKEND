import mongoose from 'mongoose';

/**
 * Mongoose schema definition for Lead entity.
 */
const leadSchema = new mongoose.Schema(
  {
    /** @type {string} Contact person's full name */
    name: {
      type: String,
      required: [true, 'Contact name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    /** @type {string} Organization or company name */
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    /** @type {string} Contact email address */
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please enter a valid email address',
      ],
    },
    /** @type {string} Contact phone number */
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    /** @type {string} Pipeline stage status */
    status: {
      type: String,
      enum: {
        values: ['New', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Won', 'Lost'],
        message: 'Invalid status stage provided',
      },
      default: 'New',
    },
    /** @type {string} Lead acquisition origin source */
    source: {
      type: String,
      enum: {
        values: ['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Email Campaign', 'Other'],
        message: 'Invalid source origin provided',
      },
      default: 'Website',
    },
    /** @type {number} Monetary pipeline value of deal */
    value: {
      type: Number,
      min: [0, 'Value cannot be negative'],
      default: 0,
    },
    /** @type {string} Lead notes / log history */
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      default: '',
    },
    /** @type {mongoose.Schema.Types.ObjectId} Owner user ID mapping */
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Lead must belong to a user'],
    },
    /** @type {string} Optional follow-up deadline date YYYY-MM-DD */
    followUpDate: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field: Calculates age of the lead record in days
leadSchema.virtual('age').get(function () {
  if (!this.createdAt) return 0;
  const diffTime = Math.abs(new Date() - new Date(this.createdAt));
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Indexes for performance optimization
leadSchema.index({ owner: 1, status: 1 });
leadSchema.index({ email: 1 });

export const LeadSchema = leadSchema;
export const Lead = mongoose.model('Lead', leadSchema);
export default Lead;
