import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

/**
 * Helper to generate JWT token.
 * @param {string} userId
 * @returns {string}
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Registers a new user account.
 * POST /api/auth/register
 */
export const register = async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 'Email already exists', 409, [
        { field: 'email', message: 'Email already exists' },
      ]);
    }

    // Create user
    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    return successResponse(res, { token, user }, 'Account registered successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Logins user and returns token.
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Find user with password selected
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    if (!user.isActive) {
      return errorResponse(res, 'Account is deactivated', 403);
    }

    const token = generateToken(user._id);
    const userWithoutPassword = await User.findById(user._id);

    return successResponse(res, { token, user: userWithoutPassword }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

/**
 * Returns currently logged-in user profile.
 * GET /api/auth/profile
 */
export const getProfile = async (req, res, next) => {
  try {
    return successResponse(res, req.user, 'Profile retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Updates profile properties or password.
 * PUT /api/auth/profile
 */
export const updateProfile = async (req, res, next) => {
  const { name, oldPassword, newPassword } = req.body;

  try {
    const user = await User.findById(req.user._id).select('+password');

    if (name) {
      user.name = name;
    }

    if (newPassword) {
      if (!oldPassword) {
        return errorResponse(res, 'Old password is required to change password', 400);
      }
      const isMatch = await user.comparePassword(oldPassword);
      if (!isMatch) {
        return errorResponse(res, 'Invalid old password', 400);
      }
      user.password = newPassword;
    }

    await user.save();
    const updatedUser = await User.findById(user._id);

    return successResponse(res, updatedUser, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};
