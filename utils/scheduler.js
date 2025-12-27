/**
 * Scheduled Job Scheduler
 * Runs periodic tasks like anomaly detection
 */

const cron = require('node-cron');
const { runAnomalyDetection } = require('./anomalyDetection');

/**
 * Initialize all scheduled jobs
 */
const initializeScheduledJobs = () => {
  console.log('⏰ Initializing scheduled jobs...');

  // Run anomaly detection every 5 minutes
  // Cron pattern: */5 * * * * (every 5 minutes)
  const anomalyDetectionJob = cron.schedule('*/5 * * * *', async () => {
    console.log(`\n🕐 [${new Date().toISOString()}] Running scheduled anomaly detection...`);
    try {
      await runAnomalyDetection();
    } catch (error) {
      console.error('❌ Error in scheduled anomaly detection:', error);
    }
  });

  // Run intensive scan every hour to catch edge cases
  // Cron pattern: 0 * * * * (at minute 0 of every hour)
  const hourlyDeepScanJob = cron.schedule('0 * * * *', async () => {
    console.log(`\n🔍 [${new Date().toISOString()}] Running hourly deep scan...`);
    try {
      await runAnomalyDetection();
    } catch (error) {
      console.error('❌ Error in hourly deep scan:', error);
    }
  });

  console.log('✅ Scheduled jobs initialized:');
  console.log('   - Anomaly Detection: Every 5 minutes');
  console.log('   - Deep Scan: Every hour');

  return {
    anomalyDetectionJob,
    hourlyDeepScanJob,
  };
};

/**
 * Stop all scheduled jobs
 * @param {Object} jobs - Object containing all cron jobs
 */
const stopScheduledJobs = (jobs) => {
  if (jobs) {
    Object.values(jobs).forEach((job) => {
      if (job && job.stop) {
        job.stop();
      }
    });
    console.log('⏹️  All scheduled jobs stopped');
  }
};

/**
 * Manually trigger anomaly detection
 * (useful for testing or admin-triggered scans)
 */
const manualAnomalyCheck = async () => {
  console.log('🔍 Manual anomaly check triggered');
  try {
    const result = await runAnomalyDetection();
    return result;
  } catch (error) {
    console.error('Error in manual anomaly check:', error);
    throw error;
  }
};

module.exports = {
  initializeScheduledJobs,
  stopScheduledJobs,
  manualAnomalyCheck,
};
