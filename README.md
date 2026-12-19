# 🔍 FindIt – AI-Powered Lost and Found Platform

**Lost Today, Found Tomorrow.**

FindIt is an AI-powered Lost and Found web application that helps people recover lost belongings by connecting users who have lost items with people who have found them.

🌐 **Live Website:** https://findit-rosy-zeta.vercel.app

💻 **GitHub Repository:** https://github.com/dheenadhayalank709/findit

---

## 🚀 Features

- 🔐 User Registration and Login
- 📦 Report Lost Items
- 🎒 Report Found Items
- 🤖 AI-Powered Item Matching
- 🖼️ Image-Based Matching
- 🔎 Search and Filter Items
- ✏️ Edit and Delete Reports
- ✅ Mark Items as Resolved
- 👤 User Dashboard
- 🛡️ Admin Dashboard
- 📱 Responsive User Interface

---

## 📸 Application Screenshots

### 🏠 Homepage

![FindIt Homepage](screenshots/homepage.png)

---

## 🧠 AI Technology

FindIt uses Artificial Intelligence and Machine Learning to help identify possible matches between lost and found items.

- **TF-IDF:** Text similarity matching.
- **MobileCLIP2 ONNX:** Image feature extraction and visual similarity.
- **ONNX Runtime:** AI model inference.
- **FastAPI:** AI service API.

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| AI Service | Python, FastAPI |
| AI Models | MobileCLIP2 ONNX, YOLOv8 ONNX |
| AI Processing | NumPy, ONNX Runtime |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

---

## 🏗️ Project Structure

```text
FindIt/
│
├── frontend/
│   ├── components/
│   ├── pages/
│   ├── Services/
│   └── App.jsx
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── server.js
│
├── ai-service/
│   ├── models/
│   ├── app.py
│   ├── matcher.py
│   ├── object_detector.py
│   └── requirements.txt
│
├── screenshots/
│   └── homepage.png
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/dheenadhayalank709/findit.git
cd findit
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 3. Backend Setup

```bash
cd backend
npm install
npm start
```

Configure your MongoDB connection and other required environment variables in the backend `.env` file.

### 4. AI Service Setup

```bash
cd ai-service
python -m venv venv
```

Activate the environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Start the AI service:

```bash
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

Configure the required environment variables and model files before running the services.

---

## ☁️ Deployment

| Service | Hosting Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| AI Service | Render |
| Database | MongoDB Atlas |

---

## 🎯 Project Objective

The objective of FindIt is to make recovering lost belongings easier through a centralized digital platform that combines community participation, intelligent search and AI-powered matching.

---

## 🔮 Future Enhancements

- Real-time notifications.
- Location-based item discovery.
- Multilingual support.
- Improved AI matching accuracy.
- Enhanced image recognition.

---

## 👨‍💻 Developer

**Dheenadhayalan K**

Information Technology Student | Full-Stack Developer | AI Enthusiast

- GitHub: https://github.com/dheenadhayalank709
- LinkedIn: https://www.linkedin.com/in/dheenadhayalan-k-988a89388/

---

⭐ If you like this project, consider giving it a star!

**FindIt – Lost Today, Found Tomorrow.**