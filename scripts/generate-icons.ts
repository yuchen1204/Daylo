import { Jimp } from 'jimp';
import path from 'path';
import fs from 'fs';

async function generateIcons() {
  const sourcePath = 'public/logo.png';

  if (!fs.existsSync(sourcePath)) {
    console.error(`Error: Source image not found at ${sourcePath}`);
    console.error('Please place your high-res icon (png) at public/logo.png');
    process.exit(1);
  }

  console.log('Reading source image...');
  try {
    const image = await Jimp.read(sourcePath);

    const tasks = [
      // Android PWA
      { w: 192, h: 192, path: 'public/android/android-launchericon-192-192.png' },
      { w: 512, h: 512, path: 'public/android/android-launchericon-512-512.png' },
      
      // iOS
      { w: 180, h: 180, path: 'public/ios/180.png' }, // iPhone
      { w: 152, h: 152, path: 'public/ios/152.png' }, // iPad
      { w: 167, h: 167, path: 'public/ios/167.png' }, // iPad Pro
      { w: 120, h: 120, path: 'public/ios/120.png' }, // iPhone Retina

      // Favicons
      { w: 32, h: 32, path: 'public/favicon-32x32.png' },
      { w: 16, h: 16, path: 'public/favicon-16x16.png' },
    ];

    console.log('Generating icons...');
    
    for (const task of tasks) {
        // Ensure directory exists
        const dir = path.dirname(task.path);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const resized = image.clone();
        // Jimp v1 uses object syntax for resize, but let's stick to standard width/height args if possible or try/catch
        // Checking Jimp types... resize(w: number, h: number)
        resized.resize({ w: task.w, h: task.h });
        await resized.write(task.path);
        console.log(`✔ Generated ${task.path}`);
    }

    console.log('All icons generated successfully!');

  } catch (err) {
    console.error('Failed to process image:', err);
    process.exit(1);
  }
}

generateIcons();