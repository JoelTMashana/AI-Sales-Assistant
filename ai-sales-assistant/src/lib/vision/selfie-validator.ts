"use client";

const MEDIAPIPE_TASKS_VERSION = "0.10.22-rc.20250304";
const MEDIAPIPE_WASM_ROOT = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_TASKS_VERSION}/wasm`;
const FACE_DETECTOR_MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

const MIN_DETECTION_CONFIDENCE = 0.5;
const MIN_FACE_DIMENSION_RATIO = 0.18;

export type SelfieValidationCode =
  | "ok"
  | "invalid_image"
  | "validation_unavailable"
  | "no_face"
  | "multiple_faces"
  | "face_too_small";

export type SelfieValidationResult = {
  valid: boolean;
  code: SelfieValidationCode;
  message: string;
  metrics: {
    faceCount: number;
    detectionScore: number | null;
    faceWidthRatio: number | null;
    faceHeightRatio: number | null;
  };
};

let faceDetectorPromise: Promise<any> | null = null;

function buildValidationResult(
  code: SelfieValidationCode,
  metrics: SelfieValidationResult["metrics"]
): SelfieValidationResult {
  const messageByCode: Record<SelfieValidationCode, string> = {
    ok: "Selfie accepted.",
    invalid_image: "That file could not be read as an image.",
    validation_unavailable:
      "Selfie validation is unavailable right now. Please try again.",
    no_face: "Upload a clear selfie with one visible face.",
    multiple_faces: "Upload a selfie with only one visible face.",
    face_too_small: "Move closer to the camera so your face fills more of the photo.",
  };

  return {
    valid: code === "ok",
    code,
    message: messageByCode[code],
    metrics,
  };
}

async function loadImageElement(file: File) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const nextImage = new Image();
      nextImage.decoding = "async";
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = () => reject(new Error("Image failed to load"));
      nextImage.src = objectUrl;
    });

    return {
      image,
      revoke: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

async function getFaceDetector() {
  if (typeof window === "undefined") {
    throw new Error("Face detection is only available in the browser.");
  }

  if (!faceDetectorPromise) {
    faceDetectorPromise = (async () => {
      const { FaceDetector, FilesetResolver } = await import(
        "@mediapipe/tasks-vision"
      );

      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);

      return FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: FACE_DETECTOR_MODEL_PATH,
        },
        runningMode: "IMAGE",
        minDetectionConfidence: MIN_DETECTION_CONFIDENCE,
      });
    })().catch((error) => {
      faceDetectorPromise = null;
      throw error;
    });
  }

  return faceDetectorPromise;
}

export async function validateSelfieFile(
  file: File
): Promise<SelfieValidationResult> {
  if (!(file instanceof File) || file.size === 0 || !file.type.startsWith("image/")) {
    return buildValidationResult("invalid_image", {
      faceCount: 0,
      detectionScore: null,
      faceWidthRatio: null,
      faceHeightRatio: null,
    });
  }

  let image: HTMLImageElement;
  let revokeImageUrl: (() => void) | null = null;

  try {
    const loaded = await loadImageElement(file);
    image = loaded.image;
    revokeImageUrl = loaded.revoke;
  } catch {
    return buildValidationResult("invalid_image", {
      faceCount: 0,
      detectionScore: null,
      faceWidthRatio: null,
      faceHeightRatio: null,
    });
  }

  let detector: any;

  try {
    detector = await getFaceDetector();
  } catch (error) {
    console.warn("Failed to initialize MediaPipe FaceDetector:", error);
    revokeImageUrl?.();
    return buildValidationResult("validation_unavailable", {
      faceCount: 0,
      detectionScore: null,
      faceWidthRatio: null,
      faceHeightRatio: null,
    });
  }

  try {
    const detectionResult = detector.detect(image);
    const detections = Array.isArray(detectionResult?.detections)
      ? detectionResult.detections
      : [];
    const faceCount = detections.length;

    if (faceCount === 0) {
      return buildValidationResult("no_face", {
        faceCount,
        detectionScore: null,
        faceWidthRatio: null,
        faceHeightRatio: null,
      });
    }

    if (faceCount > 1) {
      return buildValidationResult("multiple_faces", {
        faceCount,
        detectionScore: null,
        faceWidthRatio: null,
        faceHeightRatio: null,
      });
    }

    const primaryDetection = detections[0];
    const score =
      typeof primaryDetection?.categories?.[0]?.score === "number"
        ? primaryDetection.categories[0].score
        : null;
    const boundingBox = primaryDetection?.boundingBox;
    const faceWidthRatio =
      typeof boundingBox?.width === "number" && image.naturalWidth > 0
        ? boundingBox.width / image.naturalWidth
        : null;
    const faceHeightRatio =
      typeof boundingBox?.height === "number" && image.naturalHeight > 0
        ? boundingBox.height / image.naturalHeight
        : null;
    const largestDimensionRatio = Math.max(faceWidthRatio ?? 0, faceHeightRatio ?? 0);

    if (
      score !== null &&
      score >= MIN_DETECTION_CONFIDENCE &&
      largestDimensionRatio >= MIN_FACE_DIMENSION_RATIO
    ) {
      return buildValidationResult("ok", {
        faceCount,
        detectionScore: score,
        faceWidthRatio,
        faceHeightRatio,
      });
    }

    return buildValidationResult("face_too_small", {
      faceCount,
      detectionScore: score,
      faceWidthRatio,
      faceHeightRatio,
    });
  } catch (error) {
    console.warn("MediaPipe face detection failed:", error);
    return buildValidationResult("validation_unavailable", {
      faceCount: 0,
      detectionScore: null,
      faceWidthRatio: null,
      faceHeightRatio: null,
    });
  } finally {
    revokeImageUrl?.();
  }
}
