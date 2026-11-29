/**
 * Client-side Image Optimization Utility
 * Automatically scales down high-resolution camera images to web-optimized dimensions
 * and compresses them to save bandwidth and storage while preserving sharp visual fidelity.
 */

export interface OptimizedImageResult {
  file: File;
  dataUrl: string;
  originalSize: number;
  optimizedSize: number;
  width: number;
  height: number;
}

export async function optimizeImage(
  file: File,
  maxWidth = 1920,
  maxHeight = 1200,
  quality = 0.85
): Promise<OptimizedImageResult> {
  // If file is not an image (e.g. video), return as is
  if (!file.type.startsWith('image/')) {
    const dataUrl = await fileToDataUrl(file);
    return {
      file,
      dataUrl,
      originalSize: file.size,
      optimizedSize: file.size,
      width: 0,
      height: 0,
    };
  }

  // If file is already small (under 250KB and already compressed), avoid unnecessary re-compression
  if (file.size < 250 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/webp')) {
    const dataUrl = await fileToDataUrl(file);
    return {
      file,
      dataUrl,
      originalSize: file.size,
      optimizedSize: file.size,
      width: 0,
      height: 0,
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate aspect-ratio preserved dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // Fallback if canvas context fails
          const dataUrl = e.target?.result as string;
          resolve({
            file,
            dataUrl,
            originalSize: file.size,
            optimizedSize: file.size,
            width: img.width,
            height: img.height,
          });
          return;
        }

        // Apply smooth bilinear scaling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to optimized JPEG (supported universally across browsers)
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              const dataUrl = canvas.toDataURL('image/jpeg', quality);
              resolve({
                file,
                dataUrl,
                originalSize: file.size,
                optimizedSize: file.size,
                width,
                height,
              });
              return;
            }

            const optimizedFile = new File(
              [blob],
              file.name.replace(/\.[^/.]+$/, '') + '.jpg',
              {
                type: 'image/jpeg',
                lastModified: Date.now(),
              }
            );

            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve({
              file: optimizedFile,
              dataUrl,
              originalSize: file.size,
              optimizedSize: optimizedFile.size,
              width,
              height,
            });
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => {
        resolve({
          file,
          dataUrl: e.target?.result as string,
          originalSize: file.size,
          optimizedSize: file.size,
          width: 0,
          height: 0,
        });
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = () => {
      resolve({
        file,
        dataUrl: '',
        originalSize: file.size,
        optimizedSize: file.size,
        width: 0,
        height: 0,
      });
    };

    reader.readAsDataURL(file);
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}
