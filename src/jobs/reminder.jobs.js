// src/jobs/reminder.jobs.js
import cron from 'node-cron';
import sessionService from '../modules/sessions/session.service.js';
import logger from '../utils/logger.js';

class ReminderJobs {
  constructor() {
    this.initializeJobs();
  }

  initializeJobs() {
    // Run every hour to check for sessions needing reminders
    cron.schedule('0 * * * *', async () => {
      logger.info('Running session reminder check...');
      try {
        await sessionService.processReminders();
        logger.info('Session reminder check completed');
      } catch (error) {
        logger.error('Error processing session reminders:', error);
      }
    });

    // Run daily at 9 AM to send daily digest
    cron.schedule('0 9 * * *', async () => {
      logger.info('Running daily digest check...');
      try {
        // TODO: Implement daily digest for upcoming sessions
        logger.info('Daily digest check completed');
      } catch (error) {
        logger.error('Error sending daily digest:', error);
      }
    });

    logger.info('Cron jobs initialized');
  }
}

export default new ReminderJobs();