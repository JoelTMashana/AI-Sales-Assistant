# AI Sales Assistant

AI Sales Assistant is a Next.js fashion-commerce assistant built around three flows:

- conversational product discovery
- AI-powered virtual try-on
- embeddable storefront assistance

This repository is currently tailored to **The Episodes Project** brand and combines OpenAI, MongoDB Vector Search, and Gemini image generation to help shoppers discover pieces, preview outfits, and move items into cart flows.

## What Is In This Repo

### Main shopping assistant

The `/` route is the primary experience:

- chat-driven product search
- product grid with animated result transitions
- product detail overlay
- add-to-cart messaging for embedded storefronts
- selfie upload + product try-on

### Embedded assistant

The `/embed` route wraps the main experience for iframe usage, and `public/widget.js` injects a launcher bubble plus fullscreen iframe overlay.

### Beta try-on app

The beta flow lives at:

- `/beta` - landing page
- `/beta/try-on` - mobile/tablet-first try-on experience with guest access, login/register, and weekly usage credits

### Client portal

The client portal lives at:

- `/client-portal`
- `/client-portal/example-store-7342xw`

It validates product CSVs, generates embeddings, and imports catalogue data into MongoDB.

## Core Features

- OpenAI-powered shopping assistant using a brand-specific prompt and tool-calling search flow
- MongoDB vector search over imported product catalogues
- Product filtering by natural-language category, color, and price cues
- Virtual try-on using Gemini image generation
- Guest try-on limit plus authenticated weekly credit tracking
- Session-based beta authentication stored in MongoDB
- Embeddable storefront widget with `postMessage` integration points
- Experimental speech pipeline for STT/TTS already present in the codebase

## Tech Stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS v4
- Zustand
- MongoDB
- LangChain
- OpenAI (`gpt-4o`, `text-embedding-3-small`, Whisper, TTS)
- Google Gemini image generation

## How It Works

### Search and chat flow

1. Products are imported from CSV through `/api/import`.
2. Each product gets an embedding generated with `text-embedding-3-small`.
3. Documents are stored in MongoDB `products`.
4. `/api/chat` can call the `searchProducts` tool.
5. `searchProductsCore()` runs MongoDB `$vectorSearch` against `products_vector_index`.
6. The assistant responds in a curated brand voice and the product grid updates in the UI.

### Try-on flow

There are two entry points:

- Main app: upload a selfie, then tap `Try on` on a product card
- Beta app: upload a selfie and a garment screenshot directly

`/api/try-on` accepts:

- `userImage`
- `garmentImage` or `garmentImageUrl`
- `garmentPrompt`

The route sends both images to Gemini and returns the generated image blob.

### Beta auth and credits

- Guests get one try-on via cookie
- Authenticated users get weekly credits
- Credits default to `10` per ISO week
- Sessions are stored server-side in MongoDB and identified by a cookie token whose hash is stored in the database

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create `.env.local`

```env
MONGODB_URI=your_mongodb_connection_string
OPENAI_API_KEY=your_openai_key
GEMINI_API_KEY=your_gemini_key

OPENAI_CHAT_MODEL=gpt-4o
MONGO_DB_NAME=store
SEARCH_DEBUG=false

BETA_TRYON_WEEKLY_LIMIT=10
AUTH_SESSION_TTL_DAYS=30
AUTH_BCRYPT_ROUNDS=12

# Optional. If set, any product image host used for try-on must be listed here.
ALLOWED_IMAGE_HOSTS=
```

### 3. Initialize beta auth collections

```bash
npm run db:init-beta-schema
```

This script creates the beta-related MongoDB collections and indexes:

- `users`
- `sessions`
- `weekly_credits`
- `tryon_events`

### 4. Create the product vector index

The search flow expects a MongoDB Atlas Vector Search index named `products_vector_index` on the `products` collection.

Use the bootstrap script:

```bash
npm run db:init-product-index
```

This creates the index via Atlas Search, not the regular MongoDB index list.

Use:

- vector field: `embedding`
- dimensions: `1536`
- similarity: `cosine`
- filterable fields: `category`, `price`, `option1_value`, `storeId`, `gender`

If you inspect Atlas manually, check the `Search Indexes` tab for the `products` collection. It will not appear under the standard `Indexes` tab.

Without that index, `/api/search` and chat-driven catalogue search will fail.

### 5. Start the app

```bash
npm run dev
```

Open `http://localhost:3000`.

## Importing Catalogue Data

The CSV import flow expects these headers:

```text
slug,title,description,gender,category,price,option1_name,option1_value,stock,image,url,sku,id
```

Flow:

1. Open `/client-portal`
2. Validate the CSV
3. Import it into MongoDB

During import the app:

- cleans title, price, stock, and color values
- generates OpenAI embeddings for each product
- stores products in MongoDB with an `embedding` field

## Available Scripts

- `npm run dev` - start local development server
- `npm run build` - production build
- `npm run start` - start production server
- `npm run lint` - run ESLint
- `npm run db:init-beta-schema` - create beta auth/credits collections and indexes

## Important Routes

- `/` - main AI shopping assistant
- `/embed` - iframe wrapper for the assistant
- `/beta` - beta landing page
- `/beta/try-on` - mobile-first try-on app
- `/client-portal` - CSV validation/import UI
- `/api/chat` - shopping assistant chat endpoint
- `/api/search` - direct product search endpoint
- `/api/try-on` - Gemini try-on endpoint
- `/api/import` - CSV validate/import endpoint
- `/api/auth/register` - beta account creation
- `/api/auth/login` - beta login
- `/api/auth/logout` - beta logout
- `/api/me` - authenticated beta profile + credit state
- `/api/stt` - speech-to-text
- `/api/tts` - text-to-speech

## Embed Integration Notes

The assistant is designed to work inside a storefront iframe.

Current message contract:

- assistant to host: `AI_ASSISTANT_CLOSE`
- assistant to host: `ADD_TO_CART`
- host to assistant: `CART_UPDATED`

`public/widget.js` currently points at a deployed production URL. If you self-host or run locally, update:

- `public/widget.js`
- `src/config/brand-config.ts`

## Project Structure

```text
src/
  app/
    api/                API routes for chat, search, try-on, auth, import, STT/TTS
    beta/               Beta landing page and mobile try-on experience
    client-portal/      Catalogue import UI
    components/         Main storefront assistant UI
    controllers/        Client-side orchestration hooks
    audio/              Recorder/playback voice pipeline
    services/           Client helpers for LLM, STT, and TTS
  config/
    brand-config.ts     Brand-specific settings and embed config
  lib/
    auth.ts             Session and password utilities
    mongodb.js          MongoDB client
    searchProductsCore.ts  Vector search logic
scripts/
  init-beta-schema.mjs  MongoDB setup for beta auth and credits
public/
  widget.js             Embeddable launcher script
test/
  sample images for manual try-on testing
```

## Current Implementation Notes

- The assistant prompt, copy, and catalogue language are hard-coded for **The Episodes Project**
- `/api/cart/add` is a stub and does not connect to a real commerce backend
- `public/widget.js` uses a hard-coded production iframe URL
- the beta history panel is currently mock UI; `tryon_events` exists but is not yet written to or read from
- voice recording, STT, and TTS plumbing exist, but the current pages do not mount the voice panel
- `/api/import` currently imports into a hard-coded `demo-store` dataset
- `/beta/try-on` is intentionally mobile/tablet-first and shows a placeholder on desktop widths

## Notes For Future Cleanup

If you want to turn this into a multi-brand platform, the main things to extract first are:

- brand prompt configuration
- embed origin and iframe URL config
- catalogue/store scoping in `/api/import`
- cart integration
- persisted try-on history
