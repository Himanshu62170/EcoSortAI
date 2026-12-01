
from fastapi import FastAPI, HTTPException, Request
from predict import WasteModelService

app = FastAPI(
    title="EcoSortAI ML Prediction API",
    description="Waste classification using our trained MobileNetV2 model",
    version="1.0.0"
)

# Load the trained model once when the service starts
try:
    model_service = WasteModelService()
    print("EcoSortAI MobileNetV2 model loaded successfully!")
except Exception as error:
    model_service = None
    print(f"Model loading failed: {error}")


@app.get("/health")
def health_check():
    return {
        "status": "healthy" if model_service else "unavailable",
        "model": "EcoSortAI MobileNetV2"
    }


@app.post("/predict")
async def predict_waste(request: Request):
    if model_service is None:
        raise HTTPException(
            status_code=503,
            detail="Waste classification model is unavailable"
        )

    image_bytes = await request.body()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="No image data received"
        )

    try:
        prediction = model_service.predict(image_bytes)
        return prediction

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Image prediction failed: {str(error)}"
        )
