# 🔍 FindIt – AI-Powered Lost and Found Platform

FindIt is an AI-powered Lost and Found web application designed to help people recover lost belongings easily. It connects people who have lost items with people who have found them using Artificial Intelligence and Machine Learning.

🌐 **Live Website:** https://findit-rosy-zeta.vercel.app

📦 **GitHub Repository:** https://github.com/dheenadhayalank709/findit

## 🚀 Features

- **User Authentication** – Secure registration and login.
- **Report Lost Items** – Submit details and images of lost belongings.
- **Report Found Items** – Help others recover their belongings.
- **AI-Powered Matching** – Identify potential matches between lost and found items.
- **Image-Based Matching** – Use visual information to improve matching.
- **Smart Search** – Search and filter reported items.
- **Item Management** – Edit, delete and mark reports as resolved.
- **User Dashboard** – Manage personal lost and found reports.
- **Admin Dashboard** – Manage platform activities.
- **Responsive Design** – Access the application from desktop and mobile devices.

## 🧠 AI Technology

FindIt integrates Artificial Intelligence to improve the item-matching process.

- Text similarity matching using TF-IDF.
- Image feature extraction using MobileCLIP2 ONNX.
- Visual similarity analysis.
- FastAPI-based AI service.

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| AI Service | Python, FastAPI |
| AI Models | MobileCLIP2 ONNX, YOLOv8 ONNX |
| AI Processing | NumPy, ONNX Runtime |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## 🏗️ Project Architecture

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
└── .gitignore
```

## ⚙️ Installation and Setup

### 1. Clone the repository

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

Configure the backend environment variables in a `.env` file before starting the server.

### 4. AI Service Setup

```bash
cd ai-service
python -m venv venv
```

Activate the virtual environment on Windows:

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

Configure the required environment variables and model files before running the application.

## 🌍 Deployment

| Service | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| AI Service | Render |
| Database | MongoDB Atlas |

## 🎯 Project Objective

The main objective of FindIt is to reduce the difficulty of recovering lost belongings by providing a centralized platform with intelligent matching capabilities.

## 🔮 Future Enhancements

- Real-time notifications.
- Improved AI matching accuracy.
- Location-based item discovery.
- Multilingual support.
- Enhanced image recognition.

## 👨‍💻 Developer

**Dheenadhayalan K**

Information Technology Student | Full-Stack Developer | AI Enthusiast

- GitHub: https://github.com/dheenadhayalank709
- LinkedIn: https://www.linkedin.com/in/dheenadhayalan-k/

---

⭐ If you find this project useful, consider giving it a star!

**FindIt – Lost Today, Found Tomorrow.**
