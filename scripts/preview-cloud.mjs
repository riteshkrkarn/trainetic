import { cloudFixture } from './cloud-fixture.mjs';

const preview = await cloudFixture();
try {
  await preview.start();
  console.log(`Open ${preview.origin} to test cloud mode. All accounts and records are temporary. Press Ctrl+C to stop.`);
  await new Promise(resolve => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
} finally {
  await preview.close();
}
