from fastapi import FastAPI, File, UploadFile
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
import tensorflow as tf
import numpy as np
from PIL import Image
import io

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

model = tf.keras.models.load_model("model.keras")

IMG_SIZE = 227

class_names = ["Negative", "Positive"]
# Negative = No Crack
# Positive = Crack


def preprocess_image(image_bytes):
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    image = image.resize((IMG_SIZE, IMG_SIZE))

    image_array = np.array(image) / 255.0
    image_array = np.expand_dims(image_array, axis=0)

    return image_array


@app.get("/", response_class=HTMLResponse)
def home():
    return FileResponse("templates/index.html")


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    image_bytes = await file.read()
    processed_image = preprocess_image(image_bytes)

    prediction = model.predict(processed_image)

    predicted_class = np.argmax(prediction[0])
    confidence = prediction[0][predicted_class]

    if predicted_class == 1:
        result = "Positive - Crack Detected"
    else:
        result = "Negative - No Crack"

    return {
        "prediction": result,
        "confidence": round(float(confidence) * 100, 2)
    }