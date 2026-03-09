// src/modules/lessons/lesson.repository.js
import Lesson from './lesson.model.js';
import ApiError from '../../utils/apiError.js';
import { LESSON_STATUS } from '../../constants/index.js';

class LessonRepository {
  /**
   * Create a new lesson
   */
  async create(lessonData) {
    try {
      const lesson = await Lesson.create(lessonData);
      return lesson;
    } catch (error) {
      if (error.name === 'ValidationError') {
        throw ApiError.badRequest(error.message);
      }
      throw error;
    }
  }

  /**
   * Find lesson by ID
   */
  async findById(id, includeInactive = false) {
    const query = Lesson.findById(id);
    
    if (!includeInactive) {
      query.where('isActive').equals(true);
    }
    
    const lesson = await query.populate(
      'mentorId',
      'email profile.name profile.avatar',
    );
    
    if (!lesson) {
      throw ApiError.notFound('Lesson not found');
    }
    
    return lesson;
  }

  /**
   * Find lessons by mentor
   */
  async findByMentor(mentorId, options = {}) {
    const { page = 1, limit = 10, status, includeInactive = false } = options;
    const skip = (page - 1) * limit;
    
    const query = { mentorId };
    
    if (status) {
      query.status = status;
    }
    
    if (!includeInactive) {
      query.isActive = true;
    }
    
    const [lessons, total] = await Promise.all([
      Lesson.find(query)
        .skip(skip)
        .limit(limit)
        .sort('-createdAt'),
      Lesson.countDocuments(query),
    ]);
    
    return {
      lessons,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Find published lessons with filters
   */
  async findPublished(options = {}) {
    const { 
      page = 1, 
      limit = 10, 
      category, 
      level, 
      minPrice, 
      maxPrice, 
      search,
      sortBy = 'rating'
    } = options;
    
    const skip = (page - 1) * limit;
    
    const query = { 
      status: LESSON_STATUS.PUBLISHED,
      isActive: true 
    };
    
    if (category) query.category = category;
    if (level) query.level = level;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    
    let sortOption = {};
    if (sortBy === 'rating') sortOption = { rating: -1 };
    else if (sortBy === 'price_asc') sortOption = { price: 1 };
    else if (sortBy === 'price_desc') sortOption = { price: -1 };
    else if (sortBy === 'newest') sortOption = { publishedAt: -1 };
    else if (sortBy === 'popular') sortOption = { totalBookings: -1 };
    
    let lessonsQuery = Lesson.find(query)
      .skip(skip)
      .limit(limit)
      .sort(sortOption)
      .populate('mentorId', 'profile.name profile.avatar');
    
    // Apply text search if provided
    if (search) {
      lessonsQuery = Lesson.find(
        { $text: { $search: search }, ...query },
        { score: { $meta: 'textScore' } }
      )
      .sort({ score: { $meta: 'textScore' } })
      .skip(skip)
      .limit(limit)
      .populate('mentorId', 'profile.name profile.avatar');
    }
    
    const [lessons, total] = await Promise.all([
      lessonsQuery,
      Lesson.countDocuments(query)
    ]);
    
    return {
      lessons,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      filters: {
        category,
        level,
        priceRange: { min: minPrice, max: maxPrice },
        search
      }
    };
  }

  /**
   * Update lesson
   */
  async update(id, updateData, mentorId) {
    // Verify ownership
    const lesson = await Lesson.findOne({ _id: id, mentorId });
    
    if (!lesson) {
      throw ApiError.notFound('Lesson not found or you do not have permission');
    }
    
    // Remove fields that shouldn't be updated
    delete updateData.mentorId;
    delete updateData._id;
    delete updateData.rating;
    delete updateData.totalBookings;
    
    Object.assign(lesson, updateData);
    await lesson.save();
    
    return lesson;
  }

  /**
   * Delete lesson (soft delete)
   */
  async delete(id, mentorId) {
    const lesson = await Lesson.findOne({ _id: id, mentorId });
    
    if (!lesson) {
      throw ApiError.notFound('Lesson not found or you do not have permission');
    }
    
    lesson.isActive = false;
    await lesson.save();
    
    return lesson;
  }

  /**
   * Publish lesson
   */
  async publish(id, mentorId) {
    const lesson = await Lesson.findOne({ _id: id, mentorId });
    
    if (!lesson) {
      throw ApiError.notFound('Lesson not found or you do not have permission');
    }
    
    lesson.status = LESSON_STATUS.PUBLISHED;
    lesson.publishedAt = new Date();
    await lesson.save();
    
    return lesson;
  }

  /**
   * Archive lesson
   */
  async archive(id, mentorId) {
    const lesson = await Lesson.findOne({ _id: id, mentorId });
    
    if (!lesson) {
      throw ApiError.notFound('Lesson not found or you do not have permission');
    }
    
    lesson.status = LESSON_STATUS.ARCHIVED;
    await lesson.save();
    
    return lesson;
  }

  /**
   * Update lesson rating and booking count
   */
  async updateStats(id) {
    // This would be called when reviews/booking are added
    // For now, just increment booking count
    await Lesson.findByIdAndUpdate(id, {
      $inc: { totalBookings: 1 }
    });
  }

  /**
   * Get lesson categories with counts
   */
  async getCategories() {
    const categories = await Lesson.aggregate([
      { $match: { status: LESSON_STATUS.PUBLISHED, isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    return categories;
  }

  /**
   * Check if lesson belongs to mentor
   */
  async verifyOwnership(lessonId, mentorId) {
    const count = await Lesson.countDocuments({ 
      _id: lessonId, 
      mentorId,
      isActive: true 
    });
    
    return count > 0;
  }
}

export default new LessonRepository();