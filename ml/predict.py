"""
EcoSort AI — Standalone MobileNetV2 Waste Inference Module

Preprocesses RGB images to 160x160 pixels using Pillow and MobileNetV2
normalization, loading the trained Keras model once at module startup.
"""

from __future__ import annotations

import io
from pathlib import Path
from typing import Dict

import numpy as np
from PIL import Image
import tensorflow as tf
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

IMAGE_SIZE = (224, 224)
CLASS_NAMES = ["cardboard", "glass", "metal", "paper", "plastic", "trash"]
DEFAULT_MODEL_PATH = Path("ml/models/ecosort_mobilenetv2.keras")


class WasteModelService:
    def __init__(self, model_path: Path = DEFAULT_MODEL_PATH) -> None:
        if not model_path.exists():
            raise FileNotFoundError(
                f"Trained MobileNetV2 model file not found at '{model_path}'."
            )
        self.model = tf.keras.models.load_model(model_path)

    def preprocess(self, image_bytes: bytes) -> np.ndarray:
        with Image.open(io.BytesIO(image_bytes)) as img:
            rgb_img = img.convert("RGB").resize(IMAGE_SIZE, Image.Resampling.BILINEAR)
            arr = np.asarray(rgb_img, dtype=np.float32)
        batch = np.expand_dims(arr, axis=0)
        return preprocess_input(batch)

    def predict(self, image_bytes: bytes) -> Dict[str, object]:
        tensor = self.preprocess(image_bytes)
        probs = self.model.predict(tensor, verbose=0)[0]
        top_idx = int(np.argmax(probs))
        return {
            "predicted_category": CLASS_NAMES[top_idx],
            "confidence_score": float(round(float(probs[top_idx]), 4)),
            "probabilities": {
                cls_name: float(round(float(probs[idx]), 4))
                for idx, cls_name in enumerate(CLASS_NAMES)
            },
        }
