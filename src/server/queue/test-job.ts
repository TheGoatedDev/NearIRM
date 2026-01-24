/**
 * Queue test script - verifies Redis connection and BullMQ job processing.
 * Run with: npx tsx src/server/queue/test-job.ts
 */
import { Worker, Job } from 'bullmq';
import { redisConnection, workerConnection, checkRedisHealth } from './connection';
import { notificationQueue } from './queues';

async function runTest() {
  console.log('Testing queue infrastructure...\n');

  // Test 1: Redis health
  console.log('1. Testing Redis connection...');

  // Wait for connection to be ready (enableOfflineQueue is false)
  await new Promise<void>((resolve, reject) => {
    if (redisConnection.status === 'ready') {
      resolve();
      return;
    }
    redisConnection.once('ready', resolve);
    redisConnection.once('error', reject);
    setTimeout(() => reject(new Error('Connection timeout after 5s')), 5000);
  });

  const isHealthy = await checkRedisHealth();
  if (!isHealthy) {
    console.error('Redis health check failed');
    process.exit(1);
  }
  console.log('Redis is healthy\n');

  // Test 2: Enqueue a job
  console.log('2. Enqueueing test job...');
  const testData = { test: true, timestamp: Date.now() };
  const job = await notificationQueue.add('test-job', testData);
  console.log(`Job enqueued with ID: ${job.id}\n`);

  // Test 3: Process the job with a temporary worker
  console.log('3. Processing job with test worker...');

  const processedPromise = new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Job processing timed out after 10 seconds'));
    }, 10000);

    const testWorker = new Worker(
      'notifications',
      async (job: Job) => {
        console.log(`   Processing job ${job.id}:`, job.data);
        return { processed: true };
      },
      { connection: workerConnection }
    );

    testWorker.on('completed', async (job) => {
      clearTimeout(timeout);
      console.log(`Job ${job.id} completed successfully\n`);
      await testWorker.close();
      resolve();
    });

    testWorker.on('failed', async (job, err) => {
      clearTimeout(timeout);
      console.error(`Job ${job?.id} failed:`, err);
      await testWorker.close();
      reject(err);
    });

    testWorker.on('error', (err) => {
      console.error('Worker error:', err);
    });
  });

  await processedPromise;

  // Cleanup
  console.log('4. Cleaning up...');
  await redisConnection.quit();
  await workerConnection.quit();
  console.log('Connections closed\n');

  console.log('All queue tests passed!');
  process.exit(0);
}

runTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
