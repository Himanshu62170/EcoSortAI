# EcoSort AI — Technical Report

## Abstract
EcoSort AI addresses household waste mis-segregation by combining computer vision classification, structured material guidelines, and user-specific analytics in a unified web platform.

## 1. Taxonomy & Classification Pipeline
Waste specimens are classified into six standardized TrashNet categories:
1. `cardboard` — Corrugated shipping boxes and rigid paperboard.
2. `glass` — Clear, green, and amber container glass.
3. `metal` — Aluminum cans and steel food tins.
4. `paper` — Office paper, newspapers, and kraft paper sheets.
5. `plastic` — PET (#1) and HDPE (#2) rigid containers.
6. `trash` — Multi-layer wrappers, soiled composites, and non-recyclable residual items.

For each image upload, the backend returns:
- Primary predicted category
- Confidence score (`0.0` to `1.0`)
- Normalized six-class probability distribution
- Visual material observations and tailored disposal instructions

## 2. Sustainable Development Alignment
- **SDG 11 (Sustainable Cities and Communities)**: Supports consistent source-level sorting to reduce downstream municipal contamination.
- **SDG 12 (Responsible Consumption and Production)**: Surfaces actionable preparation habits (rinsing containers, flattening cartons, keeping paper dry).
- **SDG 13 (Climate Action)**: Serves as an educational prototype demonstrating applied computer vision in environmental literacy without making unverified carbon claims.
