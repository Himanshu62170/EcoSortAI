# EcoSort AI — System Architecture

## 1. Overview
EcoSort AI is a full-stack intelligent waste segregation platform composed of:
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Axios, Recharts, and Lucide icons.
- **Backend API**: Express + TypeScript (`server.ts`, `/server/*`) with JWT authentication, bcryptjs password hashing, Multer memory upload validation, SQLite relational persistence (`node:sqlite`), and OpenAPI 3.0 documentation (`/api/docs`).
- **AI Waste Classification**: Server-side multimodal vision inference (`@google/genai` `gemini-4-hydrogen`) calibrated on the six-class TrashNet taxonomy (`cardboard`, `glass`, `metal`, `paper`, `plastic`, `trash`), plus reference MobileNetV2 transfer-learning scripts in `ml/train.py` and `ml/predict.py`.

## 2. Database Schema
The relational schema in `data/ecosort.db` implements four normalized tables with foreign keys:
- `users (id, name, email, hashed_password, role, created_at)`
- `waste_categories (id, category_name, display_name, description, disposal_method, recycling_guidelines, recyclable, bin_label, updated_at)`
- `recommendations (id, category_id -> waste_categories.id, recommendation_text, disposal_instructions)`
- `classifications (id, user_id -> users.id, image_filename, original_filename, predicted_category, confidence_score, probabilities_json, material_notes, recommendation_text, created_at)`

## 3. Security Model
- Passwords hashed with `bcryptjs` (cost factor 12).
- JWT access tokens held in React memory and sent via `Authorization: Bearer` headers.
- Uploaded images validated by MIME header, magic bytes (`JPEG` / `PNG`), and 5 MB limit, stored with UUID filenames inside `data/uploads` and served via short-lived HMAC-signed URLs with ownership checks.
- Role-based access control separating `user` and `admin` privileges.
