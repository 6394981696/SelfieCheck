
const previousSelfies: string[] = [];

export function createImageHash(imageData: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Unable to process image."));
        return;
      }

      canvas.width = 16;
      canvas.height = 16;

      context.drawImage(image, 0, 0, 16, 16);

      const pixels = context.getImageData(0, 0, 16, 16).data;
      const grayscale: number[] = [];

      for (let i = 0; i < pixels.length; i += 4) {
        const gray =
          0.299 * pixels[i] +
          0.587 * pixels[i + 1] +
          0.114 * pixels[i + 2];

        grayscale.push(gray);
      }

      const average =
        grayscale.reduce((total, value) => total + value, 0) /
        grayscale.length;

      const hash = grayscale
        .map((value) => (value >= average ? "1" : "0"))
        .join("");

      resolve(hash);
    };

    image.onerror = () => {
      reject(new Error("Unable to read image."));
    };

    image.src = imageData;
  });
}

export function isDuplicateSelfie(hash: string): boolean {
  const duplicate = previousSelfies.includes(hash);

  if (!duplicate) {
    previousSelfies.push(hash);
  }

  return duplicate;
}
