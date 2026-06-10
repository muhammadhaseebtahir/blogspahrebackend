import os
import pickle
import re
import sys

BLOCKED_TERMS = ["idiot", "stupid", "hate you", "kill yourself", "shut up"]

def clean_text(text):
    text = re.sub(r"\s+", " ", text)
    return text.strip().lower()

def fallback_moderation(text):
    return "inappropriate" if any(term in text for term in BLOCKED_TERMS) else "safe"

def predict_with_model(text):
    base_dir = os.path.dirname(__file__)
    with open(os.path.join(base_dir, "svm_model.pkl"), "rb") as model_file:
        model = pickle.load(model_file)
    with open(os.path.join(base_dir, "svm_vectorizer.pkl"), "rb") as vectorizer_file:
        vectorizer = pickle.load(vectorizer_file)
    return model.predict(vectorizer.transform([text]))[0]

if __name__ == "__main__":
    cleaned = clean_text(sys.argv[1] if len(sys.argv) > 1 else "")
    try:
        print(predict_with_model(cleaned))
    except Exception:
        print(fallback_moderation(cleaned))
