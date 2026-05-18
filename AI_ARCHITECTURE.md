# 🤖 SawtCoop AI Architecture & Pipeline

## Overview
SawtCoop is a **multimodal AI-powered marketplace** that converts product photos + voice notes in Moroccan Darija into professional e-commerce listings in 3 languages (French, Arabic, English).

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     REACT FRONTEND (Vite)                       │
│  - Photo/Voice Capture                                          │
│  - Base64 encoding & compression                                │
│  - Real-time UI state management                                │
└──────────────────┬──────────────────────────────────────────────┘
                   │ HTTP POST (50MB payload)
                   ↓
┌─────────────────────────────────────────────────────────────────┐
│              BACKEND API (Express.js/Node)                      │
│  ├─ /api/analyze          [Gemini Vision + Audio]              │
│  ├─ /api/transcribe-darija [Gemini Audio Recognition]          │
│  ├─ /api/whisper          [HF Whisper-v3 Fallback]            │
│  ├─ /api/enhance-image    [Stability AI 5-step Pipeline]       │
│  └─ /api/status           [Feature availability check]          │
└──────────────────┬──────────────────────────────────────────────┘
                   │
        ┌──────────┼──────────┬─────────────┐
        ↓          ↓          ↓             ↓
    ┌────────┐ ┌──────────┐ ┌────────┐ ┌────────────┐
    │ Google │ │ Hugging  │ │Stability│ │   Sharp   │
    │Gemini  │ │  Face    │ │   AI   │ │(local img)│
    │ 2.5    │ │ Whisper  │ │API v2  │ │processing │
    │ Flash  │ │  Large   │ └────────┘ └────────────┘
    │        │ │   v3    │
    └────────┘ └──────────┘
```

---

## 🔄 Complete AI Pipeline

### **PHASE 1: INPUT CAPTURE (Frontend)**

#### 1.1 Image Capture
- User takes photo or selects from gallery
- Max resolution: browser/device native
- Format: JPEG/PNG, automatic
- Encoding: Base64 compression for HTTP

#### 1.2 Audio Recording (Darija)
- WebAPI: MediaRecorder
- Format: WebM audio/webm
- Duration: 5-30 seconds typical
- Encoding: Base64 for transmission

---

### **PHASE 2: MULTIMODAL ANALYSIS (Gemini 2.5 Flash)**

**Endpoint:** `POST /api/analyze`

**Gemini Model:** `gemini-2.5-flash-lite`

**System Prompt Architecture:**
```javascript
"You are the AI engine of SawtCoop, a marketplace for 
Moroccan rural cooperatives. Analyze both product photo 
and Darija voice note. Create professional e-commerce 
listing in 3 languages."
```

**Input Pipeline:**
```
{
  "imageBase64": "string (JPEG/PNG)",
  "imageMimeType": "string (image/jpeg|image/png)",
  "audioBase64": "string (WebM)",
  "audioMimeType": "string (audio/webm)"
}
```

**Vision Analysis (Image):**
- Product appearance, materials, color, texture
- Quality assessment, artisanal markers
- Photography composition feedback
- Suggested category detection

**Audio Analysis (Darija):**
- Automatic transcription to Arabic script
- Translation to French
- Product name extraction
- Feature/benefit identification
- Regional origin detection

**JSON Output Structure:**
```json
{
  "productName": "Miel de Thym Sauvage",
  "titreAR": "عسل الزعتر البري",
  "category": "Miel|Argan|Herbes|Céréales|Artisanat|Cosmétique|Textile|Amlou",
  "darijaTranscript": "هذا عسل الزعتر...",
  "darijaTranslation": "C'est du miel de thym...",
  
  "descriptionFR": "2-3 sentences, warm poetic tone",
  "descriptionAR": "نصوص عربية فصحى، 2-3 جمل",
  "descriptionEN": "2-3 sentences professional English",
  
  "pointsForts": [
    "Selling point 1 (FR)",
    "Selling point 2 (FR)",
    "Selling point 3 (FR)"
  ],
  
  "appelAction": "Call to action in French (max 15 words)",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  
  "suggestedPrice": 140,
  "priceUnit": "pot|kg|litre|pièce|sachet|flacon",
  "priceReasoning": "Prix aligné sur le marché... (FR)",
  
  "isOrganic": true|false,
  "region": "Haut Atlas|Souss|Rif|Moyen Atlas|Marrakech|Draa"
}
```

**Processing Time:** 8-15 seconds

**Fallback (No API Key):** Returns mock result after 3.4s delay

---

### **PHASE 3: AUDIO TRANSCRIPTION LAYER**

#### 3.1 Gemini Native Darija Recognition
**Endpoint:** `POST /api/transcribe-darija`

**Prompt:**
```
"Transcris exactement ce que dit cette personne en Darija 
marocain (دارجة). Garde les mots français tels quels. 
Réponds UNIQUEMENT avec la transcription, rien d'autre."
```

- Direct Darija → Arabic script output
- Integrates code-switching (Darija + French)
- Best for mixed-language recordings

#### 3.2 Whisper Large v3 Fallback
**Endpoint:** `POST /api/whisper`

**Provider:** HuggingFace Inference API

**Model:** `openai/whisper-large-v3`

**Features:**
- Multilingual support (FR, AR, EN fallback)
- 60-second timeout with auto-retry
- Handles 503 errors with exponential backoff
- Works if HF_TOKEN available

**Processing:**
```javascript
while (Date.now() < deadline) {
  try {
    POST /models/openai/whisper-large-v3
    [Authorization: Bearer HF_TOKEN]
    [Body: raw audio bytes]
    
    if (503) → wait(estimated_time) → retry
    if (200) → return {text: "..."}
  } catch → return null
}
```

---

### **PHASE 4: IMAGE ENHANCEMENT PIPELINE (Stability AI)**

**Endpoint:** `POST /api/enhance-image`

**Chain:** 5-step transformation = Professional product photography

#### **Step 1: Background Removal**
```
Input: Raw product photo (any background)
API: Stability AI: /v2beta/stable-image/edit/remove-background
Output: PNG with transparent background
Time: ~2 seconds
Credit: 1 credit
```

#### **Step 2: SD3.5 Image-to-Image Enhancement**
```
Input: PNG (no background)
Model: sd3.5-large
Mode: image-to-image (non-generative)
Prompt: Ultra-premium product photography...
Strength: 0.28 (subtle enhancement, preserve original)
Output: JPEG enhanced
Time: ~3-4 seconds
Credit: 1 credit
```

**Marketing Prompt:**
```
"ultra-premium product photography, pure white seamless 
background, professional three-point studio lighting, 
subtle soft shadow beneath product, razor-sharp details, 
luxury commercial advertisement, Leica lens rendering, 
8K resolution, color-graded, hero shot, award-winning 
art direction"
```

**Negative Prompt:**
```
"blurry, noise, grain, artifacts, watermark, text, logo, 
ugly background, bad lighting, overexposed, underexposed"
```

#### **Step 3: Shadow & Background (Local Processing)**
```
Input: Enhanced JPEG
Algorithm: SVG ellipse (sharp blur) + white background
Processing:
  - Calculate canvas: width * 1.4, height * 1.3
  - Position product: centered, offset top -4%
  - Shadow: ellipse under product, 24% opacity
  - Blur: 20px Gaussian
Output: JPEG with seamless white background
Time: ~1 second
Credit: 0 (local Sharp library)
```

#### **Step 4: Color Grading & Vignette (Local)**
```
Input: JPEG with shadow
Filters Applied:
  - Brightness: +5%
  - Saturation: +20%
  - Contrast: +15% (linear centered on 128)
  - Sharpness: +40% (Laplacian sigma=0.8)
  
Vignette:
  - Radial gradient overlay
  - 18% darkening at edges
  - Smooth radial falloff

Output: JPEG graded
Time: ~500ms
Credit: 0 (local Sharp)
```

#### **Step 5: AI Upscale 4K**
```
Input: Color-graded JPEG (resized if > 1M pixels)
API: Stability AI: /v2beta/stable-image/upscale/fast
Algorithm:
  if (width × height > 1,048,576 px) {
    ratio = √(1M / total)
    resize(width * ratio, height * ratio)
  }
Model: Stability Upscale v2
Output: High-res JPEG (4K ~2048×2048px)
Time: ~2-3 seconds
Credit: 1 credit
```

**Total Time:** 8-12 seconds  
**Total Credits:** 3 per image enhancement

---

### **PHASE 5: OUTPUT FORMATTING**

**Frontend State After Analysis:**
```javascript
{
  originalImage: base64,
  enhancedImage: base64,          // if Stability enabled
  
  analysis: {
    productName,
    titreAR,
    category,
    descriptions: { FR, AR, EN },
    darijaTranscript,
    darijaTranslation,
    pointsForts: [],
    appelAction,
    hashtags,
    suggestedPrice,
    priceUnit,
    region,
    isOrganic
  },
  
  audioTranscription: "Darija transcript"
}
```

**UI Workflow:**
1. Show enhanced image preview
2. Display descriptions in 3 languages
3. Allow price adjustment
4. Tag review & editing
5. Publish to marketplace

---

## 🔌 API Endpoints Reference

### **1. Status Check**
```
GET /api/status
Response: { gemini: bool, hf: bool, stability: bool }
```

### **2. Product Analysis**
```
POST /api/analyze
Body: {
  imageBase64: string,
  imageMimeType: "image/jpeg" | "image/png",
  audioBase64?: string,
  audioMimeType?: "audio/webm"
}
Response: ProductAnalysis JSON
```

### **3. Darija Transcription**
```
POST /api/transcribe-darija
Body: { audioBase64, audioMimeType }
Response: { text: "Darija transcript" }
```

### **4. Audio Transcription (Whisper)**
```
POST /api/whisper
Body: { audioBase64, mimeType }
Response: { text: "Transcription" }
```

### **5. Image Enhancement**
```
POST /api/enhance-image
Body: { base64, mimeType: "image/jpeg" | "image/png" }
Response: {
  dataUrl: "data:image/jpeg;base64,...",
  base64: string,
  mimeType: "image/jpeg"
}
```

---

## 📦 AI Models Used

| Component | Model | Provider | Purpose |
|-----------|-------|----------|---------|
| **Vision + Audio** | Gemini 2.5 Flash | Google | Multimodal product analysis |
| **Darija Transcription** | Gemini 2.5 Flash | Google | Native Moroccan dialect support |
| **Audio Fallback** | Whisper Large v3 | OpenAI/HF | Multilingual transcription |
| **Background Removal** | Stable Image | Stability AI | Segment product from background |
| **Enhancement** | SD 3.5 Large | Stability AI | Image-to-image enhancement |
| **Upscaling** | Stable Upscale v2 | Stability AI | 4K output resolution |
| **Local Processing** | Sharp | npm | Color grading, shadows, vignette |

---

## 🔐 Environment Variables Required

```env
# Google Gemini API
VITE_GEMINI_API_KEY=AIzaSy...

# HuggingFace (Whisper)
VITE_HF_TOKEN=hf_...

# Stability AI
VITE_STABILITY_API_KEY=sk-...
```

---

## 💰 API Cost Estimation

### Per Product Listing (Complete Analysis):
- **Gemini Analysis:** $0.001 (flash pricing, multimodal)
- **Image Background Removal:** 1 credit (~$0.01)
- **SD3.5 Enhancement:** 1 credit (~$0.01)
- **4K Upscale:** 1 credit (~$0.01)
- **Total per product:** ~$0.04 USD

### Monthly (100 products):
- **Gemini:** $0.10
- **Stability:** ~$3.00
- **Total:** ~$3.10 USD

### Cost Optimizations:
✓ Local Sharp processing (shadows, color grading, vignette) = 0 cost
✓ Gemini Flash (70% cheaper than Pro)
✓ Optional enhancement (user-triggered, not mandatory)
✓ Darija transcription native in Gemini (no extra call needed)

---

## 🎯 Feature Flags & Graceful Degradation

```javascript
// Frontend checks availability:
hasRealKey() → shows full AI features
hasHFToken() → enables Whisper transcription
hasStabilityKey() → enables image enhancement

// Graceful fallbacks:
- No Gemini? → Mock result after 3.4s
- No Whisper? → Null (Gemini handles Darija directly)
- No Stability? → Uses original image, no enhancement

// State:
let _status = { gemini: false, hf: false, stability: false }
await initStatus() // fetches from /api/status
```

---

## 📱 Multimodal Flow Example

```
User Takes Photo of Honey Jar + Speaks in Darija
     ↓
Image: 2400×1600px JPEG + Audio: 12sec WebM
     ↓
Frontend Base64 encode → POST /api/analyze
     ↓
BACKEND PROCESSES:
  1. Gemini receives image + audio
  2. Vision: analyzes jar, identifies honey, color, clarity
  3. Audio: transcribes Darija → "هذا عسل جبلي، خالص"
  4. Returns: Name, descriptions (FR/AR/EN), price suggestion
     ↓
     Optionally: /api/enhance-image 
     (5 steps → premium product photo)
     ↓
Frontend displays:
  - Original + Enhanced image side-by-side
  - "Miel de Montagne Pur"
  - Descriptions in 3 languages
  - "عسل الجبل النقي"
  - Suggested price: 150 DH/kg
  - Region: Rif
  - User confirms → Publish to marketplace
```

---

## 🚀 Performance Metrics

| Operation | Time | Status |
|-----------|------|--------|
| Image capture | <1s | ✓ Instant |
| Audio recording | User-dependent | ✓ Real-time |
| Gemini analysis | 8-15s | ⚠️ Acceptable |
| Image enhancement | 8-12s | ⚠️ Optional |
| Total workflow | 8-27s | ✓ Good UX |

---

## 🔄 Retry Logic & Error Handling

### Gemini
- Quota exceeded → Show error message + suggest upgrade
- Network error → Retry with exponential backoff
- Invalid response → Parse error, suggest re-upload

### Whisper (HF)
- Model loading → Poll until ready (max 60s)
- 503 error → Retry with estimated_time delay
- Timeout → Skip, fallback to Gemini

### Stability AI
- Quota exceeded → Log error, skip enhancement
- Network error → Use original image
- Invalid format → Resize + retry

---

## 📊 Monitoring & Logging

```
[backend] enhance step 1/5 — remove-background
[backend] enhance step 2/5 — SD3.5 image-to-image
[backend] enhance step 3/5 — shadow + background (local)
[backend] enhance step 4/5 — color grading (local)
[backend] enhance step 5/5 — upscale 4K

[backend] /api/analyze: Error...
[backend] upscale failed, using graded image
```

---

## 🎓 Architecture Decisions

1. **Gemini 2.5 Flash** (not Pro)
   - Reasoning: 70% cost reduction, sufficient for product analysis
   - Vision + Audio in single call = no orchestration overhead

2. **Stability AI for Enhancement** (not open-source)
   - Reasoning: Professional quality, reliable, fair pricing
   - 5-step pipeline balances cost (local) vs quality (API)

3. **Local Sharp Processing**
   - Reasoning: Shadows, vignettes, color grading = 0 cost
   - Reduces Stability API calls by 40%

4. **Whisper as Fallback** (not Gemini-only)
   - Reasoning: Whisper better for non-Darija audio
   - Redundancy for robustness

5. **Base64 Encoding**
   - Reasoning: Simpler than multipart/form-data
   - 50MB limit accommodates 4K images

---

## 🌍 Internationalization Pipeline

```
User Input (Darija): "هذا عسل جبلي"
     ↓
Gemini processes via SYSTEM_PROMPT
     ↓
Output generated in 3 languages:
  - French: "Un miel artisanal de montagne..."
  - Arabic: "عسل جبلي أصيل..."
  - English: "An authentic mountain honey..."
     ↓
Frontend i18n system (lang context)
     ↓
Displayed in user's language preference
```

---

## 🎯 Conclusion

SawtCoop AI combines **3 major API providers** into a seamless multimodal pipeline:
- **Gemini**: Vision + Darija understanding
- **Stability AI**: Professional image enhancement
- **Whisper**: Multilingual transcription fallback

**Result:** Cooperative members can list products in seconds, no technical knowledge needed.
