"""
EcoSort AI — MobileNetV2 Transfer Learning Training Pipeline (TrashNet 6-Class)

Trains an image classifier on the TrashNet dataset (cardboard, glass, metal,
paper, plastic, trash) using MobileNetV2 pretrained on ImageNet with 160x160
RGB inputs and evaluates with Scikit-learn metrics.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

IMAGE_SIZE = (160, 160)
BATCH_SIZE = 32
EPOCHS = 15
CLASS_NAMES = ["cardboard", "glass", "metal", "paper", "plastic", "trash"]


def build_datasets(dataset_dir: Path):
    train_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=0.2,
        subset="training",
        seed=42,
        image_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        class_names=CLASS_NAMES,
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=0.2,
        subset="validation",
        seed=42,
        image_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        class_names=CLASS_NAMES,
    )

    autotune = tf.data.AUTOTUNE
    return train_ds.prefetch(autotune), val_ds.prefetch(autotune)


def build_model(num_classes: int = len(CLASS_NAMES)) -> tf.keras.Model:
    data_augmentation = models.Sequential(
        [
            layers.RandomFlip("horizontal"),
            layers.RandomRotation(0.15),
            layers.RandomZoom(0.1),
        ],
        name="augmentation",
    )

    base_model = MobileNetV2(
        input_shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    inputs = layers.Input(shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3))
    x = data_augmentation(inputs)
    x = preprocess_input(x)
    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation="softmax")(x)

    model = models.Model(inputs, outputs, name="ecosort_mobilenetv2")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model


def train(dataset_dir: str = "dataset", output_dir: str = "ml/models"):
    dataset_path = Path(dataset_dir)
    if not dataset_path.exists():
        raise FileNotFoundError(
            f"TrashNet dataset directory not found at '{dataset_path.resolve()}'."
        )

    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    train_ds, val_ds = build_datasets(dataset_path)
    model = build_model()

    callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=3, restore_best_weights=True
        )
    ]

    model.fit(train_ds, validation_data=val_ds, epochs=EPOCHS, callbacks=callbacks)

    # Evaluate on validation split
    y_true, y_pred = [], []
    for images, labels in val_ds:
        preds = model.predict(images, verbose=0)
        y_true.extend(labels.numpy().tolist())
        y_pred.extend(np.argmax(preds, axis=1).tolist())

    report = classification_report(
        y_true, y_pred, target_names=CLASS_NAMES, output_dict=True
    )
    cm = confusion_matrix(y_true, y_pred).tolist()

    model_file = out_path / "ecosort_mobilenetv2.keras"
    model.save(model_file)

    metrics_file = out_path / "evaluation_metrics.json"
    metrics_file.write_text(
        json.dumps(
            {
                "classes": CLASS_NAMES,
                "classification_report": report,
                "confusion_matrix": cm,
            },
            indent=2,
        )
    )
    print(f"Saved trained model to {model_file}")


if __name__ == "__main__":
    train(
        dataset_dir=os.environ.get("TRASHNET_DATASET_DIR", "dataset"),
        output_dir=os.environ.get("MODEL_OUTPUT_DIR", "ml/models"),
    )
