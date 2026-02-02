/**
 * OpenCV Loader Utility
 * Ensures OpenCV.js is ready before usage.
 */

// Define global cv type stub
declare global {
    interface Window {
        cv: any;
        cvPreload: boolean;
    }
}

export const loadOpenCV = (): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (typeof window.cv !== 'undefined' && window.cv.Mat) {
            resolve();
            return;
        }

        // Check if script is already present but initializing
        if (window.cvPreload) {
            const checkInterval = setInterval(() => {
                if (typeof window.cv !== 'undefined' && window.cv.Mat) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);
            return;
        }

        // Fallback: If script wasn't in index.html, load it dynamically (optional)
        const script = document.createElement('script');
        script.src = 'https://docs.opencv.org/4.8.0/opencv.js';
        script.async = true;
        script.onload = () => {
            // It takes a moment for cv to initialize even after load
            const checkInterval = setInterval(() => {
                if (typeof window.cv !== 'undefined' && window.cv.Mat) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);
        };
        script.onerror = () => {
            reject(new Error('Failed to load OpenCV.js'));
        };
        document.head.appendChild(script);
    });
};
