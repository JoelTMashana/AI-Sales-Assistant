import os
import pandas as pd
from pymongo import MongoClient
from dotenv import load_dotenv
from openai import OpenAI
from tqdm import tqdm
import re

# Load environment variables
load_dotenv(".env.local")

MONGO_URI = os.getenv("MONGODB_URI")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

if not MONGO_URI:
    raise ValueError("MONGODB_URI not found in .env.local")
if not OPENAI_API_KEY:
    raise ValueError("OPENAI_API_KEY not found in .env.local")

client = MongoClient(MONGO_URI)
db = client["store"]
collection = db["products"]

openai_client = OpenAI(api_key=OPENAI_API_KEY)

# Read CSV
csv_path = "scripts/client_data/product_data/example_data.csv"
df = pd.read_csv(csv_path)

print("Successfully read CSV Data")

# Clean up NaN / empty values
df = df.where(pd.notnull(df), None)
df = df.replace(r"^\s*$", None, regex=True)

# Convert to list of dicts
records = df.to_dict(orient="records")
print(f"Prepared {len(records)} records for insertion")

# Delete old records
delete_result = collection.delete_many({})
print(f"Deleted {delete_result.deleted_count} old records from MongoDB")

def clean_title(raw):
    """
    Remove weird line breaks / multiple spaces in the title.
    Example: "Vienna\nSuede   Contrast" -> "Vienna Suede Contrast"
    """
    if not raw:
        return raw
    # collapse any whitespace (newlines, tabs, double spaces) into a single space
    return re.sub(r"\s+", " ", str(raw)).strip()

def clean_price(raw):
    """
    Turn '£180' or '180' -> 180 (int).
    Turn '£180.50' -> 180.50 (float).
    If not parseable, return None.
    """
    if raw is None:
        return None
    # remove currency symbols and commas
    cleaned = re.sub(r"[^\d\.]", "", str(raw))
    if cleaned == "":
        return None
    # decide int vs float
    if "." in cleaned:
        try:
            return float(cleaned)
        except ValueError:
            return None
    else:
        try:
            return int(cleaned)
        except ValueError:
            return None

def clean_stock(raw):
    """
    Ensure stock is an int if possible.
    """
    if raw is None:
        return None
    try:
        return int(raw)
    except (ValueError, TypeError):
        return None

def clean_color(raw):
    """
    Normalise color to lowercase for consistent filtering.
    Example: 'Black' -> 'black', 'STONE GREY' -> 'stone grey'
    """
    if raw is None:
        return None
    return str(raw).strip().lower()


# Generate embeddings + insert new data
for product in tqdm(records, desc="Embedding & Inserting"):

    # ---- normalise fields BEFORE embedding / insert ----
    product["title"] = clean_title(product.get("title"))
    product["price"] = clean_price(product.get("price"))
    product["stock"] = clean_stock(product.get("stock"))
    
    product["option1_value"] = clean_color(product.get("option1_value"))

    # build text for embedding using the cleaned values
    text_parts = [
        f"Title: {product.get('title', '')}",
        f"Description: {product.get('description', '')}",
        f"Category: {product.get('category', '')}",
        f"Color: {product.get('option1_value', '')}",
        f"Gender: {product.get('gender', '')}",
        f"Price: £{product.get('price', '')}",
        f"Stock: {product.get('stock', '')}",
    ]

    # filter out empty fragments, join cleanly
    text = " | ".join(p for p in text_parts if p and p.strip() != "|").strip()

    try:
        response = openai_client.embeddings.create(
            model="text-embedding-3-small",
            input=text
        )
        embedding = response.data[0].embedding

        product["embedding"] = embedding

        # finally insert into Mongo
        collection.insert_one(product)

    except Exception as e:
        print(f"Failed embedding for: {product.get('slug', 'unknown')} — {e}")

print(f"Inserted {len(records)} new records with embeddings.")

client.close()
print("Done.")
