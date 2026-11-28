
export interface ImageQualityResult {
  isTooDark: boolean;
  isBlurry: boolean;
  brightness: number;
  sharpness: number;
  messages: string[];
}

export function checkImageQuality(
  imageData: string
): Promise<ImageQualityResult> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Unable to analyze image."));
        return;
      }

      canvas.width = 100;
      canvas.height = 100;

      context.drawImage(image, 0, 0, 100, 100);

      const imagePixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      );

      const pixels = imagePixels.data;

      let totalBrightness = 0;
      const grayscale: number[] = [];

      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];

        const brightness =
          0.299 * red + 0.587 * green + 0.114 * blue;

        totalBrightness += brightness;
        grayscale.push(brightness);
      }

      const averageBrightness =
        totalBrightness / grayscale.length;

      let edgeDifference = 0;
      let edgeCount = 0;

      for (let y = 0; y < 100; y++) {
        for (let x = 0; x < 100; x++) {
          const index = y * 100 + x;

          if (x < 99) {
            edgeDifference += Math.abs(
              grayscale[index] - grayscale[index + 1]
            );
            edgeCount++;
          }

          if (y < 99) {
            edgeDifference += Math.abs(
              grayscale[index] - grayscale[index + 100]
            );
            edgeCount++;
          }
        }
      }

      const sharpness = edgeDifference / edgeCount;

      const isTooDark = averageBrightness < 60;
      const isBlurry = sharpness < 8;

      const messages: string[] = [];

      if (isTooDark) {
        messages.push(
          "Your photo is too dark. Please move to a brighter place."
        );
      }

      if (isBlurry) {
        messages.push(
          "Your photo is blurry. Please hold your camera steady."
        );
      }

      resolve({
        isTooDark,
        isBlurry,
        brightness: Number(averageBrightness.toFixed(2)),
        sharpness: Number(sharpness.toFixed(2)),
        messages
      });
    };

    image.onerror = () => {
      reject(new Error("Unable to load image."));
    };

    image.src = imageData;
  });
}
