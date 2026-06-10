import os
import pickle
import re
import sys

CATEGORIES = {
    "Technology": ["ai", "software", "computer", "code", "app", "data", "robot", "cloud"],
    "Health": ["health", "doctor", "fitness", "medicine", "disease", "hospital", "wellness"],
    "Education": ["student", "teacher", "school", "university", "learn", "course", "exam"],
    "Politics": ["government", "election", "policy", "minister", "vote", "parliament"],
    "Sports": ["sport", "match", "football", "cricket", "team", "score", "player"],
    "Entertainment": ["movie", "music", "celebrity", "show", "film", "drama", "artist"],
    "Science": ["science", "research", "space", "physics", "biology", "experiment"],
    "Lifestyle": ["travel", "food", "fashion", "home", "life", "culture", "habit"],
}

def clean_text(text):
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip().lower()

def fallback_category(text):
    scores = {category: sum(1 for keyword in keywords if keyword in text) for category, keywords in CATEGORIES.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else "Uncategorized"

def predict_with_model(text):
    base_dir = os.path.dirname(__file__)
    with open(os.path.join(base_dir, "nb_model.pkl"), "rb") as model_file:
        model = pickle.load(model_file)
    with open(os.path.join(base_dir, "vectorizer.pkl"), "rb") as vectorizer_file:
        vectorizer = pickle.load(vectorizer_file)
    return model.predict(vectorizer.transform([text]))[0]

if __name__ == "__main__":
    cleaned = clean_text(sys.argv[1] if len(sys.argv) > 1 else "")
    try:
        print(predict_with_model(cleaned))
    except Exception:
        print(fallback_category(cleaned))
