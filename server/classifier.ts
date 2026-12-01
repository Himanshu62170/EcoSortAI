
import { WASTE_CLASSES, type WasteCategoryKey } from './db.ts';

export interface ClassificationPrediction {
  predicted_category: WasteCategoryKey;
  confidence_score: number;
  probabilities: Record<WasteCategoryKey, number>;
  material_notes: string;
  custom_disposal_tip: string;
}

export class ModelUnavailableError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 503) {
    super(message);
    this.name = 'ModelUnavailableError';
    this.statusCode = statusCode;
  }
}

export async function classifyWasteImage(
  imageBuffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png'
): Promise<ClassificationPrediction> {
  try {
    const mlServiceUrl =
      process.env.ML_SERVICE_URL || 'http://127.0.0.1:8001';

    const response = await fetch(`${mlServiceUrl}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': mimeType,
      },
      body: new Uint8Array(imageBuffer),
    });

    if (!response.ok) {
      throw new ModelUnavailableError(
        `EcoSortAI ML service returned status ${response.status}.`,
        response.status === 503 ? 503 : 400
      );
    }

    const prediction = await response.json() as {
      predicted_category: string;
      confidence_score: number;
      probabilities: Record<string, number>;
    };
    console.log('[ML PREDICTION RECEIVED BY EXPRESS]', prediction);

    const predictedCategory = prediction.predicted_category;

    if (!WASTE_CLASSES.includes(predictedCategory as WasteCategoryKey)) {
      throw new Error('Invalid waste category returned by ML model.');
    }

    const probabilities = {} as Record<WasteCategoryKey, number>;

    for (const category of WASTE_CLASSES) {
      const value = Number(prediction.probabilities?.[category]);

      if (!Number.isFinite(value) || value < 0 || value > 1) {
        throw new Error(`Invalid probability for ${category}.`);
      }

      probabilities[category] = value;
    }

    const probabilitySum = Object.values(probabilities).reduce(
      (sum, value) => sum + value,
      0
    );

    if (Math.abs(probabilitySum - 1) > 0.01) {
      throw new Error('ML model returned invalid probability totals.');
    }

    return {
      predicted_category: predictedCategory as WasteCategoryKey,
      confidence_score: probabilities[predictedCategory as WasteCategoryKey],
      probabilities,
      material_notes:
        `Classified using EcoSortAI's trained MobileNetV2 model. Predicted material category: ${predictedCategory}.`,
      custom_disposal_tip:
        'Follow the local recycling guidelines for this material. Empty and clean the item before disposal where appropriate.',
    };
  } catch (error) {
    if (error instanceof ModelUnavailableError) {
      throw error;
    }

    console.error('EcoSortAI MobileNetV2 classification error:', error);

    throw new ModelUnavailableError(
      'EcoSortAI classification service is temporarily unavailable.',
      503
    );
  }
}
