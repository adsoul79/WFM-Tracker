import { loadOpenCV } from '../utils/opencv-loader';

export interface ICAOAnalysisResult {
    score: number;
    detections: string[];
    metrics: {
        faceDetected: boolean;
        faceHeightRatio?: number;
        backgroundUniform: boolean;
        imageQuality: number;
        eyesDetected: number;
    };
}

// Helper to load cascade files
const loadCascade = async (path: string, url: string): Promise<void> => {
    const cv = window.cv;
    try {
        // Check if file already exists
        const stat = cv.FS_stat(path);
        if (stat) {
            console.log(`Cascade ${path} already loaded`);
            return; // File exists, no need to load again
        }
    } catch (e) {
        // File doesn't exist, we need to load it
        try {
            console.log(`Loading cascade ${path} from ${url}`);
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to load ${url}: ${response.statusText}`);
            const buffer = await response.arrayBuffer();
            const data = new Uint8Array(buffer);

            // Try to unlink first in case of partial write
            try {
                cv.FS_unlink(path);
            } catch {
                // Ignore if file doesn't exist
            }

            cv.FS_createDataFile('/', path, data, true, false, false);
            console.log(`Successfully loaded cascade ${path}`);
        } catch (loadError) {
            console.error(`Error loading cascade ${path}:`, loadError);
            throw loadError;
        }
    }
};

export const analyzeICAOCompliance = async (imageElement: HTMLImageElement): Promise<ICAOAnalysisResult> => {
    await loadOpenCV();
    const cv = window.cv;

    // Load classifiers
    await loadCascade('haarcascade_frontalface_default.xml', '/models/haarcascade_frontalface_default.xml');
    await loadCascade('haarcascade_eye.xml', '/models/haarcascade_eye.xml');

    // Ensure image is complete
    if (!imageElement.complete) {
        await new Promise((resolve) => {
            imageElement.onload = resolve;
        });
    }

    // Use canvas to read image more reliably
    const canvas = document.createElement('canvas');
    const width = imageElement.naturalWidth || imageElement.width;
    const height = imageElement.naturalHeight || imageElement.height;

    // Validate dimensions
    if (width <= 0 || height <= 0 || width > 10000 || height > 10000) {
        throw new Error(`Invalid image dimensions: ${width}x${height}`);
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
        throw new Error('Failed to create canvas context');
    }

    try {
        ctx.drawImage(imageElement, 0, 0, width, height);
    } catch (err) {
        console.error('Failed to draw image to canvas:', err);
        throw new Error('Failed to process image. Please try a different photo.');
    }

    const src = cv.imread(canvas);

    // Validate src Mat
    if (src.empty() || src.rows === 0 || src.cols === 0) {
        src.delete();
        throw new Error('Failed to read image data. Please try a different photo.');
    }

    const gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);

    const detections: string[] = [];
    let score = 100; // Start with perfect score, deduct for issues

    // 1. Face Detection
    const faceCascade = new cv.CascadeClassifier();
    faceCascade.load('haarcascade_frontalface_default.xml');
    const faces = new cv.RectVector();
    faceCascade.detectMultiScale(gray, faces, 1.1, 3, 0, new cv.Size(0, 0), new cv.Size(0, 0));

    let faceDetected = false;
    let faceHeightRatio: number | undefined;
    let eyesDetected = 0;

    // Copy face rectangle to plain object before cleanup
    let faceData: { x: number; y: number; width: number; height: number } | null = null;

    if (faces.size() === 0) {
        detections.push('No face detected in photo');
        score -= 40;
    } else if (faces.size() > 1) {
        detections.push('Multiple faces detected - only one person allowed');
        score -= 30;
    } else {
        faceDetected = true;
        const face = faces.get(0);

        // Copy face data to plain object
        faceData = {
            x: face.x,
            y: face.y,
            width: face.width,
            height: face.height
        };

        // Check face size (ICAO: 40-55% of image height)
        faceHeightRatio = faceData.height / src.rows;

        if (faceHeightRatio < 0.35) {
            detections.push('Face is too small (should be 40-55% of image height)');
            score -= 25;
        } else if (faceHeightRatio > 0.60) {
            detections.push('Face is too large (should be 40-55% of image height)');
            score -= 20;
        } else if (faceHeightRatio < 0.40 || faceHeightRatio > 0.55) {
            detections.push('Face size is outside optimal ICAO range (40-55%)');
            score -= 10;
        }

        // Eye Detection - use faceData for ROI
        try {
            const eyeCascade = new cv.CascadeClassifier();
            eyeCascade.load('haarcascade_eye.xml');
            const eyes = new cv.RectVector();

            // Use roi() directly without manually creating cv.Rect
            const faceROI = src.roi(new cv.Rect(faceData.x, faceData.y, faceData.width, faceData.height));
            const faceGray = new cv.Mat();
            cv.cvtColor(faceROI, faceGray, cv.COLOR_RGBA2GRAY, 0);

            eyeCascade.detectMultiScale(faceGray, eyes, 1.1, 3, 0, new cv.Size(0, 0), new cv.Size(0, 0));
            eyesDetected = eyes.size();

            if (eyesDetected < 2) {
                detections.push('Eyes not clearly visible or detected');
                score -= 15;
            }

            eyes.delete();
            eyeCascade.delete();
            faceROI.delete();
            faceGray.delete();
        } catch (err) {
            console.error('Error in eye detection:', err);
            // Continue with analysis
        }
    }

    faces.delete();
    faceCascade.delete();

    // 2. Background Uniformity Check
    let backgroundUniform = true;

    // Sample background regions (corners and edges)
    const sampleSize = 50;
    const samples: number[] = [];

    // Top-left corner
    const tl = src.roi(new cv.Rect(0, 0, sampleSize, sampleSize));
    const tlMean = cv.mean(tl);
    samples.push(tlMean[0]);
    tl.delete();

    // Top-right corner
    const tr = src.roi(new cv.Rect(src.cols - sampleSize, 0, sampleSize, sampleSize));
    const trMean = cv.mean(tr);
    samples.push(trMean[0]);
    tr.delete();

    // Bottom-left corner
    const bl = src.roi(new cv.Rect(0, src.rows - sampleSize, sampleSize, sampleSize));
    const blMean = cv.mean(bl);
    samples.push(blMean[0]);
    bl.delete();

    // Bottom-right corner
    const br = src.roi(new cv.Rect(src.cols - sampleSize, src.rows - sampleSize, sampleSize, sampleSize));
    const brMean = cv.mean(br);
    samples.push(brMean[0]);
    br.delete();

    // Calculate variance
    const avgBrightness = samples.reduce((a, b) => a + b, 0) / samples.length;
    const variance = samples.reduce((sum, val) => sum + Math.pow(val - avgBrightness, 2), 0) / samples.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev > 30) {
        detections.push('Background is not uniform or contains patterns');
        backgroundUniform = false;
        score -= 20;
    }

    // Check if background is too dark or too bright
    if (avgBrightness < 200) {
        detections.push('Background should be lighter (close to white)');
        score -= 15;
    }

    // 3. Image Quality Check
    const laplacian = new cv.Mat();
    cv.Laplacian(gray, laplacian, cv.CV_64F);
    const mean = new cv.Mat();
    const stddev = new cv.Mat();
    cv.meanStdDev(laplacian, mean, stddev);

    const sharpness = stddev.data64F[0];
    const imageQuality = Math.min(100, sharpness / 10); // Normalize

    if (sharpness < 50) {
        detections.push('Image appears blurry or out of focus');
        score -= 15;
    }

    laplacian.delete();
    mean.delete();
    stddev.delete();

    // 4. Image Resolution Check
    const totalPixels = src.rows * src.cols;
    const minPixels = 600 * 600; // Minimum recommended

    if (totalPixels < minPixels) {
        detections.push('Image resolution is too low (minimum 600x600 recommended)');
        score -= 10;
    }

    // Cleanup
    src.delete();
    gray.delete();

    // Ensure score doesn't go below 0
    score = Math.max(0, score);

    // Add positive feedback if high score
    if (score >= 90 && detections.length === 0) {
        detections.push('Photo meets ICAO standards');
    }

    return {
        score,
        detections: detections.length > 0 ? detections : ['Photo appears to be ICAO compliant'],
        metrics: {
            faceDetected,
            faceHeightRatio,
            backgroundUniform,
            imageQuality,
            eyesDetected,
        },
    };
};
