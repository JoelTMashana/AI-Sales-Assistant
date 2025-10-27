import os
import pandas as pd
from pymongo import MongoClient
from dotenv import load_dotenv
from openai import OpenAI
from tqdm import tqdm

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

# Generate embeddings + insert new data
for product in tqdm(records, desc="Embedding & Inserting"):
    
    text_parts = [
        f"Title: {product.get('title', '')}",
        f"Description: {product.get('description', '')}",
        f"Category: {product.get('category', '')}",
        f"Color: {product.get('option1_value', '')}",
        f"Gender: {product.get('gender', '')}",
        f"Price: £{product.get('price', '')}",
        f"Stock: £{product.get('stock', '')}",
    ]

    text = " | ".join([p for p in text_parts if p and p != " | "]).strip()

    try:
        response = openai_client.embeddings.create(
            model="text-embedding-3-small",
            input=text
        )
        embedding = response.data[0].embedding
        product["embedding"] = embedding
        collection.insert_one(product)

    except Exception as e:
        print(f"Failed embedding for: {product.get('slug', 'unknown')} — {e}")

print(f"Inserted {len(records)} new records with embeddings.")

client.close()
print("Done.")
